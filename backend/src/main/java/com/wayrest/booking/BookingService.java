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
import com.wayrest.user.UserRepository;
import com.wayrest.user.exception.UserNotFoundException;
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
    private final UserRepository userRepository;
    private final ChargerRepository chargerRepository;
    private final SpaceRepository spaceRepository;
    private final SecurityUtils securityUtils;

    @Transactional
    public BookingResponse createBooking(BookingRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User user = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        // Validate booking type matches provided IDs
        if (request.bookingType() == BookingType.CHARGER && request.chargerId() == null) {
            throw new IllegalArgumentException("Charger ID required for CHARGER booking");
        }
        if (request.bookingType() == BookingType.SPACE && request.spaceId() == null) {
            throw new IllegalArgumentException("Space ID required for SPACE booking");
        }

        // Validate end time is after start time
        if (!request.endTime().isAfter(request.startTime())) {
            throw new IllegalArgumentException("End time must be after start time");
        }

        BigDecimal totalAmount;
        Charger charger = null;
        Space space = null;

        if (request.bookingType() == BookingType.CHARGER) {
            charger = chargerRepository.findById(request.chargerId())
                .orElseThrow(() -> new ChargerNotFoundException("Charger not found"));

            // Prevent owner from booking their own charger
            if (charger.getOwner().getId().equals(user.getId())) {
                throw new IllegalArgumentException("You cannot book your own charger");
            }

            // Prevent double booking - check if charger already has PENDING or CONFIRMED booking
            boolean hasActiveBooking = bookingRepository.hasActiveBookingForCharger(request.chargerId());
            if (hasActiveBooking) {
                throw new IllegalArgumentException("This charger already has an active booking");
            }

            // Prevent same user from booking twice
            boolean userAlreadyBooked = bookingRepository.hasActiveBookingByUserForCharger(user.getId(), request.chargerId());
            if (userAlreadyBooked) {
                throw new IllegalArgumentException("You already have an active booking for this charger");
            }

            totalAmount = calculateChargerAmount(charger, request.startTime(), request.endTime());
        } else {
            space = spaceRepository.findById(request.spaceId())
                .orElseThrow(() -> new SpaceNotFoundException("Space not found"));

            // Prevent owner from booking their own space
            if (space.getOwner().getId().equals(user.getId())) {
                throw new IllegalArgumentException("You cannot book your own space");
            }

            // Prevent double booking - check if space already has PENDING or CONFIRMED booking
            boolean hasActiveBooking = bookingRepository.hasActiveBookingForSpace(request.spaceId());
            if (hasActiveBooking) {
                throw new IllegalArgumentException("This space already has an active booking");
            }

            // Prevent same user from booking twice
            boolean userAlreadyBooked = bookingRepository.hasActiveBookingByUserForSpace(user.getId(), request.spaceId());
            if (userAlreadyBooked) {
                throw new IllegalArgumentException("You already have an active booking for this space");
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

    @Transactional
    public void confirmBooking(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found"));

        booking.setStatus(BookingStatus.CONFIRMED);
        bookingRepository.save(booking);

        log.info("Booking confirmed: {}", bookingId);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User user = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        return bookingRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(UUID id) {
        Booking booking = bookingRepository.findById(id)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found: " + id));

        // Verify ownership
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        if (!booking.getUser().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only view your own bookings");
        }

        return toResponse(booking);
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
    public List<BookingResponse> getReceivedBookings() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User user = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        return bookingRepository.findBookingsForOwner(user.getId())
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public BookingResponse confirmBookingByOwner(UUID bookingId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User owner = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found"));

        // Verify the current user is the owner of the charger/space
        boolean isOwner = false;
        if (booking.getCharger() != null && booking.getCharger().getOwner().getId().equals(owner.getId())) {
            isOwner = true;
        }
        if (booking.getSpace() != null && booking.getSpace().getOwner().getId().equals(owner.getId())) {
            isOwner = true;
        }

        if (!isOwner) {
            throw new IllegalStateException("Only the owner can confirm this booking");
        }

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new IllegalStateException("Can only confirm pending bookings");
        }

        booking.setStatus(BookingStatus.CONFIRMED);
        Booking saved = bookingRepository.save(booking);
        log.info("Booking confirmed by owner: {}", bookingId);

        return toResponse(saved);
    }

    @Transactional
    public void rejectBookingByOwner(UUID bookingId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User owner = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found"));

        // Verify the current user is the owner of the charger/space
        boolean isOwner = false;
        if (booking.getCharger() != null && booking.getCharger().getOwner().getId().equals(owner.getId())) {
            isOwner = true;
        }
        if (booking.getSpace() != null && booking.getSpace().getOwner().getId().equals(owner.getId())) {
            isOwner = true;
        }

        if (!isOwner) {
            throw new IllegalStateException("Only the owner can reject this booking");
        }

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new IllegalStateException("Can only reject pending bookings");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);
        log.info("Booking rejected by owner: {}", bookingId);
    }

    @Transactional
    public void cancelBookingByOwner(UUID bookingId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User owner = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found"));

        // Verify the current user is the owner of the charger/space
        boolean isOwner = false;
        if (booking.getCharger() != null && booking.getCharger().getOwner().getId().equals(owner.getId())) {
            isOwner = true;
        }
        if (booking.getSpace() != null && booking.getSpace().getOwner().getId().equals(owner.getId())) {
            isOwner = true;
        }

        if (!isOwner) {
            throw new IllegalStateException("Only the owner can cancel this booking");
        }

        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new IllegalStateException("Can only cancel confirmed bookings");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);
        log.info("Booking cancelled by owner: {}", bookingId);
    }

    private BigDecimal calculateChargerAmount(Charger charger,
            java.time.LocalDateTime start, java.time.LocalDateTime end) {
        if (charger.getIsFree() != null && charger.getIsFree()) {
            return BigDecimal.ZERO;
        }
        long hours = Duration.between(start, end).toHours();
        if (hours < 1) hours = 1; // Minimum 1 hour
        BigDecimal pricePerUnit = charger.getPricePerUnit() != null ? charger.getPricePerUnit() : BigDecimal.ZERO;
        return pricePerUnit.multiply(BigDecimal.valueOf(hours));
    }

    private BigDecimal calculateSpaceAmount(Space space,
            java.time.LocalDateTime start, java.time.LocalDateTime end) {
        // For spaces, calculate based on days
        long days = Duration.between(start, end).toDays();
        if (days < 1) days = 1;
        BigDecimal price = space.getPrice() != null ? space.getPrice() : BigDecimal.ZERO;
        return price.multiply(BigDecimal.valueOf(days));
    }

    private BookingResponse toResponse(Booking booking) {
        return new BookingResponse(
            booking.getId(),
            booking.getUser().getId(),
            booking.getBookingType(),
            booking.getCharger() != null ? booking.getCharger().getId() : null,
            booking.getCharger() != null ? booking.getCharger().getTitle() : null,
            booking.getSpace() != null ? booking.getSpace().getId() : null,
            booking.getSpace() != null ? booking.getSpace().getTitle() : null,
            booking.getStartTime(),
            booking.getEndTime(),
            booking.getTotalAmount(),
            booking.getCurrency(),
            booking.getStatus(),
            booking.getNotes(),
            booking.getCreatedAt()
        );
    }
}
