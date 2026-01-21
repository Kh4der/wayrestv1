package com.wayrest.charger.dto;

import com.wayrest.charger.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record ChargerRequest(
    @NotBlank(message = "Title is required")
    @Size(max = 200)
    String title,

    String description,

    @NotNull(message = "Charger type is required")
    ChargerType chargerType,

    @NotNull(message = "Connector type is required")
    ConnectorType connectorType,

    @NotNull(message = "Power (kW) is required")
    @Positive(message = "Power must be positive")
    BigDecimal powerKw,

    BigDecimal pricePerUnit,
    String priceUnit,
    Boolean isFree,
    String availabilityHours,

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
    List<String> amenities
) {}
