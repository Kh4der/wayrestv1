package com.wayrest.charger.dto;

import com.wayrest.charger.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ChargerResponse(
    UUID id,
    UUID ownerId,
    String ownerName,
    String title,
    String description,
    ChargerType chargerType,
    ConnectorType connectorType,
    BigDecimal powerKw,
    BigDecimal pricePerUnit,
    String priceUnit,
    Boolean isFree,
    String availabilityHours,
    BigDecimal latitude,
    BigDecimal longitude,
    String address,
    String city,
    String state,
    String pincode,
    List<String> images,
    List<String> amenities,
    ChargerStatus status,
    LocalDateTime createdAt
) {}
