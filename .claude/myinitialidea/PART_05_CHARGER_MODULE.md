# WayRest Build Guide - Part 5: Charger Module

> **Navigation**: Part 5 of 10 | Prev: PART_04_USER_MODULE.md | Next: PART_06_SPACE_MODULE.md

---

## Phase 5: Charger Module

### Objective
Implement charger listing CRUD operations with location-based search.

### 5.1 Create Database Migration

**src/main/resources/db/migration/V2__create_chargers_table.sql**
```sql
-- Enable earthdistance extension for location queries
CREATE EXTENSION IF NOT EXISTS cube;
CREATE EXTENSION IF NOT EXISTS earthdistance;

CREATE TABLE chargers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    charger_type VARCHAR(50) NOT NULL,
    connector_type VARCHAR(50) NOT NULL,
    power_kw DECIMAL(6,2) NOT NULL,
    price_per_unit DECIMAL(10,2),
    price_unit VARCHAR(20) DEFAULT 'kWh',
    is_free BOOLEAN DEFAULT FALSE,
    availability_hours VARCHAR(100),
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    address VARCHAR(500) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    images TEXT[],
    amenities TEXT[],
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_chargers_owner ON chargers(owner_id);
CREATE INDEX idx_chargers_city ON chargers(city);
CREATE INDEX idx_chargers_status ON chargers(status);
CREATE INDEX idx_chargers_type ON chargers(charger_type);
CREATE INDEX idx_chargers_location ON chargers(latitude, longitude);
```

### 5.2 Create Charger Enums

**src/main/java/com/wayrest/charger/ChargerType.java**
```java
package com.wayrest.charger;

public enum ChargerType {
    HOME,
    COMMERCIAL,
    WORKPLACE,
    PUBLIC
}
```

**src/main/java/com/wayrest/charger/ConnectorType.java**
```java
package com.wayrest.charger;

public enum ConnectorType {
    TYPE_2,
    CCS2,
    CHADEMO,
    GBDC,
    WALL_SOCKET
}
```

**src/main/java/com/wayrest/charger/ChargerStatus.java**
```java
package com.wayrest.charger;

public enum ChargerStatus {
    ACTIVE,
    INACTIVE,
    PENDING_APPROVAL
}
```

### 5.3 Create Charger Entity

**src/main/java/com/wayrest/charger/Charger.java**
```java
package com.wayrest.charger;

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
@Table(name = "chargers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Charger {
    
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
    @Column(name = "charger_type", nullable = false)
    private ChargerType chargerType;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "connector_type", nullable = false)
    private ConnectorType connectorType;
    
    @Column(name = "power_kw", nullable = false, precision = 6, scale = 2)
    private BigDecimal powerKw;
    
    @Column(name = "price_per_unit", precision = 10, scale = 2)
    private BigDecimal pricePerUnit;
    
    @Column(name = "price_unit", length = 20)
    private String priceUnit = "kWh";
    
    @Column(name = "is_free")
    private Boolean isFree = false;
    
    @Column(name = "availability_hours", length = 100)
    private String availabilityHours;
    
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
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChargerStatus status = ChargerStatus.ACTIVE;
    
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

### 5.4 Create Charger DTOs

**src/main/java/com/wayrest/charger/dto/ChargerRequest.java**
```java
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
```

**src/main/java/com/wayrest/charger/dto/ChargerResponse.java**
```java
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
```

**src/main/java/com/wayrest/charger/dto/ChargerListResponse.java**
```java
package com.wayrest.charger.dto;

import com.wayrest.charger.*;
import java.math.BigDecimal;
import java.util.UUID;

public record ChargerListResponse(
    UUID id,
    String title,
    ChargerType chargerType,
    ConnectorType connectorType,
    BigDecimal powerKw,
    BigDecimal pricePerUnit,
    Boolean isFree,
    String city,
    String address,
    Double distanceKm,
    String thumbnailImage
) {}
```

### 5.5 Create Charger Exception

**src/main/java/com/wayrest/charger/exception/ChargerNotFoundException.java**
```java
package com.wayrest.charger.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class ChargerNotFoundException extends RuntimeException {
    public ChargerNotFoundException(String message) {
        super(message);
    }
}
```

### 5.6 Create ChargerRepository

**src/main/java/com/wayrest/charger/ChargerRepository.java**
```java
package com.wayrest.charger;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Repository
public interface ChargerRepository extends JpaRepository<Charger, UUID> {
    
    List<Charger> findByOwnerIdOrderByCreatedAtDesc(UUID ownerId);
    
    @Query("""
        SELECT c FROM Charger c 
        WHERE c.status = 'ACTIVE' 
        AND c.city = :city 
        ORDER BY c.createdAt DESC
        """)
    Page<Charger> findActiveChargersByCity(@Param("city") String city, Pageable pageable);
    
    @Query("""
        SELECT c FROM Charger c 
        WHERE c.status = 'ACTIVE'
        ORDER BY c.createdAt DESC
        """)
    Page<Charger> findAllActive(Pageable pageable);
    
    @Query(value = """
        SELECT c.*, 
               (earth_distance(
                   ll_to_earth(:lat, :lng), 
                   ll_to_earth(c.latitude, c.longitude)
               ) / 1000) as distance_km
        FROM chargers c 
        WHERE c.status = 'ACTIVE'
        AND earth_box(ll_to_earth(:lat, :lng), :radiusMeters) @> ll_to_earth(c.latitude, c.longitude)
        ORDER BY distance_km
        LIMIT :limit
        """, nativeQuery = true)
    List<Object[]> findChargersNearLocation(
        @Param("lat") double lat,
        @Param("lng") double lng,
        @Param("radiusMeters") int radiusMeters,
        @Param("limit") int limit
    );
    
    @Query("SELECT COUNT(c) FROM Charger c WHERE c.owner.id = :ownerId")
    int countByOwnerId(@Param("ownerId") UUID ownerId);
}
```

### 5.7 Create ChargerService

**src/main/java/com/wayrest/charger/ChargerService.java**
```java
package com.wayrest.charger;

import com.wayrest.charger.dto.*;
import com.wayrest.charger.exception.ChargerNotFoundException;
import com.wayrest.common.dto.PageResponse;
import com.wayrest.common.util.SecurityUtils;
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
public class ChargerService {
    
    private final ChargerRepository chargerRepository;
    private final UserService userService;
    private final SecurityUtils securityUtils;
    
    @Transactional
    public ChargerResponse createCharger(ChargerRequest request) {
        User owner = userService.getCurrentUserEntity();
        
        Charger charger = Charger.builder()
            .owner(owner)
            .title(request.title())
            .description(request.description())
            .chargerType(request.chargerType())
            .connectorType(request.connectorType())
            .powerKw(request.powerKw())
            .pricePerUnit(request.pricePerUnit())
            .priceUnit(request.priceUnit() != null ? request.priceUnit() : "kWh")
            .isFree(request.isFree() != null ? request.isFree() : false)
            .availabilityHours(request.availabilityHours())
            .latitude(request.latitude())
            .longitude(request.longitude())
            .address(request.address())
            .city(request.city())
            .state(request.state())
            .pincode(request.pincode())
            .images(request.images())
            .amenities(request.amenities())
            .status(ChargerStatus.ACTIVE)
            .build();
        
        Charger saved = chargerRepository.save(charger);
        log.info("Charger created: {} by user: {}", saved.getId(), owner.getEmail());
        return toResponse(saved);
    }
    
    @Transactional(readOnly = true)
    public ChargerResponse getChargerById(UUID id) {
        Charger charger = chargerRepository.findById(id)
            .orElseThrow(() -> new ChargerNotFoundException("Charger not found: " + id));
        return toResponse(charger);
    }
    
    @Transactional(readOnly = true)
    public List<ChargerListResponse> getMyChargers() {
        User owner = userService.getCurrentUserEntity();
        return chargerRepository.findByOwnerIdOrderByCreatedAtDesc(owner.getId())
            .stream()
            .map(this::toListResponse)
            .toList();
    }
    
    @Transactional
    public ChargerResponse updateCharger(UUID id, ChargerRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        Charger charger = chargerRepository.findById(id)
            .orElseThrow(() -> new ChargerNotFoundException("Charger not found: " + id));
        
        if (!charger.getOwner().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only update your own chargers");
        }
        
        updateChargerFields(charger, request);
        Charger saved = chargerRepository.save(charger);
        log.info("Charger updated: {}", saved.getId());
        return toResponse(saved);
    }
    
    @Transactional
    public void deleteCharger(UUID id) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        Charger charger = chargerRepository.findById(id)
            .orElseThrow(() -> new ChargerNotFoundException("Charger not found: " + id));
        
        if (!charger.getOwner().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only delete your own chargers");
        }
        
        chargerRepository.delete(charger);
        log.info("Charger deleted: {}", id);
    }
    
    @Transactional(readOnly = true)
    public PageResponse<ChargerListResponse> searchChargers(
            BigDecimal lat, BigDecimal lng, Integer radiusKm, String city,
            int page, int size) {
        
        // Location-based search
        if (lat != null && lng != null) {
            int radiusMeters = (radiusKm != null ? radiusKm : 10) * 1000;
            List<Object[]> results = chargerRepository.findChargersNearLocation(
                lat.doubleValue(), lng.doubleValue(), radiusMeters, size);
            
            List<ChargerListResponse> chargers = results.stream()
                .map(this::mapNativeResult)
                .toList();
            
            return new PageResponse<>(chargers, page, size, chargers.size(), 1);
        }
        
        // City-based search
        if (city != null && !city.isBlank()) {
            Page<Charger> chargerPage = chargerRepository.findActiveChargersByCity(
                city, PageRequest.of(page, size));
            return toPageResponse(chargerPage, page, size);
        }
        
        // Default: all active chargers
        Page<Charger> chargerPage = chargerRepository.findAllActive(PageRequest.of(page, size));
        return toPageResponse(chargerPage, page, size);
    }
    
    private void updateChargerFields(Charger charger, ChargerRequest request) {
        charger.setTitle(request.title());
        charger.setDescription(request.description());
        charger.setChargerType(request.chargerType());
        charger.setConnectorType(request.connectorType());
        charger.setPowerKw(request.powerKw());
        charger.setPricePerUnit(request.pricePerUnit());
        charger.setPriceUnit(request.priceUnit());
        charger.setIsFree(request.isFree());
        charger.setAvailabilityHours(request.availabilityHours());
        charger.setLatitude(request.latitude());
        charger.setLongitude(request.longitude());
        charger.setAddress(request.address());
        charger.setCity(request.city());
        charger.setState(request.state());
        charger.setPincode(request.pincode());
        charger.setImages(request.images());
        charger.setAmenities(request.amenities());
    }
    
    private ChargerListResponse mapNativeResult(Object[] row) {
        Charger c = (Charger) row[0];
        Double distance = row[1] != null ? ((Number) row[1]).doubleValue() : null;
        return toListResponseWithDistance(c, distance);
    }
    
    private PageResponse<ChargerListResponse> toPageResponse(Page<Charger> page, int pageNum, int size) {
        return new PageResponse<>(
            page.getContent().stream().map(this::toListResponse).toList(),
            pageNum, size, page.getTotalElements(), page.getTotalPages()
        );
    }
    
    private ChargerResponse toResponse(Charger charger) {
        return new ChargerResponse(
            charger.getId(), charger.getOwner().getId(), charger.getOwner().getName(),
            charger.getTitle(), charger.getDescription(), charger.getChargerType(),
            charger.getConnectorType(), charger.getPowerKw(), charger.getPricePerUnit(),
            charger.getPriceUnit(), charger.getIsFree(), charger.getAvailabilityHours(),
            charger.getLatitude(), charger.getLongitude(), charger.getAddress(),
            charger.getCity(), charger.getState(), charger.getPincode(),
            charger.getImages(), charger.getAmenities(), charger.getStatus(),
            charger.getCreatedAt()
        );
    }
    
    private ChargerListResponse toListResponse(Charger charger) {
        return toListResponseWithDistance(charger, null);
    }
    
    private ChargerListResponse toListResponseWithDistance(Charger charger, Double distance) {
        String thumbnail = charger.getImages() != null && !charger.getImages().isEmpty() 
            ? charger.getImages().get(0) : null;
        return new ChargerListResponse(
            charger.getId(), charger.getTitle(), charger.getChargerType(),
            charger.getConnectorType(), charger.getPowerKw(), charger.getPricePerUnit(),
            charger.getIsFree(), charger.getCity(), charger.getAddress(),
            distance, thumbnail
        );
    }
}
```

### 5.8 Create ChargerController

**src/main/java/com/wayrest/charger/ChargerController.java**
```java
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
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
            chargerService.searchChargers(lat, lng, radius, city, page, size)
        );
    }
}
```

### Phase 5 Verification
- [ ] `chargers` table created by Flyway
- [ ] POST /api/v1/chargers creates charger with auth token
- [ ] GET /api/v1/chargers/{id} returns charger (public)
- [ ] GET /api/v1/chargers/my returns user's chargers (auth required)
- [ ] PUT /api/v1/chargers/{id} updates own charger
- [ ] Cannot update/delete others' chargers
- [ ] GET /api/v1/chargers/search works (public)

---

## Next Steps
Proceed to **PART_06_SPACE_MODULE.md** for Phase 6: Space Module Implementation.
