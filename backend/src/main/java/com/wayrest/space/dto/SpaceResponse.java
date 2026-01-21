package com.wayrest.space.dto;

import com.wayrest.space.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record SpaceResponse(
    UUID id,
    UUID ownerId,
    String ownerName,
    String title,
    String description,
    SpaceType spaceType,
    ListingType listingType,
    Integer areaSqft,
    BigDecimal price,
    String priceUnit,
    String partnershipTerms,
    BigDecimal latitude,
    BigDecimal longitude,
    String address,
    String city,
    String state,
    String pincode,
    List<String> images,
    List<String> amenities,
    Boolean hasPowerConnection,
    Integer powerCapacityKw,
    Boolean hasWater,
    Boolean hasParking,
    SpaceStatus status,
    LocalDateTime createdAt
) {}
