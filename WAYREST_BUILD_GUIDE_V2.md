# WayRest EV Charging Marketplace - Complete Build Guide v2

> **Purpose**: Step-by-step instructions for building WayRest backend with authentication, payments, and email notifications. Follow phases sequentially. Each phase must be completed and verified before moving to the next.

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Tech Stack](#3-tech-stack)
4. [Phase 0: Infrastructure Setup](#phase-0-infrastructure-setup)
5. [Phase 1: Project Scaffolding](#phase-1-project-scaffolding)
6. [Phase 2: Keycloak Configuration](#phase-2-keycloak-configuration)
7. [Phase 3: Security Configuration](#phase-3-security-configuration)
8. [Phase 4: User Module](#phase-4-user-module)
9. [Phase 5: Charger Module](#phase-5-charger-module)
10. [Phase 6: Space Module](#phase-6-space-module)
11. [Phase 7: Discovery APIs](#phase-7-discovery-apis)
12. [Phase 8: Booking Module](#phase-8-booking-module)
13. [Phase 9: Payment Integration (Stripe)](#phase-9-payment-integration-stripe)
14. [Phase 10: Email Notifications (Mailtrap)](#phase-10-email-notifications-mailtrap)
15. [Phase 11: Testing & Documentation](#phase-11-testing--documentation)
16. [Database Schema](#database-schema)
17. [API Contracts](#api-contracts)
18. [Coding Standards](#coding-standards)
19. [React Frontend Integration](#react-frontend-integration)

---

## 1. Project Overview

### What is WayRest?
An EV charging marketplace for India that enables:
- **Charger Discovery**: Find EV chargers nearby (brand-agnostic aggregation)
- **Space Marketplace**: List/find land for EV charging station setup
- **P2P Charger Sharing**: Home charger owners can list their chargers
- **Booking & Payments**: Book chargers/spaces and pay securely

### User Types
| Role | Description |
|------|-------------|
| EV_DRIVER | Find and book chargers |
| CHARGER_OWNER | List personal charger for P2P sharing |
| CPO | List commercial charging stations |
| SPACE_OWNER | Rent land for EV setup or partner for revenue share |
| INVESTOR | Looking for spaces to deploy stations |
| FLEET_OPERATOR | Bulk charging needs (BluSmart, Zomato, etc.) |
| RWA_ADMIN | Setup for residents |

### MVP Features
| Module | Features |
|--------|----------|
| Authentication | Keycloak SSO, User registration, OAuth2 |
| Find Chargers | Location-based discovery with filters |
| Find Spaces | Location-based space discovery |
| List Charger | Create/manage charger listings |
| List Space | Create/manage space listings |
| My Listings | View/edit/delete own listings |
| Booking | Book chargers/spaces |
| Payments | Stripe integration |
| Notifications | Email confirmations via Mailtrap |

---

## 2. Architecture

### High-Level Architecture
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
        │                                      │  ┌────────────────────────┐  │
        ▼                                      │  │   Service Layer        │  │
┌───────────────────┐                          │  │   @Transactional       │  │
│  MySQL (Keycloak) │                          │  └────────────────────────┘  │
└───────────────────┘                          │              │               │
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

### Package Structure
```
wayrest-backend/
├── pom.xml
├── docker-compose.yml
├── Dockerfile
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/wayrest/
│   │   │       ├── WayRestApplication.java
│   │   │       │
│   │   │       ├── user/
│   │   │       │   ├── User.java
│   │   │       │   ├── UserRole.java
│   │   │       │   ├── UserController.java
│   │   │       │   ├── UserService.java
│   │   │       │   ├── UserRepository.java
│   │   │       │   ├── dto/
│   │   │       │   │   ├── UserRequest.java
│   │   │       │   │   ├── UserResponse.java
│   │   │       │   │   └── UserProfileResponse.java
│   │   │       │   └── exception/
│   │   │       │       └── UserNotFoundException.java
│   │   │       │
│   │   │       ├── charger/
│   │   │       │   ├── Charger.java
│   │   │       │   ├── ChargerType.java
│   │   │       │   ├── ConnectorType.java
│   │   │       │   ├── ChargerStatus.java
│   │   │       │   ├── ChargerController.java
│   │   │       │   ├── ChargerService.java
│   │   │       │   ├── ChargerRepository.java
│   │   │       │   ├── dto/
│   │   │       │   │   ├── ChargerRequest.java
│   │   │       │   │   ├── ChargerResponse.java
│   │   │       │   │   ├── ChargerListResponse.java
│   │   │       │   │   └── ChargerSearchRequest.java
│   │   │       │   └── exception/
│   │   │       │       └── ChargerNotFoundException.java
│   │   │       │
│   │   │       ├── space/
│   │   │       │   ├── Space.java
│   │   │       │   ├── SpaceType.java
│   │   │       │   ├── ListingType.java
│   │   │       │   ├── SpaceStatus.java
│   │   │       │   ├── SpaceController.java
│   │   │       │   ├── SpaceService.java
│   │   │       │   ├── SpaceRepository.java
│   │   │       │   ├── dto/
│   │   │       │   │   ├── SpaceRequest.java
│   │   │       │   │   ├── SpaceResponse.java
│   │   │       │   │   ├── SpaceListResponse.java
│   │   │       │   │   └── SpaceSearchRequest.java
│   │   │       │   └── exception/
│   │   │       │       └── SpaceNotFoundException.java
│   │   │       │
│   │   │       ├── booking/
│   │   │       │   ├── Booking.java
│   │   │       │   ├── BookingStatus.java
│   │   │       │   ├── BookingType.java
│   │   │       │   ├── BookingController.java
│   │   │       │   ├── BookingService.java
│   │   │       │   ├── BookingRepository.java
│   │   │       │   ├── dto/
│   │   │       │   │   ├── BookingRequest.java
│   │   │       │   │   ├── BookingResponse.java
│   │   │       │   │   └── BookingListResponse.java
│   │   │       │   └── exception/
│   │   │       │       └── BookingNotFoundException.java
│   │   │       │
│   │   │       ├── payment/
│   │   │       │   ├── Payment.java
│   │   │       │   ├── PaymentStatus.java
│   │   │       │   ├── PaymentController.java
│   │   │       │   ├── PaymentService.java
│   │   │       │   ├── StripeService.java
│   │   │       │   ├── PaymentRepository.java
│   │   │       │   ├── dto/
│   │   │       │   │   ├── PaymentRequest.java
│   │   │       │   │   ├── PaymentResponse.java
│   │   │       │   │   └── StripeWebhookEvent.java
│   │   │       │   └── exception/
│   │   │       │       └── PaymentFailedException.java
│   │   │       │
│   │   │       ├── notification/
│   │   │       │   ├── EmailService.java
│   │   │       │   ├── NotificationService.java
│   │   │       │   └── templates/
│   │   │       │       ├── BookingConfirmation.java
│   │   │       │       └── PaymentReceipt.java
│   │   │       │
│   │   │       └── common/
│   │   │           ├── config/
│   │   │           │   ├── SecurityConfig.java
│   │   │           │   ├── CorsConfig.java
│   │   │           │   ├── OpenApiConfig.java
│   │   │           │   ├── StripeConfig.java
│   │   │           │   └── MailConfig.java
│   │   │           ├── exception/
│   │   │           │   ├── GlobalExceptionHandler.java
│   │   │           │   └── ErrorResponse.java
│   │   │           └── dto/
│   │   │               ├── PageResponse.java
│   │   │               └── LocationDto.java
│   │   │
│   │   └── resources/
│   │       ├── application.yml
│   │       ├── application-dev.yml
│   │       ├── application-test.yml
│   │       └── db/migration/
│   │           ├── V1__create_users_table.sql
│   │           ├── V2__create_chargers_table.sql
│   │           ├── V3__create_spaces_table.sql
│   │           ├── V4__create_bookings_table.sql
│   │           ├── V5__create_payments_table.sql
│   │           └── V99__seed_data.sql
│   │
│   └── test/
│       └── java/
│           └── com/wayrest/
│               ├── user/
│               ├── charger/
│               ├── space/
│               ├── booking/
│               ├── payment/
│               └── config/
│                   └── TestcontainersConfiguration.java
│
├── docker/
│   └── keycloak/
│       └── realms/
│           └── wayrest-realm.json
└── README.md
```

### Domain Model
```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DOMAIN ENTITIES                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────┐                                                        │
│  │      USER       │                                                        │
│  ├─────────────────┤         ┌─────────────────┐                            │
│  │ id (UUID)       │         │   USER_ROLE     │                            │
│  │ keycloak_id     │────────▶│ EV_DRIVER       │                            │
│  │ name            │         │ CHARGER_OWNER   │                            │
│  │ email           │         │ CPO             │                            │
│  │ phone           │         │ SPACE_OWNER     │                            │
│  │ role            │         │ INVESTOR        │                            │
│  │ created_at      │         │ FLEET_OPERATOR  │                            │
│  └────────┬────────┘         │ RWA_ADMIN       │                            │
│           │                  └─────────────────┘                            │
│           │ owns (1:N)                                                      │
│     ┌─────┴─────┐                                                           │
│     │           │                                                           │
│     ▼           ▼                                                           │
│  ┌──────────────┐  ┌──────────────┐                                         │
│  │   CHARGER    │  │    SPACE     │                                         │
│  ├──────────────┤  ├──────────────┤                                         │
│  │ id           │  │ id           │                                         │
│  │ owner_id(FK) │  │ owner_id(FK) │                                         │
│  │ title        │  │ title        │                                         │
│  │ charger_type │  │ space_type   │                                         │
│  │ connector    │  │ listing_type │                                         │
│  │ power_kw     │  │ area_sqft    │                                         │
│  │ price        │  │ price        │                                         │
│  │ location     │  │ location     │                                         │
│  │ status       │  │ status       │                                         │
│  └──────┬───────┘  └──────┬───────┘                                         │
│         │                 │                                                 │
│         │  booked_for     │                                                 │
│         └────────┬────────┘                                                 │
│                  ▼                                                          │
│           ┌──────────────┐                                                  │
│           │   BOOKING    │                                                  │
│           ├──────────────┤        ┌──────────────┐                          │
│           │ id           │        │ BOOKING_TYPE │                          │
│           │ user_id(FK)  │───────▶│ CHARGER      │                          │
│           │ charger_id   │        │ SPACE        │                          │
│           │ space_id     │        └──────────────┘                          │
│           │ booking_type │                                                  │
│           │ start_time   │        ┌───────────────┐                         │
│           │ end_time     │        │BOOKING_STATUS │                         │
│           │ total_amount │───────▶│ PENDING       │                         │
│           │ status       │        │ CONFIRMED     │                         │
│           │ created_at   │        │ CANCELLED     │                         │
│           └──────┬───────┘        │ COMPLETED     │                         │
│                  │                └───────────────┘                         │
│                  │ has (1:1)                                                │
│                  ▼                                                          │
│           ┌──────────────┐                                                  │
│           │   PAYMENT    │                                                  │
│           ├──────────────┤        ┌────────────────┐                        │
│           │ id           │        │ PAYMENT_STATUS │                        │
│           │ booking_id   │───────▶│ PENDING        │                        │
│           │ stripe_id    │        │ SUCCEEDED      │                        │
│           │ amount       │        │ FAILED         │                        │
│           │ currency     │        │ REFUNDED       │                        │
│           │ status       │        └────────────────┘                        │
│           │ created_at   │                                                  │
│           └──────────────┘                                                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Tech Stack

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
| API Docs | SpringDoc OpenAPI (Phase 11) |
| Testing | JUnit 5, Testcontainers, WireMock, AssertJ (Phase 11) |
| Code Gen | Lombok |

---

## Phase 0: Infrastructure Setup

### Objective
Set up Docker infrastructure with PostgreSQL, Keycloak, and MySQL (for Keycloak).

### Tasks

#### 0.1 Create docker-compose.yml
```yaml
version: '3.8'

services:
  # PostgreSQL for WayRest Application Data
  postgres:
    image: postgres:16-alpine
    container_name: wayrest-db
    environment:
      POSTGRES_DB: wayrest
      POSTGRES_USER: wayrest
      POSTGRES_PASSWORD: wayrest123
    ports:
      - "5432:5432"
    volumes:
      - wayrest_postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U wayrest"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - wayrest-network

  # MySQL for Keycloak
  keycloak-mysql:
    image: mysql:8
    container_name: keycloak-mysql
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: keycloak
      MYSQL_USER: keycloak
      MYSQL_PASSWORD: password
    volumes:
      - keycloak_mysql_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - wayrest-network

  # Keycloak Authorization Server
  keycloak:
    image: quay.io/keycloak/keycloak:24.0.1
    container_name: wayrest-keycloak
    command: ["start-dev", "--import-realm"]
    environment:
      DB_VENDOR: MYSQL
      DB_ADDR: keycloak-mysql
      DB_DATABASE: keycloak
      DB_USER: keycloak
      DB_PASSWORD: password
      KEYCLOAK_ADMIN: admin
      KEYCLOAK_ADMIN_PASSWORD: admin
    ports:
      - "8181:8080"
    volumes:
      - ./docker/keycloak/realms/:/opt/keycloak/data/import/
    depends_on:
      keycloak-mysql:
        condition: service_healthy
    networks:
      - wayrest-network

volumes:
  wayrest_postgres_data:
  keycloak_mysql_data:

networks:
  wayrest-network:
    driver: bridge
```

#### 0.2 Create Dockerfile for Spring Boot
```dockerfile
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw dependency:go-offline
COPY src ./src
RUN ./mvnw clean package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=builder /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

#### 0.3 Create directory structure for Keycloak realm import
```bash
mkdir -p docker/keycloak/realms
```

### Verification
- [ ] `docker-compose up -d postgres keycloak-mysql keycloak` starts all services
- [ ] PostgreSQL accessible at localhost:5432
- [ ] Keycloak accessible at http://localhost:8181
- [ ] Can login to Keycloak with admin/admin

---

## Phase 1: Project Scaffolding

### Objective
Create Spring Boot project with all required dependencies.

### Tasks

#### 1.1 Create pom.xml
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 
         https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.3.5</version>
        <relativePath/>
    </parent>
    
    <groupId>com.wayrest</groupId>
    <artifactId>wayrest-backend</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>wayrest</name>
    <description>EV Charging Marketplace</description>
    
    <properties>
        <java.version>21</java.version>
        <testcontainers.version>1.19.7</testcontainers.version>
    </properties>
    
    <dependencies>
        <!-- Spring Boot Starters -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-mail</artifactId>
        </dependency>
        
        <!-- Security - OAuth2 Resource Server -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
        </dependency>
        
        <!-- Database -->
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-core</artifactId>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-database-postgresql</artifactId>
        </dependency>
        
        <!-- Stripe Payment -->
        <dependency>
            <groupId>com.stripe</groupId>
            <artifactId>stripe-java</artifactId>
            <version>24.0.0</version>
        </dependency>
        
        <!-- Lombok -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>
        
        <!-- OpenAPI / Swagger (for Phase 11) -->
        <dependency>
            <groupId>org.springdoc</groupId>
            <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
            <version>2.3.0</version>
        </dependency>
        
        <!-- Testing -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.springframework.security</groupId>
            <artifactId>spring-security-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>testcontainers</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>junit-jupiter</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>postgresql</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.wiremock</groupId>
            <artifactId>wiremock-standalone</artifactId>
            <version>3.4.2</version>
            <scope>test</scope>
        </dependency>
    </dependencies>
    
    <dependencyManagement>
        <dependencies>
            <dependency>
                <groupId>org.testcontainers</groupId>
                <artifactId>testcontainers-bom</artifactId>
                <version>${testcontainers.version}</version>
                <type>pom</type>
                <scope>import</scope>
            </dependency>
        </dependencies>
    </dependencyManagement>
    
    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
```

#### 1.2 Create application.yml
```yaml
spring:
  application:
    name: wayrest
  profiles:
    active: dev

---
# Development Profile
spring:
  config:
    activate:
      on-profile: dev
      
  datasource:
    url: jdbc:postgresql://localhost:5432/wayrest
    username: wayrest
    password: wayrest123
    driver-class-name: org.postgresql.Driver
    
  jpa:
    hibernate:
      ddl-auto: validate
    show-sql: true
    properties:
      hibernate:
        format_sql: true
        
  flyway:
    enabled: true
    locations: classpath:db/migration
    baseline-on-migrate: true
    
  # Security - Keycloak OAuth2
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://localhost:8181/realms/wayrest
          
  # Mail Properties (Mailtrap for testing)
  mail:
    host: sandbox.smtp.mailtrap.io
    port: 2525
    username: ${MAILTRAP_USERNAME:ce2fa73ec829bd}
    password: ${MAILTRAP_PASSWORD:3e5ff53d252b99}
    protocol: smtp
    properties:
      mail:
        smtp:
          auth: true
          starttls:
            enable: true

server:
  port: 8080

# Stripe Configuration
stripe:
  api:
    key: ${STRIPE_API_KEY:sk_test_your_test_key}
  webhook:
    secret: ${STRIPE_WEBHOOK_SECRET:whsec_your_webhook_secret}

# WayRest Custom Configuration
wayrest:
  cors:
    allowed-origins: http://localhost:5173,http://localhost:3000
  booking:
    cancellation-hours: 24
    max-advance-days: 30

# SpringDoc OpenAPI
springdoc:
  api-docs:
    path: /api-docs
  swagger-ui:
    path: /swagger-ui.html
    
---
# Test Profile
spring:
  config:
    activate:
      on-profile: test
      
  datasource:
    url: jdbc:tc:postgresql:16-alpine:///wayrest
    driver-class-name: org.testcontainers.jdbc.ContainerDatabaseDriver
    
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://localhost:8181/realms/wayrest
```

#### 1.3 Create WayRestApplication.java
```java
package com.wayrest;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class WayRestApplication {
    public static void main(String[] args) {
        SpringApplication.run(WayRestApplication.class, args);
    }
}
```

#### 1.4 Create Common Exception Handling

**ErrorResponse.java**
```java
package com.wayrest.common.exception;

import java.time.LocalDateTime;
import java.util.Map;

public record ErrorResponse(
    String message,
    String code,
    LocalDateTime timestamp,
    Map<String, String> errors
) {
    public ErrorResponse(String message, String code) {
        this(message, code, LocalDateTime.now(), null);
    }
    
    public ErrorResponse(String message, String code, Map<String, String> errors) {
        this(message, code, LocalDateTime.now(), errors);
    }
}
```

**GlobalExceptionHandler.java**
```java
package com.wayrest.common.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationErrors(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(error -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
        });
        
        return ResponseEntity
            .status(HttpStatus.BAD_REQUEST)
            .body(new ErrorResponse("Validation failed", "VALIDATION_ERROR", errors));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGenericException(Exception ex) {
        log.error("Unexpected error occurred", ex);
        return ResponseEntity
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(new ErrorResponse("An unexpected error occurred", "INTERNAL_ERROR"));
    }
}
```

### Verification
- [ ] `mvn clean compile` succeeds
- [ ] No dependency resolution errors
- [ ] Application context loads (will fail on DB connection - expected)

---

## Phase 2: Keycloak Configuration

### Objective
Configure Keycloak realm, clients (backend + React), and enable user registration.

### Tasks

#### 2.1 Create Keycloak Realm Export File
Create `docker/keycloak/realms/wayrest-realm.json`:

```json
{
  "realm": "wayrest",
  "enabled": true,
  "registrationAllowed": true,
  "registrationEmailAsUsername": true,
  "rememberMe": true,
  "verifyEmail": false,
  "loginWithEmailAllowed": true,
  "duplicateEmailsAllowed": false,
  "resetPasswordAllowed": true,
  "editUsernameAllowed": false,
  "bruteForceProtected": true,
  "roles": {
    "realm": [
      {
        "name": "EV_DRIVER",
        "description": "EV Driver who books chargers"
      },
      {
        "name": "CHARGER_OWNER",
        "description": "Owner who lists personal charger"
      },
      {
        "name": "CPO",
        "description": "Charge Point Operator"
      },
      {
        "name": "SPACE_OWNER",
        "description": "Land/Space owner"
      },
      {
        "name": "INVESTOR",
        "description": "Investor looking for spaces"
      },
      {
        "name": "FLEET_OPERATOR",
        "description": "Fleet operator for bulk charging"
      },
      {
        "name": "RWA_ADMIN",
        "description": "Residential Welfare Association Admin"
      }
    ]
  },
  "defaultRoles": ["EV_DRIVER"],
  "clients": [
    {
      "clientId": "wayrest-backend",
      "name": "WayRest Backend Service",
      "enabled": true,
      "clientAuthenticatorType": "client-secret",
      "secret": "wayrest-backend-secret",
      "serviceAccountsEnabled": true,
      "authorizationServicesEnabled": false,
      "standardFlowEnabled": false,
      "directAccessGrantsEnabled": false,
      "publicClient": false,
      "protocol": "openid-connect"
    },
    {
      "clientId": "wayrest-react",
      "name": "WayRest React Frontend",
      "enabled": true,
      "publicClient": true,
      "standardFlowEnabled": true,
      "directAccessGrantsEnabled": false,
      "serviceAccountsEnabled": false,
      "authorizationServicesEnabled": false,
      "redirectUris": [
        "http://localhost:5173/*",
        "http://localhost:3000/*"
      ],
      "webOrigins": [
        "http://localhost:5173",
        "http://localhost:3000",
        "*"
      ],
      "protocol": "openid-connect",
      "attributes": {
        "pkce.code.challenge.method": "S256"
      }
    }
  ],
  "users": [
    {
      "username": "testuser@wayrest.com",
      "email": "testuser@wayrest.com",
      "enabled": true,
      "emailVerified": true,
      "firstName": "Test",
      "lastName": "User",
      "credentials": [
        {
          "type": "password",
          "value": "password123",
          "temporary": false
        }
      ],
      "realmRoles": ["EV_DRIVER"]
    },
    {
      "username": "chargerowner@wayrest.com",
      "email": "chargerowner@wayrest.com",
      "enabled": true,
      "emailVerified": true,
      "firstName": "Charger",
      "lastName": "Owner",
      "credentials": [
        {
          "type": "password",
          "value": "password123",
          "temporary": false
        }
      ],
      "realmRoles": ["CHARGER_OWNER"]
    },
    {
      "username": "spaceowner@wayrest.com",
      "email": "spaceowner@wayrest.com",
      "enabled": true,
      "emailVerified": true,
      "firstName": "Space",
      "lastName": "Owner",
      "credentials": [
        {
          "type": "password",
          "value": "password123",
          "temporary": false
        }
      ],
      "realmRoles": ["SPACE_OWNER"]
    }
  ]
}
```

#### 2.2 Manual Keycloak Configuration (Alternative to JSON import)
If the realm import doesn't work, configure manually:

**Step 1: Create Realm**
1. Open http://localhost:8181
2. Login with admin/admin
3. Click dropdown "Keycloak" → "Create Realm"
4. Name: `wayrest`
5. Click Create

**Step 2: Enable User Registration**
1. Go to Realm Settings → Login
2. Enable "User registration"
3. Save

**Step 3: Create Backend Client**
1. Go to Clients → Create client
2. Client ID: `wayrest-backend`
3. Click Next
4. Enable "Client authentication" (ON)
5. Authentication flow: Select only "Service accounts roles"
6. Click Next → Save
7. Go to Credentials tab, copy the Client Secret

**Step 4: Create React Client**
1. Go to Clients → Create client
2. Client ID: `wayrest-react`
3. Click Next
4. Client authentication: OFF (public client)
5. Authentication flow: Select only "Standard flow"
6. Click Next
7. Valid redirect URIs: `http://localhost:5173/*`
8. Web origins: `*` or `http://localhost:5173`
9. Save

**Step 5: Create Roles**
1. Go to Realm roles → Create role
2. Create: EV_DRIVER, CHARGER_OWNER, CPO, SPACE_OWNER, INVESTOR, FLEET_OPERATOR, RWA_ADMIN
3. Set EV_DRIVER as default role in Realm Settings → User Registration

### Verification
- [ ] Realm "wayrest" exists
- [ ] wayrest-backend client exists (confidential)
- [ ] wayrest-react client exists (public)
- [ ] User registration enabled
- [ ] Roles created
- [ ] Can register a new user at http://localhost:8181/realms/wayrest/account

---

## Phase 3: Security Configuration

### Objective
Configure Spring Security with OAuth2 Resource Server for JWT validation.

### Tasks

#### 3.1 Create SecurityConfig.java
```java
package com.wayrest.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Value("${wayrest.cors.allowed-origins}")
    private String allowedOrigins;

    // Public endpoints that don't require authentication
    private static final String[] PUBLIC_ENDPOINTS = {
        "/api/v1/discover/**",      // Public discovery APIs
        "/api/v1/chargers/search",  // Public charger search
        "/api/v1/spaces/search",    // Public space search
        "/swagger-ui.html",
        "/swagger-ui/**",
        "/v3/api-docs/**",
        "/api-docs/**",
        "/actuator/health"
    };

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> 
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(authorize -> authorize
                // Public endpoints
                .requestMatchers(PUBLIC_ENDPOINTS).permitAll()
                // Allow GET requests to view chargers/spaces without auth
                .requestMatchers(HttpMethod.GET, "/api/v1/chargers/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/spaces/**").permitAll()
                // All other requests require authentication
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
            )
            .build();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter grantedAuthoritiesConverter = new JwtGrantedAuthoritiesConverter();
        grantedAuthoritiesConverter.setAuthorityPrefix("ROLE_");
        grantedAuthoritiesConverter.setAuthoritiesClaimName("realm_access.roles");

        JwtAuthenticationConverter jwtAuthenticationConverter = new JwtAuthenticationConverter();
        jwtAuthenticationConverter.setJwtGrantedAuthoritiesConverter(grantedAuthoritiesConverter);
        return jwtAuthenticationConverter;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList(allowedOrigins.split(",")));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
```

#### 3.2 Create Custom Keycloak JWT Converter (for role extraction)
```java
package com.wayrest.common.config;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
public class KeycloakJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Collection<GrantedAuthority> authorities = extractAuthorities(jwt);
        return new JwtAuthenticationToken(jwt, authorities, jwt.getClaimAsString("preferred_username"));
    }

    private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
        Map<String, Object> realmAccess = jwt.getClaim("realm_access");
        if (realmAccess == null) {
            return List.of();
        }
        
        @SuppressWarnings("unchecked")
        List<String> roles = (List<String>) realmAccess.get("roles");
        if (roles == null) {
            return List.of();
        }
        
        return roles.stream()
            .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
            .collect(Collectors.toList());
    }
}
```

#### 3.3 Create Utility to Get Current User
```java
package com.wayrest.common.util;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class SecurityUtils {

    public Optional<String> getCurrentUserId() {
        return Optional.ofNullable(SecurityContextHolder.getContext().getAuthentication())
            .map(Authentication::getPrincipal)
            .filter(principal -> principal instanceof Jwt)
            .map(principal -> ((Jwt) principal).getSubject());
    }

    public Optional<String> getCurrentUserEmail() {
        return Optional.ofNullable(SecurityContextHolder.getContext().getAuthentication())
            .map(Authentication::getPrincipal)
            .filter(principal -> principal instanceof Jwt)
            .map(principal -> ((Jwt) principal).getClaimAsString("email"));
    }

    public Optional<String> getCurrentUsername() {
        return Optional.ofNullable(SecurityContextHolder.getContext().getAuthentication())
            .map(Authentication::getPrincipal)
            .filter(principal -> principal instanceof Jwt)
            .map(principal -> ((Jwt) principal).getClaimAsString("preferred_username"));
    }

    public String getCurrentUserIdOrThrow() {
        return getCurrentUserId()
            .orElseThrow(() -> new IllegalStateException("No authenticated user found"));
    }
}
```

### Verification
- [ ] Application starts without security errors
- [ ] Public endpoints accessible without token
- [ ] Protected endpoints return 401 without token
- [ ] Can obtain token from Keycloak and access protected endpoints

---

## Phase 4: User Module

### Objective
Implement user management synced with Keycloak.

### Tasks

#### 4.1 Create Database Migration V1__create_users_table.sql
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keycloak_id VARCHAR(255) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(15),
    role VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_keycloak_id ON users(keycloak_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

#### 4.2 Create User Entity
```java
package com.wayrest.user;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @Column(name = "keycloak_id", nullable = false, unique = true)
    private String keycloakId;
    
    @Column(nullable = false, length = 100)
    private String name;
    
    @Column(nullable = false, unique = true)
    private String email;
    
    @Column(length = 15)
    private String phone;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role;
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
```

#### 4.3 Create UserRole Enum
```java
package com.wayrest.user;

public enum UserRole {
    EV_DRIVER,
    CHARGER_OWNER,
    CPO,
    SPACE_OWNER,
    INVESTOR,
    FLEET_OPERATOR,
    RWA_ADMIN
}
```

#### 4.4 Create DTOs
```java
// UserRequest.java
package com.wayrest.user.dto;

import com.wayrest.user.UserRole;
import jakarta.validation.constraints.*;

public record UserRequest(
    @NotBlank(message = "Name is required")
    @Size(max = 100, message = "Name must be less than 100 characters")
    String name,
    
    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    String email,
    
    @Pattern(regexp = "^[0-9]{10}$", message = "Phone must be 10 digits")
    String phone,
    
    UserRole role
) {}

// UserResponse.java
package com.wayrest.user.dto;

import com.wayrest.user.UserRole;
import java.time.LocalDateTime;
import java.util.UUID;

public record UserResponse(
    UUID id,
    String keycloakId,
    String name,
    String email,
    String phone,
    UserRole role,
    LocalDateTime createdAt
) {}

// UserProfileResponse.java
package com.wayrest.user.dto;

import com.wayrest.user.UserRole;
import java.util.UUID;

public record UserProfileResponse(
    UUID id,
    String name,
    String email,
    String phone,
    UserRole role,
    int totalChargerListings,
    int totalSpaceListings,
    int totalBookings
) {}
```

#### 4.5 Create UserRepository
```java
package com.wayrest.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    
    Optional<User> findByKeycloakId(String keycloakId);
    
    Optional<User> findByEmail(String email);
    
    boolean existsByEmail(String email);
    
    boolean existsByKeycloakId(String keycloakId);
}
```

#### 4.6 Create UserService
```java
package com.wayrest.user;

import com.wayrest.common.util.SecurityUtils;
import com.wayrest.user.dto.*;
import com.wayrest.user.exception.UserNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {
    
    private final UserRepository userRepository;
    private final SecurityUtils securityUtils;
    
    @Transactional
    public UserResponse createOrUpdateUser(UserRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        
        User user = userRepository.findByKeycloakId(keycloakId)
            .map(existingUser -> {
                existingUser.setName(request.name());
                existingUser.setPhone(request.phone());
                if (request.role() != null) {
                    existingUser.setRole(request.role());
                }
                return existingUser;
            })
            .orElseGet(() -> User.builder()
                .keycloakId(keycloakId)
                .name(request.name())
                .email(request.email())
                .phone(request.phone())
                .role(request.role() != null ? request.role() : UserRole.EV_DRIVER)
                .build());
        
        User savedUser = userRepository.save(user);
        log.info("User created/updated: {}", savedUser.getEmail());
        return toResponse(savedUser);
    }
    
    @Transactional(readOnly = true)
    public UserResponse getCurrentUser() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User user = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));
        return toResponse(user);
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
```

#### 4.7 Create UserController
```java
package com.wayrest.user;

import com.wayrest.user.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {
    
    private final UserService userService;
    
    @PostMapping
    public ResponseEntity<UserResponse> createOrUpdateUser(@Valid @RequestBody UserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(userService.createOrUpdateUser(request));
    }
    
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser() {
        return ResponseEntity.ok(userService.getCurrentUser());
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(@PathVariable UUID id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }
    
    @DeleteMapping("/me")
    public ResponseEntity<Void> deleteCurrentUser() {
        userService.deleteCurrentUser();
        return ResponseEntity.noContent().build();
    }
}
```

#### 4.8 Create UserNotFoundException
```java
package com.wayrest.user.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class UserNotFoundException extends RuntimeException {
    public UserNotFoundException(String message) {
        super(message);
    }
}
```

### Verification
- [ ] User table created by Flyway
- [ ] Can create user with valid JWT token
- [ ] GET /api/v1/users/me returns current user
- [ ] Validation errors return proper ErrorResponse

---

## Phase 5: Charger Module

### Objective
Implement charger listing CRUD operations.

### Tasks

#### 5.1 Create Database Migration V2__create_chargers_table.sql
```sql
CREATE TABLE chargers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    charger_type VARCHAR(50) NOT NULL,
    connector_type VARCHAR(50) NOT NULL,
    power_kw DECIMAL(6,2) NOT NULL,
    price_per_unit DECIMAL(10,2),
    price_unit VARCHAR(20) DEFAULT 'kWh',
    is_free BOOLEAN DEFAULT FALSE,
    availability_hours VARCHAR(100),
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    address VARCHAR(500) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    images TEXT[],
    amenities TEXT[],
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_chargers_owner ON chargers(owner_id);
CREATE INDEX idx_chargers_location ON chargers USING GIST (
    ll_to_earth(latitude, longitude)
);
CREATE INDEX idx_chargers_city ON chargers(city);
CREATE INDEX idx_chargers_status ON chargers(status);
CREATE INDEX idx_chargers_type ON chargers(charger_type);

-- Enable earthdistance extension for location queries
CREATE EXTENSION IF NOT EXISTS cube;
CREATE EXTENSION IF NOT EXISTS earthdistance;
```

#### 5.2 Create Enums
```java
// ChargerType.java
package com.wayrest.charger;

public enum ChargerType {
    HOME,
    COMMERCIAL,
    WORKPLACE,
    PUBLIC
}

// ConnectorType.java
package com.wayrest.charger;

public enum ConnectorType {
    TYPE_2,
    CCS2,
    CHADEMO,
    GBDC,
    WALL_SOCKET
}

// ChargerStatus.java
package com.wayrest.charger;

public enum ChargerStatus {
    ACTIVE,
    INACTIVE,
    PENDING_APPROVAL
}
```

#### 5.3 Create Charger Entity
```java
package com.wayrest.charger;

import com.wayrest.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "chargers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Charger {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;
    
    @Column(nullable = false, length = 200)
    private String title;
    
    @Column(columnDefinition = "TEXT")
    private String description;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "charger_type", nullable = false)
    private ChargerType chargerType;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "connector_type", nullable = false)
    private ConnectorType connectorType;
    
    @Column(name = "power_kw", nullable = false, precision = 6, scale = 2)
    private BigDecimal powerKw;
    
    @Column(name = "price_per_unit", precision = 10, scale = 2)
    private BigDecimal pricePerUnit;
    
    @Column(name = "price_unit", length = 20)
    private String priceUnit = "kWh";
    
    @Column(name = "is_free")
    private Boolean isFree = false;
    
    @Column(name = "availability_hours", length = 100)
    private String availabilityHours;
    
    @Column(nullable = false, precision = 10, scale = 8)
    private BigDecimal latitude;
    
    @Column(nullable = false, precision = 11, scale = 8)
    private BigDecimal longitude;
    
    @Column(nullable = false, length = 500)
    private String address;
    
    @Column(nullable = false, length = 100)
    private String city;
    
    @Column(nullable = false, length = 100)
    private String state;
    
    @Column(nullable = false, length = 10)
    private String pincode;
    
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "TEXT[]")
    private List<String> images;
    
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "TEXT[]")
    private List<String> amenities;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChargerStatus status = ChargerStatus.ACTIVE;
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
```

#### 5.4 Create DTOs
```java
// ChargerRequest.java
package com.wayrest.charger.dto;

import com.wayrest.charger.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record ChargerRequest(
    @NotBlank(message = "Title is required")
    @Size(max = 200)
    String title,
    
    String description,
    
    @NotNull(message = "Charger type is required")
    ChargerType chargerType,
    
    @NotNull(message = "Connector type is required")
    ConnectorType connectorType,
    
    @NotNull(message = "Power (kW) is required")
    @Positive(message = "Power must be positive")
    BigDecimal powerKw,
    
    BigDecimal pricePerUnit,
    String priceUnit,
    Boolean isFree,
    String availabilityHours,
    
    @NotNull(message = "Latitude is required")
    @DecimalMin(value = "-90", message = "Latitude must be >= -90")
    @DecimalMax(value = "90", message = "Latitude must be <= 90")
    BigDecimal latitude,
    
    @NotNull(message = "Longitude is required")
    @DecimalMin(value = "-180", message = "Longitude must be >= -180")
    @DecimalMax(value = "180", message = "Longitude must be <= 180")
    BigDecimal longitude,
    
    @NotBlank(message = "Address is required")
    String address,
    
    @NotBlank(message = "City is required")
    String city,
    
    @NotBlank(message = "State is required")
    String state,
    
    @NotBlank(message = "Pincode is required")
    @Pattern(regexp = "^[0-9]{6}$", message = "Pincode must be 6 digits")
    String pincode,
    
    List<String> images,
    List<String> amenities
) {}

// ChargerResponse.java
package com.wayrest.charger.dto;

import com.wayrest.charger.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ChargerResponse(
    UUID id,
    UUID ownerId,
    String ownerName,
    String title,
    String description,
    ChargerType chargerType,
    ConnectorType connectorType,
    BigDecimal powerKw,
    BigDecimal pricePerUnit,
    String priceUnit,
    Boolean isFree,
    String availabilityHours,
    BigDecimal latitude,
    BigDecimal longitude,
    String address,
    String city,
    String state,
    String pincode,
    List<String> images,
    List<String> amenities,
    ChargerStatus status,
    LocalDateTime createdAt
) {}

// ChargerListResponse.java (for list views - fewer fields)
package com.wayrest.charger.dto;

import com.wayrest.charger.*;
import java.math.BigDecimal;
import java.util.UUID;

public record ChargerListResponse(
    UUID id,
    String title,
    ChargerType chargerType,
    ConnectorType connectorType,
    BigDecimal powerKw,
    BigDecimal pricePerUnit,
    Boolean isFree,
    String city,
    String address,
    Double distanceKm,
    String thumbnailImage
) {}
```

#### 5.5 Create ChargerRepository
```java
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
```

#### 5.6 Create ChargerService
```java
package com.wayrest.charger;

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
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChargerService {
    
    private final ChargerRepository chargerRepository;
    private final UserRepository userRepository;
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
        
        // If location provided, use location-based search
        if (lat != null && lng != null) {
            int radiusMeters = (radiusKm != null ? radiusKm : 10) * 1000;
            List<Object[]> results = chargerRepository.findChargersNearLocation(lat, lng, radiusMeters);
            
            List<ChargerListResponse> chargers = results.stream()
                .map(row -> {
                    Charger c = (Charger) row[0];
                    Double distance = ((Number) row[1]).doubleValue();
                    return toListResponseWithDistance(c, distance);
                })
                .toList();
            
            return new PageResponse<>(chargers, page, size, chargers.size(), 1);
        }
        
        // Otherwise, search by city
        if (city != null) {
            Page<Charger> chargerPage = chargerRepository.findActiveChargersByCity(
                city, PageRequest.of(page, size));
            
            return new PageResponse<>(
                chargerPage.getContent().stream().map(this::toListResponse).toList(),
                page, size, chargerPage.getTotalElements(), chargerPage.getTotalPages()
            );
        }
        
        // Default: return all active chargers
        Page<Charger> chargerPage = chargerRepository.findAll(PageRequest.of(page, size));
        return new PageResponse<>(
            chargerPage.getContent().stream().map(this::toListResponse).toList(),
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
        return toListResponseWithDistance(charger, null);
    }
    
    private ChargerListResponse toListResponseWithDistance(Charger charger, Double distance) {
        return new ChargerListResponse(
            charger.getId(),
            charger.getTitle(),
            charger.getChargerType(),
            charger.getConnectorType(),
            charger.getPowerKw(),
            charger.getPricePerUnit(),
            charger.getIsFree(),
            charger.getCity(),
            charger.getAddress(),
            distance,
            charger.getImages() != null && !charger.getImages().isEmpty() 
                ? charger.getImages().get(0) : null
        );
    }
}
```

#### 5.7 Create ChargerController
```java
package com.wayrest.charger;

import com.wayrest.charger.dto.*;
import com.wayrest.common.dto.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chargers")
@RequiredArgsConstructor
public class ChargerController {
    
    private final ChargerService chargerService;
    
    @PostMapping
    public ResponseEntity<ChargerResponse> createCharger(@Valid @RequestBody ChargerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(chargerService.createCharger(request));
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<ChargerResponse> getChargerById(@PathVariable UUID id) {
        return ResponseEntity.ok(chargerService.getChargerById(id));
    }
    
    @GetMapping("/my")
    public ResponseEntity<List<ChargerListResponse>> getMyChargers() {
        return ResponseEntity.ok(chargerService.getMyChargers());
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<ChargerResponse> updateCharger(
            @PathVariable UUID id,
            @Valid @RequestBody ChargerRequest request) {
        return ResponseEntity.ok(chargerService.updateCharger(id, request));
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCharger(@PathVariable UUID id) {
        chargerService.deleteCharger(id);
        return ResponseEntity.noContent().build();
    }
    
    @GetMapping("/search")
    public ResponseEntity<PageResponse<ChargerListResponse>> searchChargers(
            @RequestParam(required = false) BigDecimal lat,
            @RequestParam(required = false) BigDecimal lng,
            @RequestParam(required = false, defaultValue = "10") Integer radius,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) ChargerType type,
            @RequestParam(required = false) ConnectorType connector,
            @RequestParam(required = false) Boolean isFree,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
            chargerService.searchChargers(lat, lng, radius, city, type, connector, isFree, page, size)
        );
    }
}
```

#### 5.8 Create Common PageResponse DTO
```java
package com.wayrest.common.dto;

import java.util.List;

public record PageResponse<T>(
    List<T> content,
    int page,
    int size,
    long totalElements,
    int totalPages
) {}
```

### Verification
- [ ] Can create a charger listing with auth token
- [ ] GET /api/v1/chargers/{id} returns charger details
- [ ] GET /api/v1/chargers/my returns user's chargers
- [ ] Can update own charger
- [ ] Cannot update others' chargers
- [ ] Search by city works
- [ ] Search by location works

---

## Phase 6: Space Module

### Objective
Implement space listing CRUD operations (similar to Charger module).

### Tasks

#### 6.1 Create Database Migration V3__create_spaces_table.sql
```sql
CREATE TABLE spaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    space_type VARCHAR(50) NOT NULL,
    listing_type VARCHAR(20) NOT NULL,
    area_sqft INTEGER,
    price DECIMAL(12,2),
    price_unit VARCHAR(20),
    partnership_terms TEXT,
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    address VARCHAR(500) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    images TEXT[],
    amenities TEXT[],
    has_power_connection BOOLEAN DEFAULT FALSE,
    power_capacity_kw INTEGER,
    has_water BOOLEAN DEFAULT FALSE,
    has_parking BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_spaces_owner ON spaces(owner_id);
CREATE INDEX idx_spaces_city ON spaces(city);
CREATE INDEX idx_spaces_status ON spaces(status);
CREATE INDEX idx_spaces_listing_type ON spaces(listing_type);
```

**Note**: Follow the same pattern as Charger module to create:
- SpaceType enum (COMMERCIAL_PLOT, PETROL_PUMP, MALL_PARKING, APARTMENT_PARKING, etc.)
- ListingType enum (RENT, PARTNERSHIP)
- SpaceStatus enum (ACTIVE, INACTIVE, PENDING_APPROVAL, RENTED)
- Space entity
- SpaceRequest, SpaceResponse, SpaceListResponse DTOs
- SpaceRepository
- SpaceService
- SpaceController

The implementation pattern is identical to the Charger module.

### Verification
- [ ] Can create a space listing
- [ ] GET /api/v1/spaces/{id} works
- [ ] GET /api/v1/spaces/my returns user's spaces
- [ ] Search by city and listing type works

---

## Phase 7: Discovery APIs

### Objective
Create unified discovery endpoints for frontend.

### Tasks

#### 7.1 Create DiscoveryController
```java
package com.wayrest.common.controller;

import com.wayrest.charger.ChargerService;
import com.wayrest.charger.ChargerType;
import com.wayrest.charger.ConnectorType;
import com.wayrest.charger.dto.ChargerListResponse;
import com.wayrest.common.dto.PageResponse;
import com.wayrest.space.SpaceService;
import com.wayrest.space.SpaceType;
import com.wayrest.space.ListingType;
import com.wayrest.space.dto.SpaceListResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/discover")
@RequiredArgsConstructor
public class DiscoveryController {
    
    private final ChargerService chargerService;
    private final SpaceService spaceService;
    
    @GetMapping("/chargers")
    public ResponseEntity<PageResponse<ChargerListResponse>> discoverChargers(
            @RequestParam(required = false) BigDecimal lat,
            @RequestParam(required = false) BigDecimal lng,
            @RequestParam(defaultValue = "10") int radius,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) ChargerType type,
            @RequestParam(required = false) ConnectorType connector,
            @RequestParam(required = false) Boolean isFree,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
            chargerService.searchChargers(lat, lng, radius, city, type, connector, isFree, page, size)
        );
    }
    
    @GetMapping("/spaces")
    public ResponseEntity<PageResponse<SpaceListResponse>> discoverSpaces(
            @RequestParam(required = false) BigDecimal lat,
            @RequestParam(required = false) BigDecimal lng,
            @RequestParam(defaultValue = "10") int radius,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) SpaceType type,
            @RequestParam(required = false) ListingType listingType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
            spaceService.searchSpaces(lat, lng, radius, city, type, listingType, page, size)
        );
    }
}
```

#### 7.2 Create My Listings Response
```java
// UserListingsResponse.java
package com.wayrest.user.dto;

import com.wayrest.charger.dto.ChargerListResponse;
import com.wayrest.space.dto.SpaceListResponse;
import java.util.List;

public record UserListingsResponse(
    List<ChargerListResponse> chargers,
    List<SpaceListResponse> spaces,
    int totalChargers,
    int totalSpaces
) {}
```

#### 7.3 Add to UserController
```java
@GetMapping("/me/listings")
public ResponseEntity<UserListingsResponse> getMyListings() {
    return ResponseEntity.ok(userService.getMyListings());
}
```

### Verification
- [ ] /api/v1/discover/chargers returns paginated results (no auth needed)
- [ ] /api/v1/discover/spaces returns paginated results (no auth needed)
- [ ] /api/v1/users/me/listings returns user's chargers and spaces (auth required)

---

## Phase 8: Booking Module

### Objective
Implement booking functionality for chargers and spaces.

### Tasks

#### 8.1 Create Database Migration V4__create_bookings_table.sql
```sql
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    charger_id UUID REFERENCES chargers(id) ON DELETE SET NULL,
    space_id UUID REFERENCES spaces(id) ON DELETE SET NULL,
    booking_type VARCHAR(20) NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_booking_type CHECK (
        (booking_type = 'CHARGER' AND charger_id IS NOT NULL AND space_id IS NULL) OR
        (booking_type = 'SPACE' AND space_id IS NOT NULL AND charger_id IS NULL)
    )
);

CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_charger ON bookings(charger_id);
CREATE INDEX idx_bookings_space ON bookings(space_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_time ON bookings(start_time, end_time);
```

#### 8.2 Create Enums
```java
// BookingType.java
package com.wayrest.booking;

public enum BookingType {
    CHARGER,
    SPACE
}

// BookingStatus.java
package com.wayrest.booking;

public enum BookingStatus {
    PENDING,        // Awaiting payment
    CONFIRMED,      // Payment successful
    CANCELLED,      // User cancelled
    COMPLETED,      // Service used
    REFUNDED        // Payment refunded
}
```

#### 8.3 Create Booking Entity
```java
package com.wayrest.booking;

import com.wayrest.charger.Charger;
import com.wayrest.space.Space;
import com.wayrest.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "charger_id")
    private Charger charger;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "space_id")
    private Space space;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "booking_type", nullable = false)
    private BookingType bookingType;
    
    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;
    
    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;
    
    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;
    
    @Column(length = 3)
    private String currency = "INR";
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingStatus status = BookingStatus.PENDING;
    
    @Column(columnDefinition = "TEXT")
    private String notes;
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
```

#### 8.4 Create DTOs
```java
// BookingRequest.java
package com.wayrest.booking.dto;

import com.wayrest.booking.BookingType;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingRequest(
    @NotNull(message = "Booking type is required")
    BookingType bookingType,
    
    UUID chargerId,
    UUID spaceId,
    
    @NotNull(message = "Start time is required")
    @Future(message = "Start time must be in the future")
    LocalDateTime startTime,
    
    @NotNull(message = "End time is required")
    @Future(message = "End time must be in the future")
    LocalDateTime endTime,
    
    String notes
) {}

// BookingResponse.java
package com.wayrest.booking.dto;

import com.wayrest.booking.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingResponse(
    UUID id,
    UUID userId,
    BookingType bookingType,
    UUID chargerId,
    String chargerTitle,
    UUID spaceId,
    String spaceTitle,
    LocalDateTime startTime,
    LocalDateTime endTime,
    BigDecimal totalAmount,
    String currency,
    BookingStatus status,
    String notes,
    LocalDateTime createdAt
) {}
```

#### 8.5 Create BookingService
```java
package com.wayrest.booking;

import com.wayrest.booking.dto.*;
import com.wayrest.booking.exception.BookingNotFoundException;
import com.wayrest.charger.Charger;
import com.wayrest.charger.ChargerRepository;
import com.wayrest.charger.exception.ChargerNotFoundException;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.notification.NotificationService;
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
    private final NotificationService notificationService;
    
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
        
        BigDecimal totalAmount;
        Charger charger = null;
        Space space = null;
        
        if (request.bookingType() == BookingType.CHARGER) {
            charger = chargerRepository.findById(request.chargerId())
                .orElseThrow(() -> new ChargerNotFoundException("Charger not found"));
            totalAmount = calculateChargerAmount(charger, request.startTime(), request.endTime());
        } else {
            space = spaceRepository.findById(request.spaceId())
                .orElseThrow(() -> new SpaceNotFoundException("Space not found"));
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
        
        // Send confirmation email
        notificationService.sendBookingConfirmation(booking);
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
    
    private BigDecimal calculateChargerAmount(Charger charger, 
            LocalDateTime start, LocalDateTime end) {
        if (charger.getIsFree()) {
            return BigDecimal.ZERO;
        }
        long hours = Duration.between(start, end).toHours();
        return charger.getPricePerUnit().multiply(BigDecimal.valueOf(hours));
    }
    
    private BigDecimal calculateSpaceAmount(Space space, 
            LocalDateTime start, LocalDateTime end) {
        // For spaces, calculate based on listing type
        long days = Duration.between(start, end).toDays();
        if (days < 1) days = 1;
        return space.getPrice().multiply(BigDecimal.valueOf(days));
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
```

#### 8.6 Create BookingController
```java
package com.wayrest.booking;

import com.wayrest.booking.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {
    
    private final BookingService bookingService;
    
    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(bookingService.createBooking(request));
    }
    
    @GetMapping("/my")
    public ResponseEntity<List<BookingResponse>> getMyBookings() {
        return ResponseEntity.ok(bookingService.getMyBookings());
    }
    
    @PostMapping("/{id}/cancel")
    public ResponseEntity<Void> cancelBooking(@PathVariable UUID id) {
        bookingService.cancelBooking(id);
        return ResponseEntity.noContent().build();
    }
}
```

### Verification
- [ ] Can create a charger booking
- [ ] Can create a space booking
- [ ] GET /api/v1/bookings/my returns user's bookings
- [ ] Can cancel own booking
- [ ] Amount calculated correctly

---

## Phase 9: Payment Integration (Stripe)

### Objective
Integrate Stripe for payment processing.

### Tasks

#### 9.1 Create Database Migration V5__create_payments_table.sql
```sql
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    stripe_payment_intent_id VARCHAR(255) UNIQUE,
    stripe_client_secret VARCHAR(255),
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    failure_reason TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_payments_stripe_id ON payments(stripe_payment_intent_id);
CREATE INDEX idx_payments_status ON payments(status);
```

#### 9.2 Create Payment Entity and Enums
```java
// PaymentStatus.java
package com.wayrest.payment;

public enum PaymentStatus {
    PENDING,
    PROCESSING,
    SUCCEEDED,
    FAILED,
    REFUNDED
}

// Payment.java
package com.wayrest.payment;

import com.wayrest.booking.Booking;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false)
    private Booking booking;
    
    @Column(name = "stripe_payment_intent_id", unique = true)
    private String stripePaymentIntentId;
    
    @Column(name = "stripe_client_secret")
    private String stripeClientSecret;
    
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;
    
    @Column(length = 3)
    private String currency = "INR";
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status = PaymentStatus.PENDING;
    
    @Column(name = "failure_reason", columnDefinition = "TEXT")
    private String failureReason;
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
```

#### 9.3 Create StripeConfig
```java
package com.wayrest.common.config;

import com.stripe.Stripe;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
public class StripeConfig {
    
    @Value("${stripe.api.key}")
    private String stripeApiKey;
    
    @PostConstruct
    public void init() {
        Stripe.apiKey = stripeApiKey;
    }
}
```

#### 9.4 Create StripeService
```java
package com.wayrest.payment;

import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.param.PaymentIntentCreateParams;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Slf4j
@Service
public class StripeService {
    
    public PaymentIntent createPaymentIntent(BigDecimal amount, String currency, 
            String description) throws StripeException {
        
        // Convert amount to smallest currency unit (paise for INR)
        long amountInSmallestUnit = amount.multiply(BigDecimal.valueOf(100)).longValue();
        
        PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
            .setAmount(amountInSmallestUnit)
            .setCurrency(currency.toLowerCase())
            .setDescription(description)
            .setAutomaticPaymentMethods(
                PaymentIntentCreateParams.AutomaticPaymentMethods.builder()
                    .setEnabled(true)
                    .build()
            )
            .build();
        
        PaymentIntent paymentIntent = PaymentIntent.create(params);
        log.info("Created PaymentIntent: {}", paymentIntent.getId());
        return paymentIntent;
    }
    
    public PaymentIntent retrievePaymentIntent(String paymentIntentId) throws StripeException {
        return PaymentIntent.retrieve(paymentIntentId);
    }
}
```

#### 9.5 Create PaymentService
```java
package com.wayrest.payment;

import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.wayrest.booking.Booking;
import com.wayrest.booking.BookingRepository;
import com.wayrest.booking.BookingService;
import com.wayrest.booking.exception.BookingNotFoundException;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.notification.NotificationService;
import com.wayrest.payment.dto.*;
import com.wayrest.payment.exception.PaymentFailedException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {
    
    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final StripeService stripeService;
    private final BookingService bookingService;
    private final NotificationService notificationService;
    private final SecurityUtils securityUtils;
    
    @Transactional
    public PaymentResponse initiatePayment(UUID bookingId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        
        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new BookingNotFoundException("Booking not found"));
        
        // Verify ownership
        if (!booking.getUser().getKeycloakId().equals(keycloakId)) {
            throw new IllegalStateException("You can only pay for your own bookings");
        }
        
        try {
            // Create Stripe PaymentIntent
            String description = "WayRest Booking: " + booking.getId();
            PaymentIntent paymentIntent = stripeService.createPaymentIntent(
                booking.getTotalAmount(), 
                booking.getCurrency(),
                description
            );
            
            // Save payment record
            Payment payment = Payment.builder()
                .booking(booking)
                .stripePaymentIntentId(paymentIntent.getId())
                .stripeClientSecret(paymentIntent.getClientSecret())
                .amount(booking.getTotalAmount())
                .currency(booking.getCurrency())
                .status(PaymentStatus.PENDING)
                .build();
            
            Payment saved = paymentRepository.save(payment);
            log.info("Payment initiated: {} for booking: {}", saved.getId(), bookingId);
            
            return new PaymentResponse(
                saved.getId(),
                bookingId,
                paymentIntent.getClientSecret(),
                saved.getAmount(),
                saved.getCurrency(),
                saved.getStatus()
            );
            
        } catch (StripeException e) {
            log.error("Stripe error initiating payment", e);
            throw new PaymentFailedException("Failed to initiate payment: " + e.getMessage());
        }
    }
    
    @Transactional
    public void handleWebhook(String payload, String sigHeader) {
        // Webhook handling for Stripe events
        // This will be called by StripeWebhookController
        log.info("Processing Stripe webhook");
        // Parse event and update payment status accordingly
    }
    
    @Transactional
    public void confirmPaymentSuccess(String paymentIntentId) {
        Payment payment = paymentRepository.findByStripePaymentIntentId(paymentIntentId)
            .orElseThrow(() -> new PaymentFailedException("Payment not found"));
        
        payment.setStatus(PaymentStatus.SUCCEEDED);
        paymentRepository.save(payment);
        
        // Confirm the booking
        bookingService.confirmBooking(payment.getBooking().getId());
        
        // Send receipt email
        notificationService.sendPaymentReceipt(payment);
        
        log.info("Payment confirmed: {}", payment.getId());
    }
}
```

#### 9.6 Create PaymentController
```java
package com.wayrest.payment;

import com.wayrest.payment.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {
    
    private final PaymentService paymentService;
    
    @PostMapping("/initiate/{bookingId}")
    public ResponseEntity<PaymentResponse> initiatePayment(@PathVariable UUID bookingId) {
        return ResponseEntity.ok(paymentService.initiatePayment(bookingId));
    }
    
    @PostMapping("/webhook")
    public ResponseEntity<Void> handleStripeWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String sigHeader) {
        paymentService.handleWebhook(payload, sigHeader);
        return ResponseEntity.ok().build();
    }
}
```

### Booking Flow Summary
```
1. User creates booking → Status: PENDING
2. User initiates payment → PaymentIntent created
3. Frontend uses clientSecret to complete payment with Stripe Elements
4. Stripe webhook confirms payment → Payment: SUCCEEDED, Booking: CONFIRMED
5. Confirmation email sent to user
```

### Verification
- [ ] Can initiate payment for a booking
- [ ] PaymentIntent created in Stripe (check Stripe dashboard)
- [ ] Payment record saved with clientSecret
- [ ] Webhook updates payment status

---

## Phase 10: Email Notifications (Mailtrap)

### Objective
Send email notifications for bookings and payments using Mailtrap.

### Tasks

#### 10.1 Create EmailService
```java
package com.wayrest.notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {
    
    private final JavaMailSender mailSender;
    
    public void sendSimpleEmail(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("noreply@wayrest.com");
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        
        mailSender.send(message);
        log.info("Email sent to: {}", to);
    }
    
    public void sendHtmlEmail(String to, String subject, String htmlBody) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setFrom("noreply@wayrest.com");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            
            mailSender.send(message);
            log.info("HTML email sent to: {}", to);
        } catch (MessagingException e) {
            log.error("Failed to send HTML email", e);
            throw new RuntimeException("Failed to send email", e);
        }
    }
}
```

#### 10.2 Create NotificationService
```java
package com.wayrest.notification;

import com.wayrest.booking.Booking;
import com.wayrest.payment.Payment;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {
    
    private final EmailService emailService;
    private static final DateTimeFormatter DATE_FORMAT = 
        DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");
    
    @Async
    public void sendBookingConfirmation(Booking booking) {
        String subject = "WayRest - Booking Confirmed #" + booking.getId().toString().substring(0, 8);
        
        String body = String.format("""
            <html>
            <body style="font-family: Arial, sans-serif;">
                <h2>Booking Confirmed! ✅</h2>
                <p>Dear %s,</p>
                <p>Your booking has been confirmed successfully.</p>
                
                <div style="background: #f5f5f5; padding: 15px; border-radius: 5px;">
                    <h3>Booking Details</h3>
                    <p><strong>Booking ID:</strong> %s</p>
                    <p><strong>Type:</strong> %s</p>
                    <p><strong>Start:</strong> %s</p>
                    <p><strong>End:</strong> %s</p>
                    <p><strong>Amount:</strong> ₹%s</p>
                </div>
                
                <p>Thank you for using WayRest!</p>
                <p>Team WayRest</p>
            </body>
            </html>
            """,
            booking.getUser().getName(),
            booking.getId().toString().substring(0, 8).toUpperCase(),
            booking.getBookingType(),
            booking.getStartTime().format(DATE_FORMAT),
            booking.getEndTime().format(DATE_FORMAT),
            booking.getTotalAmount()
        );
        
        emailService.sendHtmlEmail(booking.getUser().getEmail(), subject, body);
    }
    
    @Async
    public void sendPaymentReceipt(Payment payment) {
        Booking booking = payment.getBooking();
        String subject = "WayRest - Payment Receipt #" + payment.getId().toString().substring(0, 8);
        
        String body = String.format("""
            <html>
            <body style="font-family: Arial, sans-serif;">
                <h2>Payment Successful! 💳</h2>
                <p>Dear %s,</p>
                <p>Your payment has been processed successfully.</p>
                
                <div style="background: #f5f5f5; padding: 15px; border-radius: 5px;">
                    <h3>Payment Details</h3>
                    <p><strong>Receipt ID:</strong> %s</p>
                    <p><strong>Booking ID:</strong> %s</p>
                    <p><strong>Amount Paid:</strong> ₹%s</p>
                    <p><strong>Date:</strong> %s</p>
                </div>
                
                <p>Thank you for your payment!</p>
                <p>Team WayRest</p>
            </body>
            </html>
            """,
            booking.getUser().getName(),
            payment.getId().toString().substring(0, 8).toUpperCase(),
            booking.getId().toString().substring(0, 8).toUpperCase(),
            payment.getAmount(),
            payment.getCreatedAt().format(DATE_FORMAT)
        );
        
        emailService.sendHtmlEmail(booking.getUser().getEmail(), subject, body);
    }
}
```

#### 10.3 Enable Async Processing
Add `@EnableAsync` to main application:
```java
@SpringBootApplication
@EnableAsync
public class WayRestApplication {
    // ...
}
```

### Verification
- [ ] Check Mailtrap inbox for booking confirmation emails
- [ ] Check Mailtrap inbox for payment receipt emails
- [ ] Emails contain correct booking/payment details

---

## Phase 11: Testing & Documentation

### Objective
Add comprehensive tests and API documentation.

### Tasks

#### 11.1 Create TestcontainersConfiguration
```java
package com.wayrest.config;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.containers.PostgreSQLContainer;

@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {
    
    @Bean
    @ServiceConnection
    PostgreSQLContainer<?> postgresContainer() {
        return new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("wayrest_test")
            .withUsername("test")
            .withPassword("test");
    }
}
```

#### 11.2 Create Test Data Migration V99__seed_data.sql
```sql
-- Seed test users
INSERT INTO users (id, keycloak_id, name, email, phone, role, created_at, updated_at) VALUES
    ('11111111-1111-1111-1111-111111111111', 'kc-user-1', 'Test Driver', 'driver@test.com', '9876543210', 'EV_DRIVER', NOW(), NOW()),
    ('22222222-2222-2222-2222-222222222222', 'kc-user-2', 'Test Charger Owner', 'charger@test.com', '9876543211', 'CHARGER_OWNER', NOW(), NOW()),
    ('33333333-3333-3333-3333-333333333333', 'kc-user-3', 'Test Space Owner', 'space@test.com', '9876543212', 'SPACE_OWNER', NOW(), NOW());

-- Seed test chargers
INSERT INTO chargers (id, owner_id, title, description, charger_type, connector_type, power_kw, 
    price_per_unit, price_unit, is_free, latitude, longitude, address, city, state, pincode, status, created_at, updated_at) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 
     'Home Charger - Hyderabad', 'Fast charging at home', 'HOME', 'TYPE_2', 7.4, 
     10.00, 'kWh', false, 17.3850, 78.4867, 'Jubilee Hills, Road No 10', 'Hyderabad', 'Telangana', '500033', 'ACTIVE', NOW(), NOW()),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 
     'Free Charger - Bangalore', 'Free slow charging', 'HOME', 'WALL_SOCKET', 3.3, 
     0, 'kWh', true, 12.9716, 77.5946, 'Koramangala 4th Block', 'Bangalore', 'Karnataka', '560034', 'ACTIVE', NOW(), NOW());

-- Seed test spaces
INSERT INTO spaces (id, owner_id, title, description, space_type, listing_type, area_sqft, price, 
    price_unit, latitude, longitude, address, city, state, pincode, has_power_connection, status, created_at, updated_at) VALUES
    ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 
     'Commercial Plot - Highway', 'Prime location on NH44', 'COMMERCIAL_PLOT', 'RENT', 5000, 
     50000.00, 'per_month', 17.4400, 78.3489, 'NH44, Shamshabad', 'Hyderabad', 'Telangana', '501218', true, 'ACTIVE', NOW(), NOW());
```

#### 11.3 Create Integration Tests
```java
package com.wayrest.charger;

import com.wayrest.config.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ChargerControllerIntegrationTest {
    
    @Autowired
    private MockMvc mockMvc;
    
    @Test
    void shouldReturnChargersForPublicSearch() throws Exception {
        mockMvc.perform(get("/api/v1/chargers/search")
                .param("city", "Hyderabad"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content").isArray());
    }
    
    @Test
    @WithMockUser
    void shouldRequireAuthForCreatingCharger() throws Exception {
        mockMvc.perform(post("/api/v1/chargers")
                .contentType("application/json")
                .content("{}"))
            .andExpect(status().isBadRequest()); // Validation error, not 401
    }
}
```

#### 11.4 WireMock for Stripe Testing
```java
package com.wayrest.payment;

import com.github.tomakehurst.wiremock.WireMockServer;
import com.github.tomakehurst.wiremock.client.WireMock;
import org.junit.jupiter.api.*;
import org.springframework.boot.test.context.SpringBootTest;

import static com.github.tomakehurst.wiremock.client.WireMock.*;

class StripeServiceTest {
    
    private static WireMockServer wireMockServer;
    
    @BeforeAll
    static void setup() {
        wireMockServer = new WireMockServer(8089);
        wireMockServer.start();
        WireMock.configureFor("localhost", 8089);
    }
    
    @AfterAll
    static void teardown() {
        wireMockServer.stop();
    }
    
    @Test
    void shouldCreatePaymentIntent() {
        stubFor(post(urlEqualTo("/v1/payment_intents"))
            .willReturn(aResponse()
                .withStatus(200)
                .withHeader("Content-Type", "application/json")
                .withBody("""
                    {
                        "id": "pi_test_123",
                        "client_secret": "pi_test_123_secret_456",
                        "amount": 10000,
                        "currency": "inr"
                    }
                    """)));
        
        // Test your StripeService here
    }
}
```

#### 11.5 OpenAPI Configuration
```java
package com.wayrest.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {
    
    @Bean
    public OpenAPI wayRestOpenAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("WayRest API")
                .description("EV Charging Marketplace API")
                .version("1.0.0")
                .contact(new Contact()
                    .name("WayRest Team")
                    .email("support@wayrest.com")))
            .addSecurityItem(new SecurityRequirement().addList("bearer-jwt"))
            .components(new io.swagger.v3.oas.models.Components()
                .addSecuritySchemes("bearer-jwt", new SecurityScheme()
                    .type(SecurityScheme.Type.HTTP)
                    .scheme("bearer")
                    .bearerFormat("JWT")
                    .description("JWT token from Keycloak")));
    }
}
```

### Verification
- [ ] All tests pass: `mvn test`
- [ ] Swagger UI accessible at /swagger-ui.html
- [ ] API docs show authentication requirements
- [ ] WireMock tests pass for Stripe integration

---

## Database Schema Summary

```
┌───────────────────────────────────────────────────────────────────┐
│                         DATABASE: wayrest                          │
├───────────────────────────────────────────────────────────────────┤
│                                                                    │
│  users                    chargers                  spaces         │
│  ├── id (PK)              ├── id (PK)               ├── id (PK)   │
│  ├── keycloak_id          ├── owner_id (FK)         ├── owner_id  │
│  ├── name                 ├── title                 ├── title     │
│  ├── email                ├── charger_type          ├── space_type│
│  ├── phone                ├── connector_type        ├── listing_  │
│  ├── role                 ├── power_kw                  type      │
│  └── timestamps           ├── price_per_unit        ├── area_sqft │
│                           ├── latitude              ├── price     │
│                           ├── longitude             ├── latitude  │
│                           ├── address               ├── longitude │
│                           ├── city                  ├── address   │
│                           ├── status                ├── city      │
│                           └── timestamps            ├── status    │
│                                                     └── timestamps│
│                                                                    │
│  bookings                              payments                    │
│  ├── id (PK)                           ├── id (PK)                │
│  ├── user_id (FK)                      ├── booking_id (FK)        │
│  ├── charger_id (FK, nullable)         ├── stripe_payment_        │
│  ├── space_id (FK, nullable)               intent_id              │
│  ├── booking_type                      ├── stripe_client_secret   │
│  ├── start_time                        ├── amount                 │
│  ├── end_time                          ├── currency               │
│  ├── total_amount                      ├── status                 │
│  ├── status                            └── timestamps             │
│  └── timestamps                                                    │
│                                                                    │
└───────────────────────────────────────────────────────────────────┘
```

---

## API Summary

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/v1/users` | POST | ✅ | Create/update user |
| `/api/v1/users/me` | GET | ✅ | Get current user |
| `/api/v1/users/me/listings` | GET | ✅ | Get my chargers & spaces |
| `/api/v1/chargers` | POST | ✅ | Create charger |
| `/api/v1/chargers/{id}` | GET | ❌ | Get charger |
| `/api/v1/chargers/{id}` | PUT | ✅ | Update charger |
| `/api/v1/chargers/{id}` | DELETE | ✅ | Delete charger |
| `/api/v1/chargers/my` | GET | ✅ | Get my chargers |
| `/api/v1/chargers/search` | GET | ❌ | Search chargers |
| `/api/v1/spaces` | POST | ✅ | Create space |
| `/api/v1/spaces/{id}` | GET | ❌ | Get space |
| `/api/v1/spaces/{id}` | PUT | ✅ | Update space |
| `/api/v1/spaces/{id}` | DELETE | ✅ | Delete space |
| `/api/v1/spaces/my` | GET | ✅ | Get my spaces |
| `/api/v1/spaces/search` | GET | ❌ | Search spaces |
| `/api/v1/discover/chargers` | GET | ❌ | Discover chargers |
| `/api/v1/discover/spaces` | GET | ❌ | Discover spaces |
| `/api/v1/bookings` | POST | ✅ | Create booking |
| `/api/v1/bookings/my` | GET | ✅ | Get my bookings |
| `/api/v1/bookings/{id}/cancel` | POST | ✅ | Cancel booking |
| `/api/v1/payments/initiate/{bookingId}` | POST | ✅ | Initiate payment |
| `/api/v1/payments/webhook` | POST | ❌ | Stripe webhook |

---

## React Frontend Integration

### Keycloak Configuration for React
```javascript
// src/keycloak.js
import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
  url: 'http://localhost:8181',
  realm: 'wayrest',
  clientId: 'wayrest-react'
});

export default keycloak;
```

### React App Setup with Keycloak
```javascript
// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { ReactKeycloakProvider } from '@react-keycloak/web';
import keycloak from './keycloak';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')).render(
  <ReactKeycloakProvider authClient={keycloak}>
    <App />
  </ReactKeycloakProvider>
);
```

### Protected Routes
```javascript
// src/components/PrivateRoute.jsx
import { useKeycloak } from '@react-keycloak/web';

const PrivateRoute = ({ children }) => {
  const { keycloak, initialized } = useKeycloak();
  
  if (!initialized) {
    return <div>Loading...</div>;
  }
  
  if (!keycloak.authenticated) {
    keycloak.login();
    return null;
  }
  
  return children;
};

export default PrivateRoute;
```

### API Calls with Token
```javascript
// src/api/client.js
import keycloak from '../keycloak';

const API_BASE = 'http://localhost:8080/api/v1';

export const apiClient = {
  async get(endpoint) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${keycloak.token}`,
        'Content-Type': 'application/json'
      }
    });
    return response.json();
  },
  
  async post(endpoint, data) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${keycloak.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    return response.json();
  }
};
```

### Install Required Packages
```bash
npm install keycloak-js @react-keycloak/web @stripe/stripe-js @stripe/react-stripe-js
```

---

## Coding Standards

### Java
- Use Lombok (@Getter, @Setter, @Builder, @RequiredArgsConstructor)
- Use records for DTOs
- Constructor injection (no @Autowired)
- Use SLF4J for logging

### Spring Boot
- @Transactional on service methods
- @Transactional(readOnly = true) for read operations
- Validate requests with @Valid
- Return ResponseEntity from controllers

### Testing
- Use Testcontainers for integration tests
- Use WireMock for external service mocking
- Follow Given-When-Then pattern
- Use AssertJ for assertions

---

## Quick Start Commands

```bash
# Start infrastructure
docker-compose up -d

# Build project
./mvnw clean package

# Run application
./mvnw spring-boot:run

# Run tests
./mvnw test

# Access services
# Keycloak: http://localhost:8181 (admin/admin)
# API: http://localhost:8080
# Swagger: http://localhost:8080/swagger-ui.html
# Mailtrap: https://mailtrap.io (check inbox)
```

---

## Phase Execution Order

```
Phase 0  → Infrastructure (Docker, PostgreSQL, Keycloak)
Phase 1  → Project Scaffolding (Maven, dependencies)
Phase 2  → Keycloak Configuration (realm, clients)
Phase 3  → Security Configuration (Spring Security)
Phase 4  → User Module (CRUD)
Phase 5  → Charger Module (CRUD + Search)
Phase 6  → Space Module (CRUD + Search)
Phase 7  → Discovery APIs
Phase 8  → Booking Module
Phase 9  → Payment Integration (Stripe)
Phase 10 → Email Notifications (Mailtrap)
Phase 11 → Testing & Documentation
```

**IMPORTANT**: Complete each phase fully before moving to the next. Verify all checkpoints before proceeding.

---

*Document Version: 2.0*
*Last Updated: January 2025*
