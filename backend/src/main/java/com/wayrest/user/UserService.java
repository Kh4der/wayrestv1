package com.wayrest.user;

import com.wayrest.booking.BookingRepository;
import com.wayrest.charger.ChargerRepository;
import com.wayrest.charger.dto.ChargerListResponse;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.space.SpaceRepository;
import com.wayrest.space.dto.SpaceListResponse;
import com.wayrest.user.dto.*;
import com.wayrest.user.exception.UserNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final ChargerRepository chargerRepository;
    private final SpaceRepository spaceRepository;
    private final BookingRepository bookingRepository;
    private final SecurityUtils securityUtils;

    @Transactional
    public UserResponse createOrUpdateUser(UserRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();

        // First, try to find by keycloakId
        Optional<User> userByKeycloakId = userRepository.findByKeycloakId(keycloakId);

        if (userByKeycloakId.isPresent()) {
            // User found by keycloakId - update
            User existingUser = userByKeycloakId.get();
            existingUser.setName(request.name());
            existingUser.setPhone(request.phone());
            if (request.role() != null) {
                existingUser.setRole(request.role());
            }
            User savedUser = userRepository.save(existingUser);
            log.info("User updated: {}", savedUser.getEmail());
            return toResponse(savedUser);
        }

        // Not found by keycloakId - check if email exists (Keycloak ID mismatch scenario)
        Optional<User> userByEmail = userRepository.findByEmail(request.email());

        if (userByEmail.isPresent()) {
            // Email exists but keycloakId doesn't match - SYNC the keycloakId
            User existingUser = userByEmail.get();
            String oldKeycloakId = existingUser.getKeycloakId();
            existingUser.setKeycloakId(keycloakId);
            existingUser.setName(request.name());
            existingUser.setPhone(request.phone());
            if (request.role() != null) {
                existingUser.setRole(request.role());
            }
            User savedUser = userRepository.save(existingUser);
            log.info("User keycloakId synced: {} -> {} for email: {}", oldKeycloakId, keycloakId, savedUser.getEmail());
            return toResponse(savedUser);
        }

        // New user - create
        User newUser = User.builder()
            .keycloakId(keycloakId)
            .name(request.name())
            .email(request.email())
            .phone(request.phone())
            .role(request.role() != null ? request.role() : UserRole.EV_DRIVER)
            .build();

        User savedUser = userRepository.save(newUser);
        log.info("User created: {}", savedUser.getEmail());
        return toResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User user = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found. Please complete your profile setup."));
        return toResponse(user);
    }

    /**
     * Find user by keycloakId, or by email if keycloakId doesn't match (and sync).
     * Used by other services to get the current user with auto-sync capability.
     */
    @Transactional
    public User findOrSyncCurrentUser() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        Optional<String> emailOpt = securityUtils.getCurrentUserEmail();

        // First try by keycloakId
        Optional<User> userByKeycloakId = userRepository.findByKeycloakId(keycloakId);
        if (userByKeycloakId.isPresent()) {
            return userByKeycloakId.get();
        }

        // Try by email and sync if found
        if (emailOpt.isPresent()) {
            String email = emailOpt.get();
            Optional<User> userByEmail = userRepository.findByEmail(email);
            if (userByEmail.isPresent()) {
                User existingUser = userByEmail.get();
                String oldKeycloakId = existingUser.getKeycloakId();
                existingUser.setKeycloakId(keycloakId);
                User savedUser = userRepository.save(existingUser);
                log.info("Auto-synced keycloakId: {} -> {} for email: {}", oldKeycloakId, keycloakId, email);
                return savedUser;
            }
        }

        throw new UserNotFoundException("User not found. Please complete your profile setup.");
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID id) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new UserNotFoundException("User not found with id: " + id));
        return toResponse(user);
    }

    @Transactional
    public void deleteCurrentUser() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User user = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));
        userRepository.delete(user);
        log.info("User deleted: {}", user.getEmail());
    }

    @Transactional(readOnly = true)
    public UserListingsResponse getMyListings() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User user = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        // Get all confirmed booking IDs for efficient lookup
        Set<UUID> confirmedChargerIds = new HashSet<>(bookingRepository.findAllConfirmedChargerIds());
        Set<UUID> confirmedSpaceIds = new HashSet<>(bookingRepository.findAllConfirmedSpaceIds());

        List<ChargerListResponse> chargers = chargerRepository
            .findByOwnerIdOrderByCreatedAtDesc(user.getId())
            .stream()
            .map(c -> new ChargerListResponse(
                c.getId(),
                c.getOwner().getId(),
                c.getTitle(),
                c.getDescription(),
                c.getChargerType(),
                c.getConnectorType(),
                c.getPowerKw(),
                c.getPricePerUnit(),
                c.getPriceUnit(),
                c.getIsFree(),
                c.getCity(),
                c.getState(),
                c.getAddress(),
                c.getPincode(),
                c.getLatitude(),
                c.getLongitude(),
                null,
                c.getImages() != null && !c.getImages().isEmpty() ? c.getImages().get(0) : null,
                confirmedChargerIds.contains(c.getId())
            ))
            .toList();

        List<SpaceListResponse> spaces = spaceRepository
            .findByOwnerIdOrderByCreatedAtDesc(user.getId())
            .stream()
            .map(s -> new SpaceListResponse(
                s.getId(),
                s.getOwner().getId(),
                s.getTitle(),
                s.getDescription(),
                s.getSpaceType(),
                s.getListingType(),
                s.getAreaSqft(),
                s.getPrice(),
                s.getPriceUnit(),
                s.getCity(),
                s.getState(),
                s.getAddress(),
                s.getPincode(),
                s.getLatitude(),
                s.getLongitude(),
                s.getHasPowerConnection(),
                null,
                s.getImages() != null && !s.getImages().isEmpty() ? s.getImages().get(0) : null,
                confirmedSpaceIds.contains(s.getId())
            ))
            .toList();

        return new UserListingsResponse(chargers, spaces, chargers.size(), spaces.size());
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(
            user.getId(),
            user.getKeycloakId(),
            user.getName(),
            user.getEmail(),
            user.getPhone(),
            user.getRole(),
            user.getCreatedAt()
        );
    }
}
