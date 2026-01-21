package com.wayrest.notification;

import com.wayrest.booking.Booking;
import com.wayrest.payment.Payment;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final EmailService emailService;
    private static final DateTimeFormatter DATE_FORMAT =
        DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    @Async
    public void sendBookingConfirmation(Booking booking) {
        String subject = "WayRest - Booking Confirmed #" + booking.getId().toString().substring(0, 8);

        String body = String.format("""
            <html>
            <body style="font-family: Arial, sans-serif;">
                <h2>Booking Confirmed!</h2>
                <p>Dear %s,</p>
                <p>Your booking has been confirmed successfully.</p>

                <div style="background: #f5f5f5; padding: 15px; border-radius: 5px;">
                    <h3>Booking Details</h3>
                    <p><strong>Booking ID:</strong> %s</p>
                    <p><strong>Type:</strong> %s</p>
                    <p><strong>Start:</strong> %s</p>
                    <p><strong>End:</strong> %s</p>
                    <p><strong>Amount:</strong> INR %s</p>
                </div>

                <p>Thank you for using WayRest!</p>
                <p>Team WayRest</p>
            </body>
            </html>
            """,
            booking.getUser().getName(),
            booking.getId().toString().substring(0, 8).toUpperCase(),
            booking.getBookingType(),
            booking.getStartTime().format(DATE_FORMAT),
            booking.getEndTime().format(DATE_FORMAT),
            booking.getTotalAmount()
        );

        emailService.sendHtmlEmail(booking.getUser().getEmail(), subject, body);
    }

    @Async
    public void sendPaymentReceipt(Payment payment) {
        Booking booking = payment.getBooking();
        String subject = "WayRest - Payment Receipt #" + payment.getId().toString().substring(0, 8);

        String body = String.format("""
            <html>
            <body style="font-family: Arial, sans-serif;">
                <h2>Payment Successful!</h2>
                <p>Dear %s,</p>
                <p>Your payment has been processed successfully.</p>

                <div style="background: #f5f5f5; padding: 15px; border-radius: 5px;">
                    <h3>Payment Details</h3>
                    <p><strong>Receipt ID:</strong> %s</p>
                    <p><strong>Booking ID:</strong> %s</p>
                    <p><strong>Amount Paid:</strong> INR %s</p>
                    <p><strong>Date:</strong> %s</p>
                </div>

                <p>Thank you for your payment!</p>
                <p>Team WayRest</p>
            </body>
            </html>
            """,
            booking.getUser().getName(),
            payment.getId().toString().substring(0, 8).toUpperCase(),
            booking.getId().toString().substring(0, 8).toUpperCase(),
            payment.getAmount(),
            payment.getCreatedAt().format(DATE_FORMAT)
        );

        emailService.sendHtmlEmail(booking.getUser().getEmail(), subject, body);
    }
}
