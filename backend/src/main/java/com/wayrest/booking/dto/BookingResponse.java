package com.wayrest.booking.dto;

import com.wayrest.booking.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingResponse(
    UUID id,
    UUID userId,
    BookingType bookingType,
    UUID chargerId,
    String chargerTitle,
    UUID spaceId,
    String spaceTitle,
    LocalDateTime startTime,
    LocalDateTime endTime,
    BigDecimal totalAmount,
    String currency,
    BookingStatus status,
    String notes,
    LocalDateTime createdAt
) {}
