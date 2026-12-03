# Milestone M2 — Working Client/Server Prototype (Teaching Week 08)

**Subject:** Networking Issues in Mobile Systems (`NIMB2026`)  
**Project:** Project A — Mobile Currency Exchange System (**KIYU NBP**)  
**Authors:** Stoychev Kirilo, Rahimov Yusif  
**Supervisor:** Marcin Kacprowicz (UV)  
**Git Repository:** `https://github.com/rhmvvCYB3R/mobile-currency-exchange` *(verify submission commit via `git rev-parse --short HEAD`)*

---

## 1. M2 Checkpoint Coverage
Milestone M2 demonstrates a runnable **mobile client + Spring Boot web service + PostgreSQL database** connected end-to-end with authentication, representative read/write paths, and an explicit external-data boundary (live NBP API + mocked `NbpApiClient` test substitute).

| M2 Requirement | Implemented Evidence | Source Path |
|---|---|---|
| **Runnable Mobile Client** | Expo TypeScript client (`AuthScreen`, `WalletScreen`, `RatesScreen`, `ExchangeScreen`, `TransactionsScreen`, `InfoScreen`) | [../../mobile/App.tsx](../../mobile/App.tsx) |
| **Runnable Web Service** | Spring Boot 3.4 REST API with controllers, services, exception handler | [../../backend/src/main/java/com/currencyexchange/](../../backend/src/main/java/com/currencyexchange/) |
| **Database Connection & Schema** | PostgreSQL 16/17 via Docker/Podman + Flyway migration `V1__init_schema.sql` (`ddl-auto: validate`) | [../../backend/src/main/resources/db/migration/V1__init_schema.sql](../../backend/src/main/resources/db/migration/V1__init_schema.sql) |
| **Authentication Path** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` with `BCrypt` & JWT filter | [../../backend/src/main/java/com/currencyexchange/security/SecurityConfig.java](../../backend/src/main/java/com/currencyexchange/security/SecurityConfig.java) |
| **Representative Read** | `GET /api/rates/current`, `GET /api/wallets`, `GET /api/transactions` | [../../backend/src/main/java/com/currencyexchange/controller/RateController.java](../../backend/src/main/java/com/currencyexchange/controller/RateController.java) |
| **Representative Write** | `POST /api/wallets/top-up` (simulated `PLN` funding) & `POST /api/exchange/buy` | [../../backend/src/main/java/com/currencyexchange/controller/WalletController.java](../../backend/src/main/java/com/currencyexchange/controller/WalletController.java) |
| **External Data Boundary & Test Substitute** | `NbpApiClient` (`https://api.nbp.pl/api`) in production; `@MockitoBean NbpApiClient` in automated integration tests | [../../backend/src/main/java/com/currencyexchange/nbp/NbpApiClient.java](../../backend/src/main/java/com/currencyexchange/nbp/NbpApiClient.java) |

---

## 2. Reproducible Setup & Verification (M2)

### A. Start Database & Backend
```bash
docker compose up -d
cd backend
./mvnw spring-boot:run
```
*(Without Docker, `./mvnw spring-boot:run -Dspring-boot.run.profiles=local` runs against H2 in PostgreSQL compatibility mode.)*

### B. Start Mobile Client
```bash
cd mobile
npm install
npx expo start
```

### C. Observed Automated Verification
- **Backend (`cd backend && ./mvnw test`):** `Tests run: 3, Failures: 0, Errors: 0, Skipped: 0` — verifies registration, duplicate email rejection (`409`), JWT protection (`401`), simulated top-up, live/mocked NBP rate retrieval, buy/sell execution, and transaction listing.
- **Mobile (`cd mobile && npm run typecheck && npm test`):** `tsc --noEmit` (0 errors) and `5/5` Jest unit tests passed.
