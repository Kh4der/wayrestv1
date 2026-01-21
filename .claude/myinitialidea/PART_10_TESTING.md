# WayRest Build Guide - Part 10: Testing & React Integration

> **Navigation**: Part 10 of 10 | Prev: PART_09_EMAIL.md

---

## Phase 11: Testing & Documentation

### 11.1 Create Seed Data Migration

**src/main/resources/db/migration/V99__seed_data.sql**
```sql
-- Seed test users
INSERT INTO users (id, keycloak_id, name, email, phone, role, created_at, updated_at) VALUES
    ('11111111-1111-1111-1111-111111111111', 'kc-user-1', 'Test Driver', 'driver@test.com', '9876543210', 'EV_DRIVER', NOW(), NOW()),
    ('22222222-2222-2222-2222-222222222222', 'kc-user-2', 'Charger Owner', 'charger@test.com', '9876543211', 'CHARGER_OWNER', NOW(), NOW()),
    ('33333333-3333-3333-3333-333333333333', 'kc-user-3', 'Space Owner', 'space@test.com', '9876543212', 'SPACE_OWNER', NOW(), NOW());

-- Seed test chargers
INSERT INTO chargers (id, owner_id, title, description, charger_type, connector_type, power_kw, 
    price_per_unit, price_unit, is_free, latitude, longitude, address, city, state, pincode, status) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 
     'Home Charger Hyderabad', 'Fast charging', 'HOME', 'TYPE_2', 7.4, 
     10.00, 'kWh', false, 17.3850, 78.4867, 'Jubilee Hills', 'Hyderabad', 'Telangana', '500033', 'ACTIVE'),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 
     'Free Charger Bangalore', 'Free slow charging', 'HOME', 'WALL_SOCKET', 3.3, 
     0, 'kWh', true, 12.9716, 77.5946, 'Koramangala', 'Bangalore', 'Karnataka', '560034', 'ACTIVE');

-- Seed test spaces
INSERT INTO spaces (id, owner_id, title, description, space_type, listing_type, area_sqft, price, 
    price_unit, latitude, longitude, address, city, state, pincode, has_power_connection, status) VALUES
    ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 
     'Highway Plot NH44', 'Prime location', 'COMMERCIAL_PLOT', 'RENT', 5000, 
     50000.00, 'per_month', 17.4400, 78.3489, 'NH44 Shamshabad', 'Hyderabad', 'Telangana', '501218', true, 'ACTIVE');
```

### 11.2 Create Testcontainers Configuration

**src/test/java/com/wayrest/config/TestcontainersConfiguration.java**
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

### 11.3 Create Base Integration Test

**src/test/java/com/wayrest/BaseIntegrationTest.java**
```java
package com.wayrest;

import com.wayrest.config.TestcontainersConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
public abstract class BaseIntegrationTest {
}
```

### 11.4 Create Charger Controller Test

**src/test/java/com/wayrest/charger/ChargerControllerTest.java**
```java
package com.wayrest.charger;

import com.wayrest.BaseIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ChargerControllerTest extends BaseIntegrationTest {
    
    @Autowired
    private MockMvc mockMvc;
    
    @Test
    void searchChargers_shouldReturnResults() throws Exception {
        mockMvc.perform(get("/api/v1/chargers/search")
                .param("city", "Hyderabad"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content").isArray());
    }
    
    @Test
    void searchChargers_withoutAuth_shouldWork() throws Exception {
        mockMvc.perform(get("/api/v1/chargers/search"))
            .andExpect(status().isOk());
    }
    
    @Test
    void createCharger_withoutAuth_shouldReturn401() throws Exception {
        mockMvc.perform(post("/api/v1/chargers")
                .contentType("application/json")
                .content("{}"))
            .andExpect(status().isUnauthorized());
    }
}
```

### 11.5 Create OpenAPI Configuration

**src/main/java/com/wayrest/common/config/OpenApiConfig.java**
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

---

## React Frontend Integration

### Install Dependencies

```bash
npm install keycloak-js @react-keycloak/web @stripe/stripe-js @stripe/react-stripe-js axios
```

### Keycloak Configuration

**src/keycloak.js**
```javascript
import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
  url: 'http://localhost:8181',
  realm: 'wayrest',
  clientId: 'wayrest-react'
});

export default keycloak;
```

### App Setup with Keycloak

**src/main.jsx**
```javascript
import React from 'react';
import ReactDOM from 'react-dom/client';
import { ReactKeycloakProvider } from '@react-keycloak/web';
import keycloak from './keycloak';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <ReactKeycloakProvider 
    authClient={keycloak}
    initOptions={{ onLoad: 'check-sso', checkLoginIframe: false }}
  >
    <App />
  </ReactKeycloakProvider>
);
```

### API Client

**src/api/client.js**
```javascript
import axios from 'axios';
import keycloak from '../keycloak';

const API_BASE = 'http://localhost:8080/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

apiClient.interceptors.request.use(config => {
  if (keycloak.token) {
    config.headers.Authorization = `Bearer ${keycloak.token}`;
  }
  return config;
});

export const chargerApi = {
  search: (params) => apiClient.get('/chargers/search', { params }),
  getById: (id) => apiClient.get(`/chargers/${id}`),
  getMy: () => apiClient.get('/chargers/my'),
  create: (data) => apiClient.post('/chargers', data),
  update: (id, data) => apiClient.put(`/chargers/${id}`, data),
  delete: (id) => apiClient.delete(`/chargers/${id}`)
};

export const spaceApi = {
  search: (params) => apiClient.get('/spaces/search', { params }),
  getById: (id) => apiClient.get(`/spaces/${id}`),
  getMy: () => apiClient.get('/spaces/my'),
  create: (data) => apiClient.post('/spaces', data)
};

export const bookingApi = {
  create: (data) => apiClient.post('/bookings', data),
  getMy: () => apiClient.get('/bookings/my'),
  cancel: (id) => apiClient.post(`/bookings/${id}/cancel`)
};

export const paymentApi = {
  initiate: (bookingId) => apiClient.post(`/payments/initiate/${bookingId}`),
  getStatus: (paymentId) => apiClient.get(`/payments/${paymentId}/status`)
};

export default apiClient;
```

### Protected Route Component

**src/components/PrivateRoute.jsx**
```javascript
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

### Stripe Payment Component

**src/components/PaymentForm.jsx**
```javascript
import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { paymentApi } from '../api/client';

const stripePromise = loadStripe('pk_test_your_publishable_key');

function CheckoutForm({ clientSecret, onSuccess }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.origin + '/bookings' }
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      onSuccess?.();
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      {error && <div className="text-red-500 mt-2">{error}</div>}
      <button 
        type="submit" 
        disabled={!stripe || loading}
        className="mt-4 w-full bg-green-500 text-white py-2 rounded"
      >
        {loading ? 'Processing...' : 'Pay Now'}
      </button>
    </form>
  );
}

export default function PaymentForm({ bookingId, onSuccess }) {
  const [clientSecret, setClientSecret] = useState(null);

  const initiatePayment = async () => {
    const { data } = await paymentApi.initiate(bookingId);
    setClientSecret(data.clientSecret);
  };

  if (!clientSecret) {
    return (
      <button onClick={initiatePayment} className="bg-blue-500 text-white px-4 py-2 rounded">
        Proceed to Payment
      </button>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <CheckoutForm clientSecret={clientSecret} onSuccess={onSuccess} />
    </Elements>
  );
}
```

---

## API Summary

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/v1/users` | POST | ✅ | Create/update user |
| `/api/v1/users/me` | GET | ✅ | Get current user |
| `/api/v1/users/me/listings` | GET | ✅ | Get my listings |
| `/api/v1/chargers` | POST | ✅ | Create charger |
| `/api/v1/chargers/{id}` | GET | ❌ | Get charger |
| `/api/v1/chargers/{id}` | PUT | ✅ | Update charger |
| `/api/v1/chargers/{id}` | DELETE | ✅ | Delete charger |
| `/api/v1/chargers/my` | GET | ✅ | Get my chargers |
| `/api/v1/chargers/search` | GET | ❌ | Search chargers |
| `/api/v1/spaces` | POST | ✅ | Create space |
| `/api/v1/spaces/{id}` | GET | ❌ | Get space |
| `/api/v1/spaces/search` | GET | ❌ | Search spaces |
| `/api/v1/discover/chargers` | GET | ❌ | Discover chargers |
| `/api/v1/discover/spaces` | GET | ❌ | Discover spaces |
| `/api/v1/bookings` | POST | ✅ | Create booking |
| `/api/v1/bookings/my` | GET | ✅ | Get my bookings |
| `/api/v1/bookings/{id}/cancel` | POST | ✅ | Cancel booking |
| `/api/v1/payments/initiate/{bookingId}` | POST | ✅ | Initiate payment |
| `/api/v1/payments/webhook` | POST | ❌ | Stripe webhook |

---

## Quick Start Commands

```bash
# Start infrastructure
docker-compose up -d

# Build and run
./mvnw clean package -DskipTests
./mvnw spring-boot:run

# Run tests
./mvnw test

# Access
# Keycloak: http://localhost:8181 (admin/admin)
# API: http://localhost:8080
# Swagger: http://localhost:8080/swagger-ui.html
```

---

## Coding Standards Summary

- Use Lombok (@Getter, @Setter, @Builder, @RequiredArgsConstructor)
- Use records for DTOs
- Constructor injection (no @Autowired)
- @Transactional on service methods
- @Transactional(readOnly = true) for reads
- SLF4J for logging
- Flyway for migrations
- Bean Validation on request DTOs

---

## Phase 11 Verification
- [ ] All tests pass: `mvn test`
- [ ] Swagger UI at /swagger-ui.html
- [ ] Seed data loaded correctly
- [ ] React app connects to Keycloak
- [ ] React app can make authenticated API calls

---

*Build Guide Complete! Follow phases sequentially for best results.*
