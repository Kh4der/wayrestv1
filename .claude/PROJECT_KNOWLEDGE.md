# WayRest Project Knowledge Base

Last Updated: 2026-01-13

## Project Overview

WayRest is an EV charging and space rental marketplace platform that allows:
- **EV Drivers** to find and book charging stations
- **Charger Owners** to list their home/commercial chargers for others to use
- **Space Owners** to rent out land or partner for EV charging station setup
- **Investors** to find spaces for EV infrastructure investment

## Project Structure

```
wayrest-app/
├── wayrest-backend/          # Spring Boot Backend (Java 21)
│   ├── src/main/java/com/wayrest/
│   │   ├── booking/          # Booking management
│   │   ├── charger/          # Charger CRUD & discovery
│   │   ├── space/            # Space CRUD & discovery
│   │   ├── user/             # User management
│   │   ├── payment/          # Payment entities
│   │   └── config/           # Security, CORS config
│   ├── docker/               # Docker compose & Keycloak config
│   └── src/main/resources/   # Application configs
│
├── src/                      # React Frontend (Vite)
│   ├── App.jsx               # Main application component
│   ├── api/client.js         # API client with all endpoints
│   ├── keycloak.js           # Keycloak configuration
│   └── main.jsx              # React entry point
│
├── public/                   # Static assets
├── package.json              # Frontend dependencies
└── vite.config.js            # Vite configuration
```

## Technology Stack

### Backend
- **Framework**: Spring Boot 3.3.5
- **Language**: Java 21
- **Database**: PostgreSQL 16 (port 5433)
- **Auth**: Keycloak 24 (port 8181)
- **ORM**: Hibernate 6.5.3 / Spring Data JPA
- **Migration**: Flyway

### Frontend
- **Framework**: React 18 with Vite
- **Styling**: TailwindCSS
- **Auth**: @react-keycloak/web
- **Build**: Vite 5.x

## Current Status

### Working Features
- [x] User authentication via Keycloak (login/register)
- [x] Charger discovery (search by location)
- [x] Space discovery (search by location)
- [x] Create charger listings
- [x] Create space listings
- [x] View My Listings (chargers & spaces)
- [x] Book chargers and spaces
- [x] View My Bookings (as customer)
- [x] View Received Bookings (as owner)
- [x] Confirm/Reject bookings (owner)
- [x] Cancel pending/confirmed bookings (customer)
- [x] Cancel confirmed bookings (owner)
- [x] Edit chargers and spaces
- [x] Delete chargers and spaces
- [x] **Owner can't book own listing** - Backend validation + Frontend UI
- [x] **"Your Listing" badge** - Shows on owner's listings
- [x] **"Already Booked" badge** - Shows if current user has pending/confirmed booking
- [x] **"Booked" badge** - Shows if anyone has confirmed booking (listing unavailable)
- [x] **Booking availability check** - Listings with CONFIRMED booking are unavailable

### Known Issues / TODO
- [x] **Edit API returns 400**: FIXED
- [x] **Listings not showing for bookers**: FIXED
- [x] **Owner booking own listing**: FIXED - Backend validation added
- [x] **Booking availability**: FIXED - hasConfirmedBooking field added
- [ ] Messaging system (Enquire feature) - REST + Polling + PostgreSQL
- [ ] Separate "Enquire" and "Book" buttons
- [ ] Favourites feature (placeholder)
- [ ] Settings page (placeholder)
- [ ] Map integration (placeholder with mock)
- [ ] Payment integration
- [ ] Email notifications

## Key Files Modified Recently

### Backend (Session 2026-01-13)
- `BookingRepository.java` - Added:
  - `hasConfirmedBookingForCharger(UUID)` - Check if charger has CONFIRMED booking
  - `hasConfirmedBookingForSpace(UUID)` - Check if space has CONFIRMED booking
  - `findAllConfirmedChargerIds()` - Get all charger IDs with CONFIRMED bookings
  - `findAllConfirmedSpaceIds()` - Get all space IDs with CONFIRMED bookings
- `ChargerListResponse.java` - Added `ownerId` and `hasConfirmedBooking` fields
- `SpaceListResponse.java` - Added `ownerId` and `hasConfirmedBooking` fields
- `ChargerService.java` - Returns `ownerId` and `hasConfirmedBooking` in all responses
- `SpaceService.java` - Returns `ownerId` and `hasConfirmedBooking` in all responses
- `UserService.java` - Updated `getMyListings()` to include new fields
- `BookingService.java` - Added validation to prevent owner from booking own listing

### Frontend (Session 2026-01-13)
- `src/App.jsx` - Major updates:
  - Added `bookedChargerIds` and `bookedSpaceIds` state (Sets)
  - Added useEffect to fetch user's bookings on login and extract booked IDs
  - Updated `handleBookingSuccess` to add booked ID to state
  - `ChargerCard`: Added ownership + booking checks, badges, button conditions
  - `SpaceCard`: Added ownership + booking checks, badges, button conditions
  - `ChargerDetailsModal`: Added ownership + booking checks, badges, button conditions
  - `SpaceDetailsModal`: Added ownership + booking checks, badges, button conditions
  - All components check: `isMyListing`, `isAlreadyBooked`, `hasConfirmedBooking`

## User Roles (Keycloak)
- EV_DRIVER (default)
- CHARGER_OWNER
- SPACE_OWNER
- CPO (Charge Point Operator)
- INVESTOR
- FLEET_OPERATOR
- RWA_ADMIN

## API Endpoints

### Discovery (Public)
- `GET /api/v1/discovery/chargers?lat=&lng=&radius=&page=&size=`
- `GET /api/v1/discovery/spaces?lat=&lng=&radius=&page=&size=`

### Chargers (Authenticated)
- `GET /api/v1/chargers/my` - My chargers
- `POST /api/v1/chargers` - Create charger
- `PUT /api/v1/chargers/{id}` - Update charger
- `DELETE /api/v1/chargers/{id}` - Delete charger

### Spaces (Authenticated)
- `GET /api/v1/spaces/my` - My spaces
- `POST /api/v1/spaces` - Create space
- `PUT /api/v1/spaces/{id}` - Update space
- `DELETE /api/v1/spaces/{id}` - Delete space

### Bookings (Authenticated)
- `GET /api/v1/bookings/my` - My bookings
- `GET /api/v1/bookings/received` - Bookings on my listings
- `POST /api/v1/bookings` - Create booking
- `POST /api/v1/bookings/{id}/confirm` - Confirm booking (owner)
- `POST /api/v1/bookings/{id}/reject` - Reject booking (owner)
- `POST /api/v1/bookings/{id}/cancel` - Cancel booking (customer)
- `POST /api/v1/bookings/{id}/owner-cancel` - Cancel confirmed booking (owner)

### Users (Authenticated)
- `GET /api/v1/users/me` - Get current user
- `POST /api/v1/users` - Create/update user profile

## Database Schema

### Main Tables
- `users` - User profiles
- `chargers` - Charging station listings
- `spaces` - Space/land listings
- `bookings` - Booking records
- `payments` - Payment records

### Booking Status Flow
```
PENDING --> CONFIRMED --> COMPLETED
    |           |
    v           v
CANCELLED   CANCELLED
```

## Docker Services

```yaml
services:
  postgres:       # Port 5433
  keycloak-mysql: # MySQL for Keycloak
  keycloak:       # Port 8181
```

## Session Notes

### 2026-01-13 Session (Latest)
**Booking Availability & Ownership Validation:**
- Implemented owner can't book own listing (backend + frontend)
- Added `ownerId` to ChargerListResponse and SpaceListResponse
- Added `hasConfirmedBooking` to track listing availability
- Added BookingRepository queries for confirmed booking checks
- Frontend shows appropriate badges:
  - "Your Listing" (blue) - owner's own listing
  - "Already Booked" (orange) - user has pending/confirmed booking
  - "Booked" (red) - someone else confirmed, listing unavailable
- Hide Book button appropriately in all cases
- Works in cards AND detail modals

**Test Users:**
- user3 = SPACE_OWNER (creates listings)
- user4 = EV_DRIVER (books listings)

### 2026-01-12 Session
- Fixed PostgreSQL port conflict (changed to 5433)
- Fixed backend server port (changed to 8081)
- Fixed Keycloak double initialization
- Fixed BookingRepository LEFT JOIN queries
- Fixed API parameter mismatches
- Fixed booking name and price display
- Added owner cancel functionality for confirmed bookings
- Added Edit/Delete UI for My Listings
- Created EditChargerForm and EditSpaceForm components

### Next Session TODO
1. Test full booking flow with user3 and user4
2. Implement messaging feature (REST + Polling + PostgreSQL)
3. Separate "Enquire" and "Book" buttons
4. Payment integration (Stripe)

## Project Structure Note

The project uses a **monorepo pattern**:
- **wayrest-app/** (root) = React Frontend (Vite project)
- **wayrest-app/wayrest-backend/** = Spring Boot Backend

This is intentional. The frontend is at the root because:
- `package.json`, `vite.config.js`, `node_modules/` are at root
- `src/` contains React components
- Moving to a subfolder would break paths and require config changes

**Don't reorganize** - this structure works and is a valid monorepo approach.