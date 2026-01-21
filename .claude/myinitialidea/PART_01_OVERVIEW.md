# WayRest Build Guide - Part 1: Overview & Architecture

> **Navigation**: Part 1 of 10 | Next: PART_02_INFRASTRUCTURE.md

---

## Project Overview

### What is WayRest?
An EV charging marketplace for India that enables:
- **Charger Discovery**: Find EV chargers nearby (brand-agnostic aggregation)
- **Space Marketplace**: List/find land for EV charging station setup
- **P2P Charger Sharing**: Home charger owners can list their chargers
- **Booking & Payments**: Book chargers/spaces and pay securely

### User Roles
| Role | Description |
|------|-------------|
| EV_DRIVER | Find and book chargers |
| CHARGER_OWNER | List personal charger for P2P sharing |
| CPO | List commercial charging stations |
| SPACE_OWNER | Rent land for EV setup or partner for revenue share |
| INVESTOR | Looking for spaces to deploy stations |
| FLEET_OPERATOR | Bulk charging needs |
| RWA_ADMIN | Setup for residents |

### MVP Features
| Module | Features |
|--------|----------|
| Authentication | Keycloak SSO, User registration, OAuth2 |
| Find Chargers | Location-based discovery with filters |
| Find Spaces | Location-based space discovery |
| Listings | Create/manage charger and space listings |
| Booking | Book chargers/spaces |
| Payments | Stripe integration |
| Notifications | Email confirmations via Mailtrap |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Language | Java 21 (LTS) |
| Framework | Spring Boot 3.3.x |
| Build Tool | Maven |
| Database | PostgreSQL 16 |
| Auth Server | Keycloak 24.x |
| Migration | Flyway |
| Container | Docker & Docker Compose |
| Payments | Stripe API |
| Email | JavaMailSender + Mailtrap |
| API Docs | SpringDoc OpenAPI |
| Testing | JUnit 5, Testcontainers, WireMock, AssertJ |
| Code Gen | Lombok |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React + Vite)                              │
│              Find Chargers | Find Spaces | My Listings | Bookings           │
└─────────────────────────────────────────────────────────────────────────────┘
        │                                                    │
        │ OAuth2/OIDC                                        │ REST API
        ▼                                                    ▼
┌───────────────────┐                          ┌──────────────────────────────┐
│     KEYCLOAK      │◄─────JWT Validation──────│    SPRING BOOT APPLICATION   │
│  (Auth Server)    │                          │                              │
│  - wayrest realm  │                          │  ┌────────────────────────┐  │
│  - react-client   │                          │  │   REST Controllers     │  │
│  - User Registry  │                          │  │   /api/v1/*            │  │
└───────────────────┘                          │  └────────────────────────┘  │
        │                                      │              │               │
        ▼                                      │  ┌────────────────────────┐  │
┌───────────────────┐                          │  │   Service Layer        │  │
│  MySQL (Keycloak) │                          │  │   @Transactional       │  │
└───────────────────┘                          │  └────────────────────────┘  │
                                               │              │               │
                                               │  ┌────────────────────────┐  │
                                               │  │   Repository Layer     │  │
                                               │  │   Spring Data JPA      │  │
                                               │  └────────────────────────┘  │
                                               └──────────────────────────────┘
                                                             │
                    ┌────────────────────────────────────────┼────────────────┐
                    │                                        │                │
                    ▼                                        ▼                ▼
           ┌───────────────┐                        ┌──────────────┐  ┌──────────────┐
           │  PostgreSQL   │                        │    Stripe    │  │   Mailtrap   │
           │  (App Data)   │                        │  (Payments)  │  │   (Email)    │
           └───────────────┘                        └──────────────┘  └──────────────┘
```

---

## Package Structure

```
wayrest-backend/
├── pom.xml
├── docker-compose.yml
├── Dockerfile
├── src/main/java/com/wayrest/
│   ├── WayRestApplication.java
│   ├── user/           # User management
│   ├── charger/        # Charger listings
│   ├── space/          # Space listings
│   ├── booking/        # Booking management
│   ├── payment/        # Stripe integration
│   ├── notification/   # Email service
│   └── common/         # Shared configs, exceptions, DTOs
├── src/main/resources/
│   ├── application.yml
│   └── db/migration/   # Flyway scripts
├── src/test/java/      # Tests
└── docker/keycloak/realms/  # Keycloak realm config
```

---

## Domain Model

```
USER (1) ──────────────┬──────────────── (N) CHARGER
  │                    │                      │
  │                    └──────────────── (N) SPACE
  │                                           │
  └─────────────────── (N) BOOKING ───────────┘
                            │
                            └─── (1) PAYMENT
```

**Entities:**
- `User` - Synced with Keycloak, has role
- `Charger` - EV charging points with location
- `Space` - Land/parking for EV station setup
- `Booking` - Links user to charger/space with time slot
- `Payment` - Stripe payment for booking

---

## Build Phases Overview

| Phase | Description | Dependencies |
|-------|-------------|--------------|
| 0 | Infrastructure Setup | Docker, PostgreSQL, Keycloak |
| 1 | Project Scaffolding | Maven, Spring Boot |
| 2 | Keycloak Configuration | Phase 0 |
| 3 | Security Configuration | Phase 1, 2 |
| 4 | User Module | Phase 3 |
| 5 | Charger Module | Phase 4 |
| 6 | Space Module | Phase 4 |
| 7 | Discovery APIs | Phase 5, 6 |
| 8 | Booking Module | Phase 5, 6 |
| 9 | Payment Integration | Phase 8 |
| 10 | Email Notifications | Phase 8 |
| 11 | Testing & Docs | All phases |

**IMPORTANT**: Complete each phase fully before moving to the next.

---

## Next Steps
Proceed to **PART_02_INFRASTRUCTURE.md** for Phase 0-1: Docker and Project Setup.
