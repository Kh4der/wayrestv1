# WayRest Build Guide - Part 4: User Module

> **Navigation**: Part 4 of 10 | Prev: PART_03_KEYCLOAK.md | Next: PART_05_CHARGER_MODULE.md

---

## Phase 4: User Module

### Objective
Implement user management synced with Keycloak.

### 4.1 Create Database Migration

**src/main/resources/db/migration/V1__create_users_table.sql**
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

### 4.2 Create UserRole Enum

**src/main/java/com/wayrest/user/UserRole.java**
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

### 4.3 Create User Entity

**src/main/java/com/wayrest/user/User.java**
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

### 4.4 Create User DTOs

**src/main/java/com/wayrest/user/dto/UserRequest.java**
```java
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
```

**src/main/java/com/wayrest/user/dto/UserResponse.java**
```java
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
```

**src/main/java/com/wayrest/user/dto/UserListingsResponse.java**
```java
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

### 4.5 Create User Exception

**src/main/java/com/wayrest/user/exception/UserNotFoundException.java**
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

### 4.6 Create UserRepository

**src/main/java/com/wayrest/user/UserRepository.java**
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

### 4.7 Create UserService

**src/main/java/com/wayrest/user/UserService.java**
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
    
    @Transactional(readOnly = true)
    public User getCurrentUserEntity() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        return userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));
    }
    
    @Transactional
    public UserResponse updateUser(UserRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User user = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));
        
        user.setName(request.name());
        user.setPhone(request.phone());
        if (request.role() != null) {
            user.setRole(request.role());
        }
        
        User savedUser = userRepository.save(user);
        log.info("User updated: {}", savedUser.getEmail());
        return toResponse(savedUser);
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

### 4.8 Create UserController

**src/main/java/com/wayrest/user/UserController.java**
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
    
    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateCurrentUser(@Valid @RequestBody UserRequest request) {
        return ResponseEntity.ok(userService.updateUser(request));
    }
    
    @DeleteMapping("/me")
    public ResponseEntity<Void> deleteCurrentUser() {
        userService.deleteCurrentUser();
        return ResponseEntity.noContent().build();
    }
}
```

### Phase 4 Verification
- [ ] Flyway migration runs successfully
- [ ] `users` table created in PostgreSQL
- [ ] POST /api/v1/users creates user with valid JWT token
- [ ] GET /api/v1/users/me returns current user
- [ ] Validation errors return proper ErrorResponse

### Test API Calls

```bash
# Get token first
TOKEN=$(curl -s -X POST "http://localhost:8181/realms/wayrest/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=password&client_id=wayrest-react&username=testuser@wayrest.com&password=password123" \
  | jq -r '.access_token')

# Create user
curl -X POST "http://localhost:8080/api/v1/users" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Test User", "email": "testuser@wayrest.com", "phone": "9876543210", "role": "EV_DRIVER"}'

# Get current user
curl -X GET "http://localhost:8080/api/v1/users/me" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Next Steps
Proceed to **PART_05_CHARGER_MODULE.md** for Phase 5: Charger Module Implementation.
