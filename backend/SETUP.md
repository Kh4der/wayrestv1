# WayRest Backend Setup Guide

## Quick Start

### 1. Start Infrastructure (PostgreSQL + Keycloak)

```bash
cd wayrest-backend
docker-compose up -d
```

Wait ~30 seconds for Keycloak to fully initialize.

### 2. Start Backend

```bash
cd wayrest-backend
./mvnw spring-boot:run
```

Backend runs on: http://localhost:8081

### 3. Start Frontend

```bash
cd wayrest-app  # (parent folder)
npm install     # (first time only)
npm run dev
```

Frontend runs on: http://localhost:5173

---

## Credentials

### PostgreSQL Database
| Field    | Value                                |
|----------|--------------------------------------|
| Host     | localhost                            |
| Port     | **5433** (not default 5432!)         |
| Database | wayrest                              |
| Username | wayrest                              |
| Password | wayrest                              |
| JDBC URL | `jdbc:postgresql://localhost:5433/wayrest` |

### Keycloak Admin Console
| Field    | Value                     |
|----------|---------------------------|
| URL      | http://localhost:8181     |
| Username | admin                     |
| Password | admin                     |
| Realm    | wayrest                   |

### Test Users (Pre-configured in Keycloak)

| Email                      | Password    | Role          |
|----------------------------|-------------|---------------|
| testuser@wayrest.com       | password123 | EV_DRIVER     |
| chargerowner@wayrest.com   | password123 | CHARGER_OWNER |
| spaceowner@wayrest.com     | password123 | SPACE_OWNER   |

### Keycloak Clients
| Client ID       | Type    | Secret                   |
|-----------------|---------|--------------------------|
| wayrest-backend | Private | wayrest-backend-secret   |
| wayrest-react   | Public  | N/A (PKCE flow)          |

---

## Port Configuration

| Service    | Port |
|------------|------|
| PostgreSQL | 5433 |
| Keycloak   | 8181 |
| Backend    | 8081 |
| Frontend   | 5173 |

---

## Docker Compose Services

### PostgreSQL Volume
Data is persisted in Docker volume: `docker_wayrest-postgres-data`

To check if volume exists:
```bash
docker volume ls | grep wayrest
```

### Keycloak Configuration
Realm configuration is auto-imported from:
`docker/keycloak/realms/wayrest-realm.json`

This includes:
- Realm settings
- Roles (EV_DRIVER, CHARGER_OWNER, SPACE_OWNER, etc.)
- Clients (wayrest-backend, wayrest-react)
- Test users

---

## Common Commands

### Stop all services
```bash
cd docker
docker-compose down
```

### Stop and remove data (fresh start)
```bash
cd docker
docker-compose down -v
```

### View logs
```bash
docker-compose logs -f postgres
docker-compose logs -f keycloak
```

### Restart just backend
```bash
# Find and kill the Java process
netstat -ano | findstr :8081
taskkill /PID <pid> /F

# Start again
./mvnw spring-boot:run
```

---

## Troubleshooting

### Port 8081 already in use
```bash
# Windows
netstat -ano | findstr :8081
taskkill /PID <PID> /F

# Then restart backend
```

### Database connection refused
1. Check if PostgreSQL container is running: `docker ps`
2. Verify port 5433 is correct in application.yml
3. Restart docker-compose if needed

### Keycloak 401 errors
1. Clear browser cookies/localStorage
2. Re-login to the application
3. Check if Keycloak container is healthy: `docker ps`

### Backend starts but API returns 500
Check if all required services are running:
- PostgreSQL on 5433
- Keycloak on 8181

---

## Application Configuration Files

### Backend Config
- `src/main/resources/application.yml` - Main config
- Active profile: `dev`

### Frontend Config
- `src/keycloak.js` - Keycloak client config
- `src/api/client.js` - API base URL (http://localhost:8081/api/v1)

---

## Data Persistence

### PostgreSQL Data
All database data is persisted in Docker volume `docker_wayrest-postgres-data`.
Data survives container restarts.

### Keycloak Users/Realm
Keycloak data persists in the container. On fresh install, realm is imported from JSON.

To preserve Keycloak changes, export the realm from admin console.