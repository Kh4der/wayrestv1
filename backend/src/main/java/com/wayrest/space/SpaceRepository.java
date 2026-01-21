package com.wayrest.space;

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
public interface SpaceRepository extends JpaRepository<Space, UUID> {

    List<Space> findByOwnerIdOrderByCreatedAtDesc(UUID ownerId);

    @Query("""
        SELECT s FROM Space s
        WHERE s.status = 'ACTIVE'
        AND s.city = :city
        ORDER BY s.createdAt DESC
        """)
    Page<Space> findActiveSpacesByCity(
        @Param("city") String city,
        Pageable pageable
    );

    @Query("""
        SELECT s FROM Space s
        WHERE s.status = 'ACTIVE'
        ORDER BY s.createdAt DESC
        """)
    Page<Space> findActiveSpaces(Pageable pageable);

    @Query(value = """
        SELECT s.*,
               (earth_distance(
                   ll_to_earth(:lat, :lng),
                   ll_to_earth(s.latitude, s.longitude)
               ) / 1000) as distance_km
        FROM spaces s
        WHERE s.status = 'ACTIVE'
        AND earth_box(ll_to_earth(:lat, :lng), :radiusMeters) @> ll_to_earth(s.latitude, s.longitude)
        ORDER BY distance_km
        """,
        nativeQuery = true)
    List<Object[]> findSpacesNearLocation(
        @Param("lat") BigDecimal lat,
        @Param("lng") BigDecimal lng,
        @Param("radiusMeters") int radiusMeters
    );

    @Query("""
        SELECT COUNT(s) FROM Space s
        WHERE s.owner.id = :ownerId
        """)
    int countByOwnerId(@Param("ownerId") UUID ownerId);
}
