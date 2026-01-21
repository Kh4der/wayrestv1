# WayRest App - Development Progress

## Current Status (Last Updated: 2026-01-15)

### Infrastructure
- **Frontend**: Running on http://localhost:5173 (Vite + React 18)
- **Backend**: Port 8080 (Spring Boot with Java 21)
- **Docker Services**:
  - PostgreSQL: Port 5432 (wayrest-db)
  - Keycloak: Port 8181 (wayrest-keycloak)
  - MySQL for Keycloak: Running

### Environment
- **Java**: Java 21 (Microsoft OpenJDK 21.0.9)
- **Maven**: Using mvnw wrapper
- **Node**: For frontend

---

## Keycloak User Sync (SOLVED)

### Test Users in Keycloak (http://localhost:8181)
| Username | Email | Password | Fixed UUID | Role |
|----------|-------|----------|------------|------|
| user3 | user3@wayrest.com | user3 | 11111111-1111-1111-1111-111111111113 | SPACE_OWNER |
| user4 | user4@wayrest.com | user4 | 11111111-1111-1111-1111-111111111114 | EV_DRIVER |

### Solution Implemented (2026-01-15)

**1. Fixed User IDs in Realm Import:**
- `wayrest-realm.json` now has fixed UUIDs for user3 and user4
- Even after `docker-compose down -v`, users get the same IDs

**2. Auto-Sync on Login (Self-Healing):**
- `UserService.createOrUpdateUser()` syncs keycloak_id if email matches
- If user exists by email but keycloak_id differs → auto-update keycloak_id
- Logs: `"User keycloakId synced: old-uuid -> new-uuid for email: x@y.com"`

### No More Manual Fixes Needed!
The system now self-heals automatically when users log in.

---

## Features Implemented

### Phase 1: Core CRUD (COMPLETED)
- [x] User registration/profile (auto-create on first login)
- [x] Charger CRUD (Create, Read, Update, Delete)
- [x] Space CRUD (Create, Read, Update, Delete)
- [x] Booking CRUD (Create, Read, Update, Delete)
- [x] Location-based search (PostGIS)
- [x] My Listings page

### Phase 2: Ownership Validation (COMPLETED)
- [x] Backend: Prevent owner from booking their own listing
- [x] Backend: Added `ownerId` to ChargerListResponse and SpaceListResponse DTOs
- [x] Frontend: "Your Listing" badge for owner's listings
- [x] Frontend: Hide Book button for owner's own listings
- [x] Frontend: Works in both cards and detail modals

### Phase 3: Booking Availability (COMPLETED)
- [x] Backend: Added `hasConfirmedBooking` to listing DTOs
- [x] Backend: BookingRepository methods to check confirmed bookings
- [x] Backend: ChargerService/SpaceService return hasConfirmedBooking
- [x] Frontend: "Already Booked" badge (orange) - current user has pending/confirmed booking
- [x] Frontend: "Booked" badge (red) - listing has confirmed booking by anyone
- [x] Frontend: Hide Book button when listing is booked
- [x] Frontend: Status shows "Busy" when has confirmed booking

### Phase 4: Messaging System (COMPLETED)
**eBay Kleinanzeigen Style - REST + Polling + PostgreSQL**

#### Backend Components
- [x] `Conversation` entity - id, participant1Id, participant2Id, listingId, listingType, lastMessageAt
- [x] `Message` entity - id, conversationId, senderId, content, createdAt, isRead
- [x] `ConversationRepository` - find by user, find by participants + listing
- [x] `MessageRepository` - find by conversation, unread count
- [x] `MessageService` - send, get conversations, get messages, mark read
- [x] `MessageController` - REST endpoints
- [x] `V6__create_messaging_tables.sql` - Flyway migration

#### Frontend Components
- [x] Inbox/Messages page - list conversations with preview
- [x] Chat component (ChatModal) - message thread with input
- [x] Polling hook - fetch new messages every 5 seconds in chat, 30s for unread count
- [x] "Enquire" button - separate from "Book", opens chat modal

#### API Endpoints (Implemented)
- `GET /api/v1/messages/conversations` - list user's conversations
- `GET /api/v1/messages/conversations/{id}` - get messages in conversation
- `POST /api/v1/messages` - send message (creates conversation if needed)
- `PUT /api/v1/messages/conversations/{id}/read` - mark all messages as read
- `GET /api/v1/messages/unread-count` - badge count
- `GET /api/v1/messages/check` - check if conversation exists for listing

### Phase 4.5: Polish & Robustness (COMPLETED - 2026-01-15)
- [x] Notification badges on profile button (red dot like FB/Twitter)
- [x] Notification badge for unread messages (green)
- [x] Notification badge for pending received bookings (orange)
- [x] Keycloak user sync - fixed UUIDs in realm import
- [x] Keycloak user sync - auto-sync keycloak_id on login
- [x] Double-booking prevention (can't book already booked listing)
- [x] Improved error handling (show validation errors in frontend)

### Phase 5: Future Features
- [ ] Favourites feature
- [ ] Map integration (Google Maps/Mapbox)
- [ ] Image upload (Cloudinary/S3)
- [ ] Email notifications
- [ ] Payment integration (Stripe)
- [ ] Reviews/Ratings system
- [ ] Push notifications (PWA)

---

## Booking Flow

### Current Flow:
1. **User4** browses chargers/spaces
2. **User4** clicks "Book" on User3's listing
3. **Booking created** with status = PENDING
4. **User3** sees booking in "Received Bookings"
5. **User3** confirms booking -> status = CONFIRMED
6. **Listing** now shows "Booked" badge to all other users
7. **Other users** cannot book this listing

### Badge Logic:
| Badge | Color | Condition |
|-------|-------|-----------|
| Your Listing | Blue | Current user owns the listing |
| Already Booked | Orange | Current user has PENDING/CONFIRMED booking |
| Booked | Red | Someone else has CONFIRMED booking |
| Available | Green | No confirmed booking |
| Busy | Red | Has confirmed booking OR status inactive |

---

## API Endpoints

### Public (No Auth Required)
- `GET /api/discovery/chargers` - Search chargers
- `GET /api/discovery/spaces` - Search spaces

### Protected (Requires Auth)
- `GET /api/users/me` - Get current user profile
- `POST /api/users` - Create/update user profile
- `GET /api/chargers/my` - Get my chargers
- `POST /api/chargers` - Create charger
- `PUT /api/chargers/{id}` - Update charger
- `DELETE /api/chargers/{id}` - Delete charger
- `GET /api/spaces/my` - Get my spaces
- `POST /api/spaces` - Create space
- `PUT /api/spaces/{id}` - Update space
- `DELETE /api/spaces/{id}` - Delete space
- `GET /api/bookings/my` - Get my bookings
- `POST /api/bookings` - Create booking
- `PUT /api/bookings/{id}/status` - Update booking status
- `GET /api/bookings/received` - Get bookings on my listings

---

## Commands Reference

### Start Backend
```bash
cd backend
mvn spring-boot:run
```

### Start Frontend
```bash
cd frontend
npm run dev
```

### Docker Services
```bash
cd backend
docker-compose up -d
```

### Test API with curl
```bash
# Get token for user3
TOKEN=$(curl -s -X POST "http://localhost:8181/realms/wayrest/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=wayrest-app" \
  -d "username=user3" \
  -d "password=user3" \
  -d "grant_type=password" | jq -r '.access_token')

# Test API
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/users/me
```

### PostgreSQL Access
```bash
docker exec -it wayrest-db psql -U wayrest -d wayrest
```

---

## Files Modified (Recent Session)

### Backend
- `BookingRepository.java` - Added hasConfirmedBooking queries
- `ChargerListResponse.java` - Added hasConfirmedBooking field
- `SpaceListResponse.java` - Added hasConfirmedBooking field
- `ChargerService.java` - Returns hasConfirmedBooking
- `SpaceService.java` - Returns hasConfirmedBooking
- `UserService.java` - Returns hasConfirmedBooking in getMyListings
- `BookingService.java` - Prevents owner from booking own listing

### Frontend
- `App.jsx` - Multiple changes:
  - Added bookedChargerIds/bookedSpaceIds state
  - ChargerCard: ownership + booking checks
  - SpaceCard: ownership + booking checks
  - ChargerDetailsModal: ownership + booking checks
  - SpaceDetailsModal: ownership + booking checks
  - handleBookingSuccess: updates booked IDs

---

## Known Issues / Notes

1. **Backend must be restarted** after code changes (use `mvn spring-boot:run`)
2. **Keycloak IDs**: Now auto-synced! No manual intervention needed
3. **Testing**: Use user3 for listings, user4 for bookings
4. **Messaging**: eBay Kleinanzeigen style - COMPLETED

---

## Failure Scenarios Handled

| Scenario | Status | Solution |
|----------|--------|----------|
| Keycloak ID mismatch | ✅ Fixed | Auto-sync on login |
| Owner booking own listing | ✅ Fixed | Backend validation |
| Double booking same listing | ✅ Fixed | Backend check for active bookings |
| User booking twice | ✅ Fixed | Backend check per user |
| Validation errors not shown | ✅ Fixed | Frontend parses error response |
| Message to non-existent user | ✅ Fixed | Backend validates recipient |
| Message to self | ✅ Fixed | Backend prevents |
| User not found on login (race) | ✅ Fixed | Frontend waits for user profile before fetching data (2026-01-16) |

## Potential Issues (Not Yet Handled)

| Scenario | Risk | Recommendation |
|----------|------|----------------|
| Token expiry mid-session | Medium | Keycloak handles refresh |
| Network timeout | Medium | Add retry logic in frontend |
| Concurrent booking race | Low | DB transaction handles |
| Deleted listing with messages | Low | Acceptable - conversation persists |
