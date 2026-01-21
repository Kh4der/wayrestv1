package com.wayrest.charger;

import com.wayrest.booking.BookingRepository;
import com.wayrest.charger.dto.*;
import com.wayrest.charger.exception.ChargerNotFoundException;
import com.wayrest.common.dto.PageResponse;
import com.wayrest.common.util.SecurityUtils;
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
public class ChargerService {

    private final ChargerRepository chargerRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final SecurityUtils securityUtils;

    @Transactional
    public ChargerResponse createCharger(ChargerRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User owner = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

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
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User owner = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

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

        // Verify ownership
        if (!charger.getOwner().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only update your own chargers");
        }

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
            ChargerType type, ConnectorType connector, Boolean isFree,
            int page, int size) {

        // Get all confirmed charger IDs for efficient lookup
        Set<UUID> confirmedChargerIds = new HashSet<>(bookingRepository.findAllConfirmedChargerIds());

        // If location provided, use location-based search
        if (lat != null && lng != null) {
            int radiusMeters = (radiusKm != null ? radiusKm : 10) * 1000;
            List<Object[]> results = chargerRepository.findChargersNearLocation(lat, lng, radiusMeters);

            List<ChargerListResponse> chargers = results.stream()
                .map(row -> {
                    // Native query returns c.* columns plus distance_km
                    // Column order: id(0), owner_id(1), title(2), description(3), charger_type(4),
                    // connector_type(5), power_kw(6), price_per_unit(7), price_unit(8), is_free(9),
                    // availability_hours(10), latitude(11), longitude(12), address(13), city(14),
                    // state(15), pincode(16), images(17), amenities(18), status(19),
                    // created_at(20), updated_at(21), distance_km(22)
                    UUID chargerId = (UUID) row[0];
                    UUID ownerId = (UUID) row[1];
                    String chargerTitle = (String) row[2];
                    String chargerDescription = (String) row[3];
                    String chargerTypeStr = (String) row[4];
                    String connectorTypeStr = (String) row[5];
                    BigDecimal powerKw = (BigDecimal) row[6];
                    BigDecimal pricePerUnit = (BigDecimal) row[7];
                    String priceUnit = (String) row[8];
                    Boolean free = (Boolean) row[9];
                    BigDecimal latitude = (BigDecimal) row[11];
                    BigDecimal longitude = (BigDecimal) row[12];
                    String chargerAddress = (String) row[13];
                    String chargerCity = (String) row[14];
                    String chargerState = (String) row[15];
                    String chargerPincode = (String) row[16];
                    Double distance = ((Number) row[row.length - 1]).doubleValue();

                    return new ChargerListResponse(
                        chargerId,
                        ownerId,
                        chargerTitle,
                        chargerDescription,
                        ChargerType.valueOf(chargerTypeStr),
                        ConnectorType.valueOf(connectorTypeStr),
                        powerKw,
                        pricePerUnit,
                        priceUnit,
                        free,
                        chargerCity,
                        chargerState,
                        chargerAddress,
                        chargerPincode,
                        latitude,
                        longitude,
                        distance,
                        null,
                        confirmedChargerIds.contains(chargerId)
                    );
                })
                .toList();

            return new PageResponse<>(chargers, page, size, chargers.size(), 1);
        }

        // Otherwise, search by city
        if (city != null) {
            Page<Charger> chargerPage = chargerRepository.findActiveChargersByCity(
                city, PageRequest.of(page, size));

            return new PageResponse<>(
                chargerPage.getContent().stream()
                    .map(c -> toListResponseWithConfirmedStatus(c, null, confirmedChargerIds))
                    .toList(),
                page, size, chargerPage.getTotalElements(), chargerPage.getTotalPages()
            );
        }

        // Default: return all active chargers
        Page<Charger> chargerPage = chargerRepository.findActiveChargers(PageRequest.of(page, size));
        return new PageResponse<>(
            chargerPage.getContent().stream()
                .map(c -> toListResponseWithConfirmedStatus(c, null, confirmedChargerIds))
                .toList(),
            page, size, chargerPage.getTotalElements(), chargerPage.getTotalPages()
        );
    }

    private ChargerResponse toResponse(Charger charger) {
        return new ChargerResponse(
            charger.getId(),
            charger.getOwner().getId(),
            charger.getOwner().getName(),
            charger.getTitle(),
            charger.getDescription(),
            charger.getChargerType(),
            charger.getConnectorType(),
            charger.getPowerKw(),
            charger.getPricePerUnit(),
            charger.getPriceUnit(),
            charger.getIsFree(),
            charger.getAvailabilityHours(),
            charger.getLatitude(),
            charger.getLongitude(),
            charger.getAddress(),
            charger.getCity(),
            charger.getState(),
            charger.getPincode(),
            charger.getImages(),
            charger.getAmenities(),
            charger.getStatus(),
            charger.getCreatedAt()
        );
    }

    private ChargerListResponse toListResponse(Charger charger) {
        // Check if this charger has a confirmed booking
        boolean hasConfirmed = bookingRepository.hasConfirmedBookingForCharger(charger.getId());
        return toListResponseWithConfirmedStatus(charger, null, hasConfirmed);
    }

    private ChargerListResponse toListResponseWithConfirmedStatus(Charger charger, Double distance, Set<UUID> confirmedIds) {
        return toListResponseWithConfirmedStatus(charger, distance, confirmedIds.contains(charger.getId()));
    }

    private ChargerListResponse toListResponseWithConfirmedStatus(Charger charger, Double distance, boolean hasConfirmedBooking) {
        return new ChargerListResponse(
            charger.getId(),
            charger.getOwner().getId(),
            charger.getTitle(),
            charger.getDescription(),
            charger.getChargerType(),
            charger.getConnectorType(),
            charger.getPowerKw(),
            charger.getPricePerUnit(),
            charger.getPriceUnit(),
            charger.getIsFree(),
            charger.getCity(),
            charger.getState(),
            charger.getAddress(),
            charger.getPincode(),
            charger.getLatitude(),
            charger.getLongitude(),
            distance,
            charger.getImages() != null && !charger.getImages().isEmpty()
                ? charger.getImages().get(0) : null,
            hasConfirmedBooking
        );
    }
}
