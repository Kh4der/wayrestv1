package com.wayrest.space.dto;

import com.wayrest.space.*;
import java.math.BigDecimal;
import java.util.UUID;

public record SpaceListResponse(
    UUID id,
    UUID ownerId,
    String title,
    String description,
    SpaceType spaceType,
    ListingType listingType,
    Integer areaSqft,
    BigDecimal price,
    String priceUnit,
    String city,
    String state,
    String address,
    String pincode,
    BigDecimal latitude,
    BigDecimal longitude,
    Boolean hasPowerConnection,
    Double distanceKm,
    String thumbnailImage,
    Boolean hasConfirmedBooking
) {}
