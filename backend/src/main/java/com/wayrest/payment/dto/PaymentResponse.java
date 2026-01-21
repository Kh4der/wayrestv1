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
