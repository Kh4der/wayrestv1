# WayRest Build Guide - Part 6: Space Module & Discovery APIs

> **Navigation**: Part 6 of 10 | Prev: PART_05_CHARGER_MODULE.md | Next: PART_07_BOOKING_MODULE.md

---

## Phase 6: Space Module

### Objective
Implement space listing CRUD operations (follows same pattern as Charger module).

### 6.1 Create Database Migration

**src/main/resources/db/migration/V3__create_spaces_table.sql**
```sql
CREATE TABLE spaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    space_type VARCHAR(50) NOT NULL,
    listing_type VARCHAR(20) NOT NULL,
    area_sqft INTEGER,
    price DECIMAL(12,2),
    price_unit VARCHAR(20),
    partnership_terms TEXT,
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    address VARCHAR(500) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    images TEXT[],
    amenities TEXT[],
    has_power_connection BOOLEAN DEFAULT FALSE,
    power_capacity_kw INTEGER,
    has_water BOOLEAN DEFAULT FALSE,
    has_parking BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_spaces_owner ON spaces(owner_id);
CREATE INDEX idx_spaces_city ON spaces(city);
CREATE INDEX idx_spaces_status ON spaces(status);
CREATE INDEX idx_spaces_listing_type ON spaces(listing_type);
CREATE INDEX idx_spaces_location ON spaces(latitude, longitude);
```

### 6.2 Create Space Enums

**src/main/java/com/wayrest/space/SpaceType.java**
```java
package com.wayrest.space;

public enum SpaceType {
    COMMERCIAL_PLOT,
    PETROL_PUMP,
    MALL_PARKING,
    APARTMENT_PARKING,
    OFFICE_PARKING,
    HIGHWAY_LAND,
    ROOFTOP,
    OTHER
}
```

**src/main/java/com/wayrest/space/ListingType.java**
```java
package com.wayrest.space;

public enum ListingType {
    RENT,
    PARTNERSHIP
}
```

**src/main/java/com/wayrest/space/SpaceStatus.java**
```java
package com.wayrest.space;

public enum SpaceStatus {
    ACTIVE,
    INACTIVE,
    PENDING_APPROVAL,
    RENTED
}
```

### 6.3 Create Space Entity

**src/main/java/com/wayrest/space/Space.java**
```java
package com.wayrest.space;

import com.wayrest.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "spaces")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Space {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;
    
    @Column(nullable = false, length = 200)
    private String title;
    
    @Column(columnDefinition = "TEXT")
    private String description;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "space_type", nullable = false)
    private SpaceType spaceType;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "listing_type", nullable = false)
    private ListingType listingType;
    
    @Column(name = "area_sqft")
    private Integer areaSqft;
    
    @Column(precision = 12, scale = 2)
    private BigDecimal price;
    
    @Column(name = "price_unit", length = 20)
    private String priceUnit;
    
    @Column(name = "partnership_terms", columnDefinition = "TEXT")
    private String partnershipTerms;
    
    @Column(nullable = false, precision = 10, scale = 8)
    private BigDecimal latitude;
    
    @Column(nullable = false, precision = 11, scale = 8)
    private BigDecimal longitude;
    
    @Column(nullable = false, length = 500)
    private String address;
    
    @Column(nullable = false, length = 100)
    private String city;
    
    @Column(nullable = false, length = 100)
    private String state;
    
    @Column(nullable = false, length = 10)
    private String pincode;
    
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "TEXT[]")
    private List<String> images;
    
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "TEXT[]")
    private List<String> amenities;
    
    @Column(name = "has_power_connection")
    private Boolean hasPowerConnection = false;
    
    @Column(name = "power_capacity_kw")
    private Integer powerCapacityKw;
    
    @Column(name = "has_water")
    private Boolean hasWater = false;
    
    @Column(name = "has_parking")
    private Boolean hasParking = false;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SpaceStatus status = SpaceStatus.ACTIVE;
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
```

### 6.4 Create Space DTOs

**src/main/java/com/wayrest/space/dto/SpaceRequest.java**
```java
package com.wayrest.space.dto;

import com.wayrest.space.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record SpaceRequest(
    @NotBlank(message = "Title is required") String title,
    String description,
    @NotNull(message = "Space type is required") SpaceType spaceType,
    @NotNull(message = "Listing type is required") ListingType listingType,
    Integer areaSqft,
    BigDecimal price,
    String priceUnit,
    String partnershipTerms,
    @NotNull(message = "Latitude is required") BigDecimal latitude,
    @NotNull(message = "Longitude is required") BigDecimal longitude,
    @NotBlank(message = "Address is required") String address,
    @NotBlank(message = "City is required") String city,
    @NotBlank(message = "State is required") String state,
    @NotBlank(message = "Pincode is required") String pincode,
    List<String> images,
    List<String> amenities,
    Boolean hasPowerConnection,
    Integer powerCapacityKw,
    Boolean hasWater,
    Boolean hasParking
) {}
```

**src/main/java/com/wayrest/space/dto/SpaceResponse.java**
```java
package com.wayrest.space.dto;

import com.wayrest.space.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record SpaceResponse(
    UUID id, UUID ownerId, String ownerName, String title, String description,
    SpaceType spaceType, ListingType listingType, Integer areaSqft,
    BigDecimal price, String priceUnit, String partnershipTerms,
    BigDecimal latitude, BigDecimal longitude, String address,
    String city, String state, String pincode,
    List<String> images, List<String> amenities,
    Boolean hasPowerConnection, Integer powerCapacityKw,
    Boolean hasWater, Boolean hasParking,
    SpaceStatus status, LocalDateTime createdAt
) {}
```

**src/main/java/com/wayrest/space/dto/SpaceListResponse.java**
```java
package com.wayrest.space.dto;

import com.wayrest.space.*;
import java.math.BigDecimal;
import java.util.UUID;

public record SpaceListResponse(
    UUID id, String title, SpaceType spaceType, ListingType listingType,
    Integer areaSqft, BigDecimal price, String priceUnit,
    String city, String address, Boolean hasPowerConnection,
    Double distanceKm, String thumbnailImage
) {}
```

### 6.5 Create Space Exception

**src/main/java/com/wayrest/space/exception/SpaceNotFoundException.java**
```java
package com.wayrest.space.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class SpaceNotFoundException extends RuntimeException {
    public SpaceNotFoundException(String message) {
        super(message);
    }
}
```

### 6.6 Create SpaceRepository

**src/main/java/com/wayrest/space/SpaceRepository.java**
```java
package com.wayrest.space;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SpaceRepository extends JpaRepository<Space, UUID> {
    
    List<Space> findByOwnerIdOrderByCreatedAtDesc(UUID ownerId);
    
    @Query("SELECT s FROM Space s WHERE s.status = 'ACTIVE' AND s.city = :city ORDER BY s.createdAt DESC")
    Page<Space> findActiveSpacesByCity(@Param("city") String city, Pageable pageable);
    
    @Query("SELECT s FROM Space s WHERE s.status = 'ACTIVE' ORDER BY s.createdAt DESC")
    Page<Space> findAllActive(Pageable pageable);
    
    @Query("SELECT COUNT(s) FROM Space s WHERE s.owner.id = :ownerId")
    int countByOwnerId(@Param("ownerId") UUID ownerId);
}
```

### 6.7 Create SpaceService

**src/main/java/com/wayrest/space/SpaceService.java**
```java
package com.wayrest.space;

import com.wayrest.common.dto.PageResponse;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.space.dto.*;
import com.wayrest.space.exception.SpaceNotFoundException;
import com.wayrest.user.User;
import com.wayrest.user.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class SpaceService {
    
    private final SpaceRepository spaceRepository;
    private final UserService userService;
    private final SecurityUtils securityUtils;
    
    @Transactional
    public SpaceResponse createSpace(SpaceRequest request) {
        User owner = userService.getCurrentUserEntity();
        
        Space space = Space.builder()
            .owner(owner)
            .title(request.title())
            .description(request.description())
            .spaceType(request.spaceType())
            .listingType(request.listingType())
            .areaSqft(request.areaSqft())
            .price(request.price())
            .priceUnit(request.priceUnit())
            .partnershipTerms(request.partnershipTerms())
            .latitude(request.latitude())
            .longitude(request.longitude())
            .address(request.address())
            .city(request.city())
            .state(request.state())
            .pincode(request.pincode())
            .images(request.images())
            .amenities(request.amenities())
            .hasPowerConnection(request.hasPowerConnection())
            .powerCapacityKw(request.powerCapacityKw())
            .hasWater(request.hasWater())
            .hasParking(request.hasParking())
            .status(SpaceStatus.ACTIVE)
            .build();
        
        Space saved = spaceRepository.save(space);
        log.info("Space created: {} by user: {}", saved.getId(), owner.getEmail());
        return toResponse(saved);
    }
    
    @Transactional(readOnly = true)
    public SpaceResponse getSpaceById(UUID id) {
        Space space = spaceRepository.findById(id)
            .orElseThrow(() -> new SpaceNotFoundException("Space not found: " + id));
        return toResponse(space);
    }
    
    @Transactional(readOnly = true)
    public List<SpaceListResponse> getMySpaces() {
        User owner = userService.getCurrentUserEntity();
        return spaceRepository.findByOwnerIdOrderByCreatedAtDesc(owner.getId())
            .stream().map(this::toListResponse).toList();
    }
    
    @Transactional
    public SpaceResponse updateSpace(UUID id, SpaceRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        Space space = spaceRepository.findById(id)
            .orElseThrow(() -> new SpaceNotFoundException("Space not found: " + id));
        
        if (!space.getOwner().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only update your own spaces");
        }
        
        updateSpaceFields(space, request);
        Space saved = spaceRepository.save(space);
        log.info("Space updated: {}", saved.getId());
        return toResponse(saved);
    }
    
    @Transactional
    public void deleteSpace(UUID id) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        Space space = spaceRepository.findById(id)
            .orElseThrow(() -> new SpaceNotFoundException("Space not found: " + id));
        
        if (!space.getOwner().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only delete your own spaces");
        }
        
        spaceRepository.delete(space);
        log.info("Space deleted: {}", id);
    }
    
    @Transactional(readOnly = true)
    public PageResponse<SpaceListResponse> searchSpaces(
            BigDecimal lat, BigDecimal lng, Integer radiusKm, String city,
            SpaceType type, ListingType listingType, int page, int size) {
        
        Page<Space> spacePage;
        if (city != null && !city.isBlank()) {
            spacePage = spaceRepository.findActiveSpacesByCity(city, PageRequest.of(page, size));
        } else {
            spacePage = spaceRepository.findAllActive(PageRequest.of(page, size));
        }
        
        return new PageResponse<>(
            spacePage.getContent().stream().map(this::toListResponse).toList(),
            page, size, spacePage.getTotalElements(), spacePage.getTotalPages()
        );
    }
    
    private void updateSpaceFields(Space space, SpaceRequest request) {
        space.setTitle(request.title());
        space.setDescription(request.description());
        space.setSpaceType(request.spaceType());
        space.setListingType(request.listingType());
        space.setAreaSqft(request.areaSqft());
        space.setPrice(request.price());
        space.setPriceUnit(request.priceUnit());
        space.setPartnershipTerms(request.partnershipTerms());
        space.setLatitude(request.latitude());
        space.setLongitude(request.longitude());
        space.setAddress(request.address());
        space.setCity(request.city());
        space.setState(request.state());
        space.setPincode(request.pincode());
        space.setImages(request.images());
        space.setAmenities(request.amenities());
        space.setHasPowerConnection(request.hasPowerConnection());
        space.setPowerCapacityKw(request.powerCapacityKw());
        space.setHasWater(request.hasWater());
        space.setHasParking(request.hasParking());
    }
    
    private SpaceResponse toResponse(Space s) {
        return new SpaceResponse(
            s.getId(), s.getOwner().getId(), s.getOwner().getName(),
            s.getTitle(), s.getDescription(), s.getSpaceType(), s.getListingType(),
            s.getAreaSqft(), s.getPrice(), s.getPriceUnit(), s.getPartnershipTerms(),
            s.getLatitude(), s.getLongitude(), s.getAddress(),
            s.getCity(), s.getState(), s.getPincode(),
            s.getImages(), s.getAmenities(),
            s.getHasPowerConnection(), s.getPowerCapacityKw(),
            s.getHasWater(), s.getHasParking(),
            s.getStatus(), s.getCreatedAt()
        );
    }
    
    private SpaceListResponse toListResponse(Space s) {
        String thumbnail = s.getImages() != null && !s.getImages().isEmpty() ? s.getImages().get(0) : null;
        return new SpaceListResponse(
            s.getId(), s.getTitle(), s.getSpaceType(), s.getListingType(),
            s.getAreaSqft(), s.getPrice(), s.getPriceUnit(),
            s.getCity(), s.getAddress(), s.getHasPowerConnection(),
            null, thumbnail
        );
    }
}
```

### 6.8 Create SpaceController

**src/main/java/com/wayrest/space/SpaceController.java**
```java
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
        return ResponseEntity.status(HttpStatus.CREATED).body(spaceService.createSpace(request));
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
    public ResponseEntity<SpaceResponse> updateSpace(@PathVariable UUID id, @Valid @RequestBody SpaceRequest request) {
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
        return ResponseEntity.ok(spaceService.searchSpaces(lat, lng, radius, city, type, listingType, page, size));
    }
}
```

---

## Phase 7: Discovery APIs

### Objective
Create unified discovery endpoints for frontend.

### 7.1 Create DiscoveryController

**src/main/java/com/wayrest/common/controller/DiscoveryController.java**
```java
package com.wayrest.common.controller;

import com.wayrest.charger.ChargerService;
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
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(chargerService.searchChargers(lat, lng, radius, city, page, size));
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
        return ResponseEntity.ok(spaceService.searchSpaces(lat, lng, radius, city, type, listingType, page, size));
    }
}
```

### 7.2 Add My Listings Endpoint to UserController

Add to **UserController.java**:
```java
// Add this import
import com.wayrest.charger.ChargerService;
import com.wayrest.space.SpaceService;
import com.wayrest.user.dto.UserListingsResponse;

// Add these fields (update constructor injection)
private final ChargerService chargerService;
private final SpaceService spaceService;

// Add this endpoint
@GetMapping("/me/listings")
public ResponseEntity<UserListingsResponse> getMyListings() {
    var chargers = chargerService.getMyChargers();
    var spaces = spaceService.getMySpaces();
    return ResponseEntity.ok(new UserListingsResponse(
        chargers, spaces, chargers.size(), spaces.size()
    ));
}
```

### Phase 6-7 Verification
- [ ] `spaces` table created by Flyway
- [ ] Space CRUD operations work
- [ ] GET /api/v1/discover/chargers works (public, no auth)
- [ ] GET /api/v1/discover/spaces works (public, no auth)
- [ ] GET /api/v1/users/me/listings returns both chargers and spaces

---

## Next Steps
Proceed to **PART_07_BOOKING_MODULE.md** for Phase 8: Booking Module Implementation.
