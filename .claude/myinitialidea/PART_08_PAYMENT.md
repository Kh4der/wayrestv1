# WayRest Build Guide - Part 8: Payment Integration (Stripe)

> **Navigation**: Part 8 of 10 | Prev: PART_07_BOOKING_MODULE.md | Next: PART_09_EMAIL.md

---

## Phase 9: Payment Integration (Stripe)

### Objective
Integrate Stripe for payment processing.

### 9.1 Create Database Migration

**src/main/resources/db/migration/V5__create_payments_table.sql**
```sql
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    stripe_payment_intent_id VARCHAR(255) UNIQUE,
    stripe_client_secret VARCHAR(255),
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    failure_reason TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_payments_stripe_id ON payments(stripe_payment_intent_id);
CREATE INDEX idx_payments_status ON payments(status);
```

### 9.2 Create Payment Enums and Entity

**src/main/java/com/wayrest/payment/PaymentStatus.java**
```java
package com.wayrest.payment;

public enum PaymentStatus {
    PENDING,
    PROCESSING,
    SUCCEEDED,
    FAILED,
    REFUNDED
}
```

**src/main/java/com/wayrest/payment/Payment.java**
```java
package com.wayrest.payment;

import com.wayrest.booking.Booking;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false)
    private Booking booking;
    
    @Column(name = "stripe_payment_intent_id", unique = true)
    private String stripePaymentIntentId;
    
    @Column(name = "stripe_client_secret")
    private String stripeClientSecret;
    
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;
    
    @Column(length = 3)
    private String currency = "INR";
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status = PaymentStatus.PENDING;
    
    @Column(name = "failure_reason", columnDefinition = "TEXT")
    private String failureReason;
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
```

### 9.3 Create Payment DTOs

**src/main/java/com/wayrest/payment/dto/PaymentResponse.java**
```java
package com.wayrest.payment.dto;

import com.wayrest.payment.PaymentStatus;
import java.math.BigDecimal;
import java.util.UUID;

public record PaymentResponse(
    UUID id,
    UUID bookingId,
    String clientSecret,
    BigDecimal amount,
    String currency,
    PaymentStatus status
) {}
```

**src/main/java/com/wayrest/payment/dto/PaymentStatusResponse.java**
```java
package com.wayrest.payment.dto;

import com.wayrest.payment.PaymentStatus;
import java.util.UUID;

public record PaymentStatusResponse(
    UUID paymentId,
    UUID bookingId,
    PaymentStatus status,
    String message
) {}
```

### 9.4 Create Payment Exception

**src/main/java/com/wayrest/payment/exception/PaymentFailedException.java**
```java
package com.wayrest.payment.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.BAD_REQUEST)
public class PaymentFailedException extends RuntimeException {
    public PaymentFailedException(String message) {
        super(message);
    }
}
```

### 9.5 Create Payment Repository

**src/main/java/com/wayrest/payment/PaymentRepository.java**
```java
package com.wayrest.payment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    
    Optional<Payment> findByStripePaymentIntentId(String stripePaymentIntentId);
    
    Optional<Payment> findByBookingId(UUID bookingId);
}
```

### 9.6 Create Stripe Configuration

**src/main/java/com/wayrest/common/config/StripeConfig.java**
```java
package com.wayrest.common.config;

import com.stripe.Stripe;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Slf4j
@Configuration
public class StripeConfig {
    
    @Value("${stripe.api.key}")
    private String stripeApiKey;
    
    @PostConstruct
    public void init() {
        Stripe.apiKey = stripeApiKey;
        log.info("Stripe API initialized");
    }
}
```

### 9.7 Create StripeService

**src/main/java/com/wayrest/payment/StripeService.java**
```java
package com.wayrest.payment;

import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.param.PaymentIntentCreateParams;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Slf4j
@Service
public class StripeService {
    
    public PaymentIntent createPaymentIntent(BigDecimal amount, String currency, 
            String description) throws StripeException {
        
        // Convert amount to smallest currency unit (paise for INR)
        long amountInSmallestUnit = amount.multiply(BigDecimal.valueOf(100)).longValue();
        
        PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
            .setAmount(amountInSmallestUnit)
            .setCurrency(currency.toLowerCase())
            .setDescription(description)
            .setAutomaticPaymentMethods(
                PaymentIntentCreateParams.AutomaticPaymentMethods.builder()
                    .setEnabled(true)
                    .build()
            )
            .build();
        
        PaymentIntent paymentIntent = PaymentIntent.create(params);
        log.info("Created PaymentIntent: {}", paymentIntent.getId());
        return paymentIntent;
    }
    
    public PaymentIntent retrievePaymentIntent(String paymentIntentId) throws StripeException {
        return PaymentIntent.retrieve(paymentIntentId);
    }
    
    public PaymentIntent cancelPaymentIntent(String paymentIntentId) throws StripeException {
        PaymentIntent paymentIntent = PaymentIntent.retrieve(paymentIntentId);
        return paymentIntent.cancel();
    }
}
```

### 9.8 Create PaymentService

**src/main/java/com/wayrest/payment/PaymentService.java**
```java
package com.wayrest.payment;

import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import com.wayrest.booking.Booking;
import com.wayrest.booking.BookingService;
import com.wayrest.booking.BookingStatus;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.notification.NotificationService;
import com.wayrest.payment.dto.*;
import com.wayrest.payment.exception.PaymentFailedException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {
    
    private final PaymentRepository paymentRepository;
    private final BookingService bookingService;
    private final StripeService stripeService;
    private final NotificationService notificationService;
    private final SecurityUtils securityUtils;
    
    @Value("${stripe.webhook.secret}")
    private String webhookSecret;
    
    @Transactional
    public PaymentResponse initiatePayment(UUID bookingId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        
        Booking booking = bookingService.getBookingEntityById(bookingId);
        
        // Verify ownership
        if (!booking.getUser().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only pay for your own bookings");
        }
        
        // Check booking status
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new IllegalStateException("Booking is not in PENDING status");
        }
        
        // Check if payment already exists
        if (paymentRepository.findByBookingId(bookingId).isPresent()) {
            throw new IllegalStateException("Payment already initiated for this booking");
        }
        
        try {
            String description = "WayRest Booking: " + booking.getId().toString().substring(0, 8);
            PaymentIntent paymentIntent = stripeService.createPaymentIntent(
                booking.getTotalAmount(), 
                booking.getCurrency(),
                description
            );
            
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
        try {
            Event event = Webhook.constructEvent(payload, sigHeader, webhookSecret);
            
            switch (event.getType()) {
                case "payment_intent.succeeded" -> handlePaymentSuccess(event);
                case "payment_intent.payment_failed" -> handlePaymentFailure(event);
                default -> log.info("Unhandled event type: {}", event.getType());
            }
            
        } catch (Exception e) {
            log.error("Error processing webhook", e);
            throw new PaymentFailedException("Webhook processing failed");
        }
    }
    
    private void handlePaymentSuccess(Event event) {
        PaymentIntent paymentIntent = (PaymentIntent) event.getDataObjectDeserializer()
            .getObject().orElseThrow();
        
        Payment payment = paymentRepository.findByStripePaymentIntentId(paymentIntent.getId())
            .orElseThrow(() -> new PaymentFailedException("Payment not found"));
        
        payment.setStatus(PaymentStatus.SUCCEEDED);
        paymentRepository.save(payment);
        
        // Confirm the booking
        bookingService.confirmBooking(payment.getBooking().getId());
        
        // Send notifications
        notificationService.sendBookingConfirmation(payment.getBooking());
        notificationService.sendPaymentReceipt(payment);
        
        log.info("Payment succeeded: {}", payment.getId());
    }
    
    private void handlePaymentFailure(Event event) {
        PaymentIntent paymentIntent = (PaymentIntent) event.getDataObjectDeserializer()
            .getObject().orElseThrow();
        
        Payment payment = paymentRepository.findByStripePaymentIntentId(paymentIntent.getId())
            .orElseThrow(() -> new PaymentFailedException("Payment not found"));
        
        payment.setStatus(PaymentStatus.FAILED);
        payment.setFailureReason(paymentIntent.getLastPaymentError() != null 
            ? paymentIntent.getLastPaymentError().getMessage() : "Unknown error");
        paymentRepository.save(payment);
        
        log.warn("Payment failed: {} - {}", payment.getId(), payment.getFailureReason());
    }
    
    @Transactional(readOnly = true)
    public PaymentStatusResponse getPaymentStatus(UUID paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
            .orElseThrow(() -> new PaymentFailedException("Payment not found"));
        
        return new PaymentStatusResponse(
            payment.getId(),
            payment.getBooking().getId(),
            payment.getStatus(),
            payment.getFailureReason()
        );
    }
}
```

### 9.9 Create PaymentController

**src/main/java/com/wayrest/payment/PaymentController.java**
```java
package com.wayrest.payment;

import com.wayrest.payment.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {
    
    private final PaymentService paymentService;
    
    @PostMapping("/initiate/{bookingId}")
    public ResponseEntity<PaymentResponse> initiatePayment(@PathVariable UUID bookingId) {
        return ResponseEntity.ok(paymentService.initiatePayment(bookingId));
    }
    
    @GetMapping("/{paymentId}/status")
    public ResponseEntity<PaymentStatusResponse> getPaymentStatus(@PathVariable UUID paymentId) {
        return ResponseEntity.ok(paymentService.getPaymentStatus(paymentId));
    }
    
    @PostMapping("/webhook")
    public ResponseEntity<Void> handleStripeWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String sigHeader) {
        paymentService.handleWebhook(payload, sigHeader);
        return ResponseEntity.ok().build();
    }
}
```

### Complete Payment Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         PAYMENT FLOW                                     │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  1. User creates booking                                                 │
│     POST /api/v1/bookings                                               │
│     └── Returns: bookingId, totalAmount, status: PENDING                │
│                                                                          │
│  2. User initiates payment                                              │
│     POST /api/v1/payments/initiate/{bookingId}                          │
│     └── Returns: clientSecret (for Stripe Elements)                     │
│                                                                          │
│  3. Frontend uses Stripe Elements with clientSecret                     │
│     - User enters card details                                          │
│     - stripe.confirmPayment({ clientSecret })                           │
│                                                                          │
│  4. Stripe processes payment                                            │
│     - Success: Sends webhook → payment_intent.succeeded                 │
│     - Failure: Sends webhook → payment_intent.payment_failed            │
│                                                                          │
│  5. Backend handles webhook                                             │
│     POST /api/v1/payments/webhook                                       │
│     - Updates payment status                                            │
│     - Confirms booking (on success)                                     │
│     - Sends email notifications                                         │
│                                                                          │
│  6. Frontend checks status                                              │
│     GET /api/v1/payments/{paymentId}/status                             │
│     └── Returns: SUCCEEDED / FAILED / PENDING                           │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

### Stripe Test Cards

For testing, use these Stripe test card numbers:
- **Success**: 4242 4242 4242 4242
- **Decline**: 4000 0000 0000 0002
- **Auth Required**: 4000 0025 0000 3155

### Phase 9 Verification
- [ ] `payments` table created by Flyway
- [ ] POST /api/v1/payments/initiate/{bookingId} creates PaymentIntent
- [ ] Returns clientSecret for frontend
- [ ] Webhook endpoint processes events
- [ ] Payment success updates booking status to CONFIRMED

---

## Next Steps
Proceed to **PART_09_EMAIL.md** for Phase 10: Email Notifications with Mailtrap.
