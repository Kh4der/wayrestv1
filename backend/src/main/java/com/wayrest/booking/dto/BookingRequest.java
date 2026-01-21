package com.wayrest.booking.dto;

import com.wayrest.booking.BookingType;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingRequest(
    @NotNull(message = "Booking type is required")
    BookingType bookingType,

    UUID chargerId,
    UUID spaceId,

    @NotNull(message = "Start time is required")
    @Future(message = "Start time must be in the future")
    LocalDateTime startTime,

    @NotNull(message = "End time is required")
    @Future(message = "End time must be in the future")
    LocalDateTime endTime,

    String notes
) {}
