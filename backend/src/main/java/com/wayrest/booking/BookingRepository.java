package com.wayrest.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface BookingRepository extends JpaRepository<Booking, UUID> {

    List<Booking> findByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query("""
        SELECT b FROM Booking b
        WHERE b.charger.id = :chargerId
        AND b.status IN ('PENDING', 'CONFIRMED')
        ORDER BY b.startTime
        """)
    List<Booking> findActiveBookingsForCharger(@Param("chargerId") UUID chargerId);

    @Query("""
        SELECT b FROM Booking b
        WHERE b.space.id = :spaceId
        AND b.status IN ('PENDING', 'CONFIRMED')
        ORDER BY b.startTime
        """)
    List<Booking> findActiveBookingsForSpace(@Param("spaceId") UUID spaceId);

    @Query("""
        SELECT COUNT(b) FROM Booking b
        WHERE b.user.id = :userId
        """)
    int countByUserId(@Param("userId") UUID userId);

    @Query("""
        SELECT b FROM Booking b
        LEFT JOIN b.charger c
        LEFT JOIN b.space s
        WHERE c.owner.id = :ownerId OR s.owner.id = :ownerId
        ORDER BY b.createdAt DESC
        """)
    List<Booking> findBookingsForOwner(@Param("ownerId") UUID ownerId);

    @Query("""
        SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
        FROM Booking b
        WHERE b.charger.id = :chargerId
        AND b.status = 'CONFIRMED'
        """)
    boolean hasConfirmedBookingForCharger(@Param("chargerId") UUID chargerId);

    @Query("""
        SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
        FROM Booking b
        WHERE b.space.id = :spaceId
        AND b.status = 'CONFIRMED'
        """)
    boolean hasConfirmedBookingForSpace(@Param("spaceId") UUID spaceId);

    @Query("""
        SELECT b.charger.id FROM Booking b
        WHERE b.charger IS NOT NULL
        AND b.status = 'CONFIRMED'
        """)
    List<UUID> findAllConfirmedChargerIds();

    @Query("""
        SELECT b.space.id FROM Booking b
        WHERE b.space IS NOT NULL
        AND b.status = 'CONFIRMED'
        """)
    List<UUID> findAllConfirmedSpaceIds();

    // Check if charger has any active (PENDING or CONFIRMED) booking
    @Query("""
        SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
        FROM Booking b
        WHERE b.charger.id = :chargerId
        AND b.status IN ('PENDING', 'CONFIRMED')
        """)
    boolean hasActiveBookingForCharger(@Param("chargerId") UUID chargerId);

    // Check if space has any active (PENDING or CONFIRMED) booking
    @Query("""
        SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
        FROM Booking b
        WHERE b.space.id = :spaceId
        AND b.status IN ('PENDING', 'CONFIRMED')
        """)
    boolean hasActiveBookingForSpace(@Param("spaceId") UUID spaceId);

    // Check if user already has active booking for charger
    @Query("""
        SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
        FROM Booking b
        WHERE b.user.id = :userId
        AND b.charger.id = :chargerId
        AND b.status IN ('PENDING', 'CONFIRMED')
        """)
    boolean hasActiveBookingByUserForCharger(@Param("userId") UUID userId, @Param("chargerId") UUID chargerId);

    // Check if user already has active booking for space
    @Query("""
        SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
        FROM Booking b
        WHERE b.user.id = :userId
        AND b.space.id = :spaceId
        AND b.status IN ('PENDING', 'CONFIRMED')
        """)
    boolean hasActiveBookingByUserForSpace(@Param("userId") UUID userId, @Param("spaceId") UUID spaceId);
}
