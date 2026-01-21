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
    Page<Charger> findActiveChargersByCity(
        @Param("city") String city,
        Pageable pageable
    );

    @Query("""
        SELECT c FROM Charger c
        WHERE c.status = 'ACTIVE'
        ORDER BY c.createdAt DESC
        """)
    Page<Charger> findActiveChargers(Pageable pageable);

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
        """,
        nativeQuery = true)
    List<Object[]> findChargersNearLocation(
        @Param("lat") BigDecimal lat,
        @Param("lng") BigDecimal lng,
        @Param("radiusMeters") int radiusMeters
    );

    @Query("""
        SELECT COUNT(c) FROM Charger c
        WHERE c.owner.id = :ownerId
        """)
    int countByOwnerId(@Param("ownerId") UUID ownerId);
}
