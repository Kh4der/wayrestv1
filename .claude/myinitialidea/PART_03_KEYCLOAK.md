# WayRest Build Guide - Part 3: Keycloak & Security

> **Navigation**: Part 3 of 10 | Prev: PART_02_INFRASTRUCTURE.md | Next: PART_04_USER_MODULE.md

---

## Phase 2: Keycloak Configuration

### Objective
Configure Keycloak realm, clients (backend + React), and enable user registration.

### 2.1 Create Keycloak Realm Export File

**docker/keycloak/realms/wayrest-realm.json**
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
      { "name": "EV_DRIVER", "description": "EV Driver who books chargers" },
      { "name": "CHARGER_OWNER", "description": "Owner who lists personal charger" },
      { "name": "CPO", "description": "Charge Point Operator" },
      { "name": "SPACE_OWNER", "description": "Land/Space owner" },
      { "name": "INVESTOR", "description": "Investor looking for spaces" },
      { "name": "FLEET_OPERATOR", "description": "Fleet operator for bulk charging" },
      { "name": "RWA_ADMIN", "description": "Residential Welfare Association Admin" }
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
      "credentials": [{ "type": "password", "value": "password123", "temporary": false }],
      "realmRoles": ["EV_DRIVER"]
    },
    {
      "username": "chargerowner@wayrest.com",
      "email": "chargerowner@wayrest.com",
      "enabled": true,
      "emailVerified": true,
      "firstName": "Charger",
      "lastName": "Owner",
      "credentials": [{ "type": "password", "value": "password123", "temporary": false }],
      "realmRoles": ["CHARGER_OWNER"]
    }
  ]
}
```

### 2.2 Manual Keycloak Configuration (If JSON import fails)

**Step 1: Create Realm**
1. Open http://localhost:8181, login with admin/admin
2. Click dropdown "Keycloak" → "Create Realm"
3. Name: `wayrest`, Click Create

**Step 2: Enable User Registration**
1. Realm Settings → Login → Enable "User registration" → Save

**Step 3: Create Backend Client (wayrest-backend)**
1. Clients → Create client
2. Client ID: `wayrest-backend`
3. Client authentication: ON
4. Authentication flow: Select only "Service accounts roles"
5. Save, copy Client Secret from Credentials tab

**Step 4: Create React Client (wayrest-react)**
1. Clients → Create client
2. Client ID: `wayrest-react`
3. Client authentication: OFF (public client)
4. Authentication flow: Select only "Standard flow"
5. Valid redirect URIs: `http://localhost:5173/*`
6. Web origins: `*`
7. Save

**Step 5: Create Roles**
1. Realm roles → Create each: EV_DRIVER, CHARGER_OWNER, CPO, SPACE_OWNER, INVESTOR, FLEET_OPERATOR, RWA_ADMIN

### Phase 2 Verification
- [ ] Realm "wayrest" exists
- [ ] wayrest-backend client exists (confidential)
- [ ] wayrest-react client exists (public)
- [ ] User registration enabled
- [ ] Can register a new user at http://localhost:8181/realms/wayrest/account

---

## Phase 3: Security Configuration

### Objective
Configure Spring Security with OAuth2 Resource Server for JWT validation.

### 3.1 Create SecurityConfig

**src/main/java/com/wayrest/common/config/SecurityConfig.java**
```java
package com.wayrest.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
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

    private static final String[] PUBLIC_ENDPOINTS = {
        "/api/v1/discover/**",
        "/api/v1/chargers/search",
        "/api/v1/spaces/search",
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
                .requestMatchers(PUBLIC_ENDPOINTS).permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/chargers/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/spaces/**").permitAll()
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(new KeycloakJwtAuthenticationConverter()))
            )
            .build();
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

### 3.2 Create Keycloak JWT Converter

**src/main/java/com/wayrest/common/config/KeycloakJwtAuthenticationConverter.java**
```java
package com.wayrest.common.config;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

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

### 3.3 Create Security Utility

**src/main/java/com/wayrest/common/util/SecurityUtils.java**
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

### Phase 3 Verification
- [ ] Application starts without security errors
- [ ] Public endpoints (GET /api/v1/chargers/search) accessible without token
- [ ] Protected endpoints return 401 without token
- [ ] Can obtain token from Keycloak using test credentials

### Testing Token Acquisition

```bash
# Get token from Keycloak
curl -X POST "http://localhost:8181/realms/wayrest/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=password" \
  -d "client_id=wayrest-react" \
  -d "username=testuser@wayrest.com" \
  -d "password=password123"
```

---

## Next Steps
Proceed to **PART_04_USER_MODULE.md** for Phase 4: User Module Implementation.
