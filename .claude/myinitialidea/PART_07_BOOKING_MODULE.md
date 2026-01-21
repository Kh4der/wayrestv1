# WayRest Build Guide - Part 7: Booking Module

> **Navigation**: Part 7 of 10 | Prev: PART_06_SPACE_MODULE.md | Next: PART_08_PAYMENT.md

---

## Phase 8: Booking Module

### Objective
Implement booking functionality for chargers and spaces.

### 8.1 Create Database Migration

**src/main/resources/db/migration/V4__create_bookings_table.sql**
```sql
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    charger_id UUID REFERENCES chargers(id) ON DELETE SET NULL,
    space_id UUID REFERENCES spaces(id) ON DELETE SET NULL,
    booking_type VARCHAR(20) NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_booking_type CHECK (
        (booking_type = 'CHARGER' AND charger_id IS NOT NULL AND space_id IS NULL) OR
        (booking_type = 'SPACE' AND space_id IS NOT NULL AND charger_id IS NULL)
    )
);

CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_charger ON bookings(charger_id);
CREATE INDEX idx_bookings_space ON bookings(space_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_time ON bookings(start_time, end_time);
```

### 8.2 Create Booking Enums

**src/main/java/com/wayrest/booking/BookingType.java**
```java
package com.wayrest.booking;

public enum BookingType {
    CHARGER,
    SPACE
}
```

**src/main/java/com/wayrest/booking/BookingStatus.java**
```java
package com.wayrest.booking;

public enum BookingStatus {
    PENDING,        // Awaiting payment
    CONFIRMED,      // Payment successful
    CANCELLED,      // User cancelled
    COMPLETED,      // Service used
    REFUNDED        // Payment refunded
}
```

### 8.3 Create Booking Entity

**src/main/java/com/wayrest/booking/Booking.java**
```java
package com.wayrest.booking;

import com.wayrest.charger.Charger;
import com.wayrest.space.Space;
import com.wayrest.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "charger_id")
    private Charger charger;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "space_id")
    private Space space;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "booking_type", nullable = false)
    private BookingType bookingType;
    
    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;
    
    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;
    
    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;
    
    @Column(length = 3)
    private String currency = "INR";
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingStatus status = BookingStatus.PENDING;
    
    @Column(columnDefinition = "TEXT")
    private String notes;
    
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

### 8.4 Create Booking DTOs

**src/main/java/com/wayrest/booking/dto/BookingRequest.java**
```java
package com.wayrest.booking.dto;

import com.wayrest.booking.BookingType;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingRequest(
    @NotNull(message = "Booking type is required")
    BookingType bookingType,
    
    UUID chargerId,
    UUID spaceId,
    
    @NotNull(message = "Start time is required")
    @Future(message = "Start time must be in the future")
    LocalDateTime startTime,
    
    @NotNull(message = "End time is required")
    @Future(message = "End time must be in the future")
    LocalDateTime endTime,
    
    String notes
) {}
```

**src/main/java/com/wayrest/booking/dto/BookingResponse.java**
```java
package com.wayrest.booking.dto;

import com.wayrest.booking.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingResponse(
    UUID id,
    UUID userId,
    String userName,
    BookingType bookingType,
    UUID chargerId,
    String chargerTitle,
    UUID spaceId,
    String spaceTitle,
    LocalDateTime startTime,
    LocalDateTime endTime,
    BigDecimal totalAmount,
    String currency,
    BookingStatus status,
    String notes,
    LocalDateTime createdAt
) {}
```

**src/main/java/com/wayrest/booking/dto/BookingListResponse.java**
```java
package com.wayrest.booking.dto;

import com.wayrest.booking.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingListResponse(
    UUID id,
    BookingType bookingType,
    String listingTitle,
    String listingCity,
    LocalDateTime startTime,
    LocalDateTime endTime,
    BigDecimal totalAmount,
    BookingStatus status,
    LocalDateTime createdAt
) {}
```

### 8.5 Create Booking Exception

**src/main/java/com/wayrest/booking/exception/BookingNotFoundException.java**
```java
package com.wayrest.booking.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class BookingNotFoundException extends RuntimeException {
    public BookingNotFoundException(String message) {
        super(message);
    }
}
```

### 8.6 Create BookingRepository

**src/main/java/com/wayrest/booking/BookingRepository.java**
```java
package com.wayrest.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface BookingRepository extends JpaRepository<Booking, UUID> {
    
    List<Booking> findByUserIdOrderByCreatedAtDesc(UUID userId);
    
    @Query("""
        SELECT b FROM Booking b 
        WHERE b.charger.id = :chargerId 
        AND b.status IN ('PENDING', 'CONFIRMED')
        AND ((b.startTime <= :endTime AND b.endTime >= :startTime))
        """)
    List<Booking> findOverlappingChargerBookings(
        @Param("chargerId") UUID chargerId,
        @Param("startTime") LocalDateTime startTime,
        @Param("endTime") LocalDateTime endTime
    );
    
    @Query("""
        SELECT b FROM Booking b 
        WHERE b.space.id = :spaceId 
        AND b.status IN ('PENDING', 'CONFIRMED')
        AND ((b.startTime <= :endTime AND b.endTime >= :startTime))
        """)
    List<Booking> findOverlappingSpaceBookings(
        @Param("spaceId") UUID spaceId,
        @Param("startTime") LocalDateTime startTime,
        @Param("endTime") LocalDateTime endTime
    );
    
    @Query("SELECT COUNT(b) FROM Booking b WHERE b.user.id = :userId")
    int countByUserId(@Param("userId") UUID userId);
}
```

### 8.7 Create BookingService

**src/main/java/com/wayrest/booking/BookingService.java**
```java
package com.wayrest.booking;

import com.wayrest.booking.dto.*;
import com.wayrest.booking.exception.BookingNotFoundException;
import com.wayrest.charger.Charger;
import com.wayrest.charger.ChargerRepository;
import com.wayrest.charger.exception.ChargerNotFoundException;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.space.Space;
import com.wayrest.space.SpaceRepository;
import com.wayrest.space.exception.SpaceNotFoundException;
import com.wayrest.user.User;
import com.wayrest.user.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class BookingService {
    
    private final BookingRepository bookingRepository;
    private final ChargerRepository chargerRepository;
    private final SpaceRepository spaceRepository;
    private final UserService userService;
    private final SecurityUtils securityUtils;
    
    @Transactional
    public BookingResponse createBooking(BookingRequest request) {
        User user = userService.getCurrentUserEntity();
        
        // Validate request
        validateBookingRequest(request);
        
        BigDecimal totalAmount;
        Charger charger = null;
        Space space = null;
        
        if (request.bookingType() == BookingType.CHARGER) {
            charger = chargerRepository.findById(request.chargerId())
                .orElseThrow(() -> new ChargerNotFoundException("Charger not found"));
            
            // Check for overlapping bookings
            List<Booking> overlapping = bookingRepository.findOverlappingChargerBookings(
                request.chargerId(), request.startTime(), request.endTime());
            if (!overlapping.isEmpty()) {
                throw new IllegalStateException("Charger is already booked for this time slot");
            }
            
            totalAmount = calculateChargerAmount(charger, request.startTime(), request.endTime());
        } else {
            space = spaceRepository.findById(request.spaceId())
                .orElseThrow(() -> new SpaceNotFoundException("Space not found"));
            
            List<Booking> overlapping = bookingRepository.findOverlappingSpaceBookings(
                request.spaceId(), request.startTime(), request.endTime());
            if (!overlapping.isEmpty()) {
                throw new IllegalStateException("Space is already booked for this time slot");
            }
            
            totalAmount = calculateSpaceAmount(space, request.startTime(), request.endTime());
        }
        
        Booking booking = Booking.builder()
            .user(user)
            .charger(charger)
            .space(space)
            .bookingType(request.bookingType())
            .startTime(request.startTime())
            .endTime(request.endTime())
            .totalAmount(totalAmount)
            .currency("INR")
            .status(BookingStatus.PENDING)
            .notes(request.notes())
            .build();
        
        Booking saved = bookingRepository.save(booking);
        log.info("Booking created: {} for user: {}", saved.getId(), user.getEmail());
        
        return toResponse(saved);
    }
    
    @Transactional(readOnly = true)
    public BookingResponse getBookingById(UUID id) {
        Booking booking = bookingRepository.findById(id)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found: " + id));
        
        // Verify user can view this booking
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        if (!booking.getUser().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only view your own bookings");
        }
        
        return toResponse(booking);
    }
    
    @Transactional(readOnly = true)
    public List<BookingListResponse> getMyBookings() {
        User user = userService.getCurrentUserEntity();
        return bookingRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
            .stream()
            .map(this::toListResponse)
            .toList();
    }
    
    @Transactional
    public void confirmBooking(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found"));
        
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new IllegalStateException("Booking is not in PENDING status");
        }
        
        booking.setStatus(BookingStatus.CONFIRMED);
        bookingRepository.save(booking);
        log.info("Booking confirmed: {}", bookingId);
    }
    
    @Transactional
    public void cancelBooking(UUID bookingId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found"));
        
        if (!booking.getUser().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only cancel your own bookings");
        }
        
        if (booking.getStatus() != BookingStatus.PENDING && 
            booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new IllegalStateException("Cannot cancel booking in status: " + booking.getStatus());
        }
        
        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);
        log.info("Booking cancelled: {}", bookingId);
    }
    
    @Transactional(readOnly = true)
    public Booking getBookingEntityById(UUID id) {
        return bookingRepository.findById(id)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found: " + id));
    }
    
    private void validateBookingRequest(BookingRequest request) {
        if (request.bookingType() == BookingType.CHARGER && request.chargerId() == null) {
            throw new IllegalArgumentException("Charger ID required for CHARGER booking");
        }
        if (request.bookingType() == BookingType.SPACE && request.spaceId() == null) {
            throw new IllegalArgumentException("Space ID required for SPACE booking");
        }
        if (request.endTime().isBefore(request.startTime())) {
            throw new IllegalArgumentException("End time must be after start time");
        }
    }
    
    private BigDecimal calculateChargerAmount(Charger charger, 
            java.time.LocalDateTime start, java.time.LocalDateTime end) {
        if (charger.getIsFree()) {
            return BigDecimal.ZERO;
        }
        long hours = Duration.between(start, end).toHours();
        if (hours < 1) hours = 1;
        return charger.getPricePerUnit().multiply(BigDecimal.valueOf(hours));
    }
    
    private BigDecimal calculateSpaceAmount(Space space, 
            java.time.LocalDateTime start, java.time.LocalDateTime end) {
        long days = Duration.between(start, end).toDays();
        if (days < 1) days = 1;
        return space.getPrice().multiply(BigDecimal.valueOf(days));
    }
    
    private BookingResponse toResponse(Booking b) {
        return new BookingResponse(
            b.getId(),
            b.getUser().getId(),
            b.getUser().getName(),
            b.getBookingType(),
            b.getCharger() != null ? b.getCharger().getId() : null,
            b.getCharger() != null ? b.getCharger().getTitle() : null,
            b.getSpace() != null ? b.getSpace().getId() : null,
            b.getSpace() != null ? b.getSpace().getTitle() : null,
            b.getStartTime(),
            b.getEndTime(),
            b.getTotalAmount(),
            b.getCurrency(),
            b.getStatus(),
            b.getNotes(),
            b.getCreatedAt()
        );
    }
    
    private BookingListResponse toListResponse(Booking b) {
        String title = b.getCharger() != null ? b.getCharger().getTitle() : 
                       b.getSpace() != null ? b.getSpace().getTitle() : "Unknown";
        String city = b.getCharger() != null ? b.getCharger().getCity() : 
                      b.getSpace() != null ? b.getSpace().getCity() : "";
        
        return new BookingListResponse(
            b.getId(), b.getBookingType(), title, city,
            b.getStartTime(), b.getEndTime(),
            b.getTotalAmount(), b.getStatus(), b.getCreatedAt()
        );
    }
}
```

### 8.8 Create BookingController

**src/main/java/com/wayrest/booking/BookingController.java**
```java
package com.wayrest.booking;

import com.wayrest.booking.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {
    
    private final BookingService bookingService;
    
    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(bookingService.createBooking(request));
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<BookingResponse> getBookingById(@PathVariable UUID id) {
        return ResponseEntity.ok(bookingService.getBookingById(id));
    }
    
    @GetMapping("/my")
    public ResponseEntity<List<BookingListResponse>> getMyBookings() {
        return ResponseEntity.ok(bookingService.getMyBookings());
    }
    
    @PostMapping("/{id}/cancel")
    public ResponseEntity<Void> cancelBooking(@PathVariable UUID id) {
        bookingService.cancelBooking(id);
        return ResponseEntity.noContent().build();
    }
}
```

### Booking Flow Summary

```
1. User browses chargers/spaces (public APIs)
2. User creates booking → POST /api/v1/bookings
   - Validates time slot availability
   - Calculates total amount
   - Creates booking with status: PENDING
3. Returns booking with ID and amount
4. User initiates payment (Phase 9)
5. On payment success → booking status: CONFIRMED
6. User can cancel if PENDING or CONFIRMED
```

### Phase 8 Verification
- [ ] `bookings` table created by Flyway
- [ ] Can create booking for charger
- [ ] Can create booking for space
- [ ] Overlapping bookings rejected
- [ ] GET /api/v1/bookings/my returns user's bookings
- [ ] Can cancel own booking
- [ ] Cannot view/cancel others' bookings

---

## Next Steps
Proceed to **PART_08_PAYMENT.md** for Phase 9: Stripe Payment Integration.
