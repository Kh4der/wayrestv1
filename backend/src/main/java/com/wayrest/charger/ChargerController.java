package com.wayrest.charger;

import com.wayrest.charger.dto.*;
import com.wayrest.common.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chargers")
@RequiredArgsConstructor
public class ChargerController {

    private final ChargerService chargerService;

    @PostMapping
    public ResponseEntity<ChargerResponse> createCharger(@Valid @RequestBody ChargerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(chargerService.createCharger(request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ChargerResponse> getChargerById(@PathVariable UUID id) {
        return ResponseEntity.ok(chargerService.getChargerById(id));
    }

    @GetMapping("/my")
    public ResponseEntity<List<ChargerListResponse>> getMyChargers() {
        return ResponseEntity.ok(chargerService.getMyChargers());
    }

    @PutMapping("/{id}")
    public ResponseEntity<ChargerResponse> updateCharger(
            @PathVariable UUID id,
            @Valid @RequestBody ChargerRequest request) {
        return ResponseEntity.ok(chargerService.updateCharger(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCharger(@PathVariable UUID id) {
        chargerService.deleteCharger(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search")
    public ResponseEntity<PageResponse<ChargerListResponse>> searchChargers(
            @RequestParam(required = false) BigDecimal lat,
            @RequestParam(required = false) BigDecimal lng,
            @RequestParam(required = false, defaultValue = "10") Integer radius,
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
}
