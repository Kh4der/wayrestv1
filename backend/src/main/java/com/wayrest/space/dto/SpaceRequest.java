package com.wayrest.space.dto;

import com.wayrest.space.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record SpaceRequest(
    @NotBlank(message = "Title is required")
    @Size(max = 200)
    String title,

    String description,

    @NotNull(message = "Space type is required")
    SpaceType spaceType,

    @NotNull(message = "Listing type is required")
    ListingType listingType,

    @Positive(message = "Area must be positive")
    Integer areaSqft,

    BigDecimal price,
    String priceUnit,
    String partnershipTerms,

    @NotNull(message = "Latitude is required")
    @DecimalMin(value = "-90", message = "Latitude must be >= -90")
    @DecimalMax(value = "90", message = "Latitude must be <= 90")
    BigDecimal latitude,

    @NotNull(message = "Longitude is required")
    @DecimalMin(value = "-180", message = "Longitude must be >= -180")
    @DecimalMax(value = "180", message = "Longitude must be <= 180")
    BigDecimal longitude,

    @NotBlank(message = "Address is required")
    String address,

    @NotBlank(message = "City is required")
    String city,

    @NotBlank(message = "State is required")
    String state,

    @NotBlank(message = "Pincode is required")
    @Pattern(regexp = "^[0-9]{6}$", message = "Pincode must be 6 digits")
    String pincode,

    List<String> images,
    List<String> amenities,
    Boolean hasPowerConnection,
    Integer powerCapacityKw,
    Boolean hasWater,
    Boolean hasParking
) {}
