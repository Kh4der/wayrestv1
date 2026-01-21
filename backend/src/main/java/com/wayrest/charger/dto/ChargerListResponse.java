package com.wayrest.charger.dto;

import com.wayrest.charger.*;
import java.math.BigDecimal;
import java.util.UUID;

public record ChargerListResponse(
    UUID id,
    UUID ownerId,
    String title,
    String description,
    ChargerType chargerType,
    ConnectorType connectorType,
    BigDecimal powerKw,
    BigDecimal pricePerUnit,
    String priceUnit,
    Boolean isFree,
    String city,
    String state,
    String address,
    String pincode,
    BigDecimal latitude,
    BigDecimal longitude,
    Double distanceKm,
    String thumbnailImage,
    Boolean hasConfirmedBooking
) {}
