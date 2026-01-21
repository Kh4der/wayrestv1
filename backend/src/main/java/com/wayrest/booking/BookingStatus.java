package com.wayrest.booking;

public enum BookingStatus {
    PENDING,        // Awaiting payment
    CONFIRMED,      // Payment successful
    CANCELLED,      // User cancelled
    COMPLETED,      // Service used
    REFUNDED        // Payment refunded
}
