package com.wayrest.common.controller;

import com.wayrest.charger.ChargerService;
import com.wayrest.charger.ChargerType;
import com.wayrest.charger.ConnectorType;
import com.wayrest.charger.dto.ChargerListResponse;
import com.wayrest.common.dto.PageResponse;
import com.wayrest.space.SpaceService;
import com.wayrest.space.SpaceType;
import com.wayrest.space.ListingType;
import com.wayrest.space.dto.SpaceListResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/discover")
@RequiredArgsConstructor
public class DiscoveryController {

    private final ChargerService chargerService;
    private final SpaceService spaceService;

    @GetMapping("/chargers")
    public ResponseEntity<PageResponse<ChargerListResponse>> discoverChargers(
            @RequestParam(required = false) BigDecimal lat,
            @RequestParam(required = false) BigDecimal lng,
            @RequestParam(defaultValue = "10") int radius,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) ChargerType type,
            @RequestParam(required = false) ConnectorType connector,
            @RequestParam(required = false) Boolean isFree,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
            chargerService.searchChargers(lat, lng, radius, city, type, connector, isFree, page, size)
        );
    }

    @GetMapping("/spaces")
    public ResponseEntity<PageResponse<SpaceListResponse>> discoverSpaces(
            @RequestParam(required = false) BigDecimal lat,
            @RequestParam(required = false) BigDecimal lng,
            @RequestParam(defaultValue = "10") int radius,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) SpaceType type,
            @RequestParam(required = false) ListingType listingType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
            spaceService.searchSpaces(lat, lng, radius, city, type, listingType, page, size)
        );
    }
}
