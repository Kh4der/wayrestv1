package com.wayrest.space;

import com.wayrest.booking.BookingRepository;
import com.wayrest.common.dto.PageResponse;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.space.dto.*;
import com.wayrest.space.exception.SpaceNotFoundException;
import com.wayrest.user.User;
import com.wayrest.user.UserRepository;
import com.wayrest.user.exception.UserNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class SpaceService {

    private final SpaceRepository spaceRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final SecurityUtils securityUtils;

    @Transactional
    public SpaceResponse createSpace(SpaceRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User owner = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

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
            .hasPowerConnection(request.hasPowerConnection() != null ? request.hasPowerConnection() : false)
            .powerCapacityKw(request.powerCapacityKw())
            .hasWater(request.hasWater() != null ? request.hasWater() : false)
            .hasParking(request.hasParking() != null ? request.hasParking() : false)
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
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User owner = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        return spaceRepository.findByOwnerIdOrderByCreatedAtDesc(owner.getId())
            .stream()
            .map(this::toListResponse)
            .toList();
    }

    @Transactional
    public SpaceResponse updateSpace(UUID id, SpaceRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        Space space = spaceRepository.findById(id)
            .orElseThrow(() -> new SpaceNotFoundException("Space not found: " + id));

        // Verify ownership
        if (!space.getOwner().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only update your own spaces");
        }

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
            SpaceType type, ListingType listingType,
            int page, int size) {

        // Get all confirmed space IDs for efficient lookup
        Set<UUID> confirmedSpaceIds = new HashSet<>(bookingRepository.findAllConfirmedSpaceIds());

        // If location provided, use location-based search
        if (lat != null && lng != null) {
            int radiusMeters = (radiusKm != null ? radiusKm : 10) * 1000;
            List<Object[]> results = spaceRepository.findSpacesNearLocation(lat, lng, radiusMeters);

            List<SpaceListResponse> spaces = results.stream()
                .map(row -> {
                    // Native query returns s.* columns plus distance_km
                    // Column order: id(0), owner_id(1), title(2), description(3), space_type(4),
                    // listing_type(5), area_sqft(6), price(7), price_unit(8), partnership_terms(9),
                    // latitude(10), longitude(11), address(12), city(13), state(14), pincode(15),
                    // images(16), amenities(17), has_power_connection(18), power_capacity_kw(19),
                    // has_water(20), has_parking(21), status(22), created_at(23), updated_at(24), distance_km(25)
                    UUID spaceId = (UUID) row[0];
                    UUID ownerId = (UUID) row[1];
                    String spaceTitle = (String) row[2];
                    String spaceDescription = (String) row[3];
                    String spaceTypeStr = (String) row[4];
                    String listingTypeStr = (String) row[5];
                    Integer areaSqft = row[6] != null ? ((Number) row[6]).intValue() : null;
                    BigDecimal price = (BigDecimal) row[7];
                    String priceUnit = (String) row[8];
                    BigDecimal latitude = (BigDecimal) row[10];
                    BigDecimal longitude = (BigDecimal) row[11];
                    String spaceAddress = (String) row[12];
                    String spaceCity = (String) row[13];
                    String spaceState = (String) row[14];
                    String spacePincode = (String) row[15];
                    Boolean hasPower = (Boolean) row[18];
                    Double distance = ((Number) row[row.length - 1]).doubleValue();

                    return new SpaceListResponse(
                        spaceId,
                        ownerId,
                        spaceTitle,
                        spaceDescription,
                        SpaceType.valueOf(spaceTypeStr),
                        ListingType.valueOf(listingTypeStr),
                        areaSqft,
                        price,
                        priceUnit,
                        spaceCity,
                        spaceState,
                        spaceAddress,
                        spacePincode,
                        latitude,
                        longitude,
                        hasPower,
                        distance,
                        null,
                        confirmedSpaceIds.contains(spaceId)
                    );
                })
                .toList();

            return new PageResponse<>(spaces, page, size, spaces.size(), 1);
        }

        // Otherwise, search by city
        if (city != null) {
            Page<Space> spacePage = spaceRepository.findActiveSpacesByCity(
                city, PageRequest.of(page, size));

            return new PageResponse<>(
                spacePage.getContent().stream()
                    .map(s -> toListResponseWithConfirmedStatus(s, null, confirmedSpaceIds))
                    .toList(),
                page, size, spacePage.getTotalElements(), spacePage.getTotalPages()
            );
        }

        // Default: return all active spaces
        Page<Space> spacePage = spaceRepository.findActiveSpaces(PageRequest.of(page, size));
        return new PageResponse<>(
            spacePage.getContent().stream()
                .map(s -> toListResponseWithConfirmedStatus(s, null, confirmedSpaceIds))
                .toList(),
            page, size, spacePage.getTotalElements(), spacePage.getTotalPages()
        );
    }

    private SpaceResponse toResponse(Space space) {
        return new SpaceResponse(
            space.getId(),
            space.getOwner().getId(),
            space.getOwner().getName(),
            space.getTitle(),
            space.getDescription(),
            space.getSpaceType(),
            space.getListingType(),
            space.getAreaSqft(),
            space.getPrice(),
            space.getPriceUnit(),
            space.getPartnershipTerms(),
            space.getLatitude(),
            space.getLongitude(),
            space.getAddress(),
            space.getCity(),
            space.getState(),
            space.getPincode(),
            space.getImages(),
            space.getAmenities(),
            space.getHasPowerConnection(),
            space.getPowerCapacityKw(),
            space.getHasWater(),
            space.getHasParking(),
            space.getStatus(),
            space.getCreatedAt()
        );
    }

    private SpaceListResponse toListResponse(Space space) {
        // Check if this space has a confirmed booking
        boolean hasConfirmed = bookingRepository.hasConfirmedBookingForSpace(space.getId());
        return toListResponseWithConfirmedStatus(space, null, hasConfirmed);
    }

    private SpaceListResponse toListResponseWithConfirmedStatus(Space space, Double distance, Set<UUID> confirmedIds) {
        return toListResponseWithConfirmedStatus(space, distance, confirmedIds.contains(space.getId()));
    }

    private SpaceListResponse toListResponseWithConfirmedStatus(Space space, Double distance, boolean hasConfirmedBooking) {
        return new SpaceListResponse(
            space.getId(),
            space.getOwner().getId(),
            space.getTitle(),
            space.getDescription(),
            space.getSpaceType(),
            space.getListingType(),
            space.getAreaSqft(),
            space.getPrice(),
            space.getPriceUnit(),
            space.getCity(),
            space.getState(),
            space.getAddress(),
            space.getPincode(),
            space.getLatitude(),
            space.getLongitude(),
            space.getHasPowerConnection(),
            distance,
            space.getImages() != null && !space.getImages().isEmpty()
                ? space.getImages().get(0) : null,
            hasConfirmedBooking
        );
    }
}
