package com.wayrest.space;

import com.wayrest.common.dto.PageResponse;
import com.wayrest.space.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/spaces")
@RequiredArgsConstructor
public class SpaceController {

    private final SpaceService spaceService;

    @PostMapping
    public ResponseEntity<SpaceResponse> createSpace(@Valid @RequestBody SpaceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(spaceService.createSpace(request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SpaceResponse> getSpaceById(@PathVariable UUID id) {
        return ResponseEntity.ok(spaceService.getSpaceById(id));
    }

    @GetMapping("/my")
    public ResponseEntity<List<SpaceListResponse>> getMySpaces() {
        return ResponseEntity.ok(spaceService.getMySpaces());
    }

    @PutMapping("/{id}")
    public ResponseEntity<SpaceResponse> updateSpace(
            @PathVariable UUID id,
            @Valid @RequestBody SpaceRequest request) {
        return ResponseEntity.ok(spaceService.updateSpace(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSpace(@PathVariable UUID id) {
        spaceService.deleteSpace(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search")
    public ResponseEntity<PageResponse<SpaceListResponse>> searchSpaces(
            @RequestParam(required = false) BigDecimal lat,
            @RequestParam(required = false) BigDecimal lng,
            @RequestParam(required = false, defaultValue = "10") Integer radius,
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
