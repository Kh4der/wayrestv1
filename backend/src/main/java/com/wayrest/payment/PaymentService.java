package com.wayrest.payment;

import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.wayrest.booking.Booking;
import com.wayrest.booking.BookingRepository;
import com.wayrest.booking.BookingService;
import com.wayrest.booking.exception.BookingNotFoundException;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.payment.dto.*;
import com.wayrest.payment.exception.PaymentFailedException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final StripeService stripeService;
    private final BookingService bookingService;
    private final SecurityUtils securityUtils;

    @Transactional
    public PaymentResponse initiatePayment(UUID bookingId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();

        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found"));

        // Verify ownership
        if (!booking.getUser().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only pay for your own bookings");
        }

        try {
            // Create Stripe PaymentIntent
            String description = "WayRest Booking: " + booking.getId();
            PaymentIntent paymentIntent = stripeService.createPaymentIntent(
                booking.getTotalAmount(),
                booking.getCurrency(),
                description
            );

            // Save payment record
            Payment payment = Payment.builder()
                .booking(booking)
                .stripePaymentIntentId(paymentIntent.getId())
                .stripeClientSecret(paymentIntent.getClientSecret())
                .amount(booking.getTotalAmount())
                .currency(booking.getCurrency())
                .status(PaymentStatus.PENDING)
                .build();

            Payment saved = paymentRepository.save(payment);
            log.info("Payment initiated: {} for booking: {}", saved.getId(), bookingId);

            return new PaymentResponse(
                saved.getId(),
                bookingId,
                paymentIntent.getClientSecret(),
                saved.getAmount(),
                saved.getCurrency(),
                saved.getStatus()
            );

        } catch (StripeException e) {
            log.error("Stripe error initiating payment", e);
            throw new PaymentFailedException("Failed to initiate payment: " + e.getMessage());
        }
    }

    @Transactional
    public void handleWebhook(String payload, String sigHeader) {
        // Webhook handling for Stripe events
        log.info("Processing Stripe webhook");
        // Parse event and update payment status accordingly
    }

    @Transactional
    public void confirmPaymentSuccess(String paymentIntentId) {
        Payment payment = paymentRepository.findByStripePaymentIntentId(paymentIntentId)
            .orElseThrow(() -> new PaymentFailedException("Payment not found"));

        payment.setStatus(PaymentStatus.SUCCEEDED);
        paymentRepository.save(payment);

        // Confirm the booking
        bookingService.confirmBooking(payment.getBooking().getId());

        log.info("Payment confirmed: {}", payment.getId());
    }
}
