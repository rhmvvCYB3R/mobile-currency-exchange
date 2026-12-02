# Mobile Currency Exchange System

## Project Overview
This repository contains the source code and documentation for **Project A: Mobile Currency Exchange System**, developed over 15 laboratory sessions.

The system allows users to register, log in, top up their accounts using simulated virtual funds, view current and historical exchange rates from the National Bank of Poland (NBP) API, buy and sell currencies, and track their wallet balances and transaction history. The mobile interface defaults to **English** and includes full **Polish (`PL`) localization**.

### Team Members
* **Stoychev Kirilo**
* **Rahimov Yusif**

---

## Architecture & Repository Structure
The project follows a client-server architecture with authoritative backend validation and persistent relational storage:

```text
mobile-currency-exchange/
├── docs/              # Conceptual design document, architecture diagrams, and DB schema
├── backend/           # Spring Boot RESTful web service (Java 21, Maven Wrapper)
├── mobile/            # React Native mobile client application (TypeScript / Expo)
├── docker-compose.yml # PostgreSQL 16 database container configuration
├── .env.example       # Environment variable reference
└── README.md          # Project setup, architecture overview, and demonstration instructions
```

### Documentation
* [Conceptual Design Document](docs/conceptual-design.md)
* [System Architecture & API Contract](docs/architecture.md)
* [Database Schema & ERD](docs/database-schema.md) and [schema.sql](docs/schema.sql)

---

## Chosen Technologies
* **Mobile Client:** React Native (TypeScript / Expo) with English (`EN`) and Polish (`PL`) localization
* **Web Service (Backend):** Java 21 / Spring Boot 3.4 (Spring Web, Spring Security, Spring Data JPA, Flyway)
* **Database:** PostgreSQL 16 (via Docker Compose; optional local H2 file profile included for quick testing)
* **External API:** National Bank of Poland (NBP) Web API (`https://api.nbp.pl/api`)

---

## Key System Features
* **User Authentication:** JWT-based registration and login via Spring Security (`BCrypt` password hashing).
* **Simulated Funding:** Virtual PLN balance top-ups explicitly labeled as simulated (`is_simulated = true`).
* **Live & Historical Rates:** Backend integration with NBP Table A (`mid`), Table C (`bid`/`ask`), and historical series (7D / 30D / 90D), cached in PostgreSQL with stale-fallback support.
* **Currency Exchange:** Authoritative server-side balance validation, pessimistic row locking (`SELECT ... FOR UPDATE`), and atomic (`@Transactional`) buy/sell operations.
* **Resilience to Unreliable Connectivity:** Local rate/wallet caching (`AsyncStorage`), offline status detection (`NetInfo`), explicit request timeouts (`AbortController` / `RestClient`), and `Idempotency-Key` protection with safe client retry.
* **Bilingual Localization:** Instant in-app switching between English (`EN`, default) and Polish (`PL`).

---

## Getting Started (Local Setup)

### Prerequisites
* Docker & Docker Compose (for PostgreSQL)
* Java 21+ (Maven is provided via the included `./mvnw` wrapper)
* Node.js 18+ & npm

### 1. Start PostgreSQL Database
From the repository root, start the database container:
```bash
docker compose up -d
```

### 2. Start Spring Boot Backend
Navigate to the backend folder and run the server (Flyway automatically applies database migrations on startup):
```bash
cd backend
./mvnw spring-boot:run
```
*The API will be available at `http://localhost:8080`.*

*(Optional without Docker: run `./mvnw spring-boot:run -Dspring-boot.run.profiles=local` to use a local file-backed H2 database in PostgreSQL compatibility mode.)*

### 3. Start React Native Mobile Client
Open a new terminal, navigate to the mobile folder, install dependencies, and start the app:
```bash
cd mobile
npm install
npx expo start
```
*Press `a` to open in an Android emulator, `i` for iOS simulator, `w` for web, or scan the QR code with the Expo Go app (ensure your phone and PC are on the same Wi-Fi network and update the Server URL inside the app's Auth/Settings screen to your PC's local IP).*

---

## Running Automated Tests

### Backend Integration Tests
```bash
cd backend
./mvnw test
```

### Mobile Typecheck & Unit Tests
```bash
cd mobile
npm run typecheck
npm test
```

---

## Demonstration Guide
1. Start PostgreSQL (`docker compose up -d`) and the Spring Boot backend (`./mvnw spring-boot:run`).
2. Launch the React Native mobile app (`npx expo start`).
3. Register a new user account and sign in (optionally switch between `EN` and `PL` in the header).
4. Add simulated virtual funds (e.g., `1000.00 PLN`) to the wallet and verify the **SIMULATED VIRTUAL FUNDS** badge.
5. View live NBP exchange rates (e.g., `EUR`, `USD`, `GBP`) and tap a currency to inspect its 7D/30D/90D historical chart.
6. Execute a currency purchase (e.g., buy `100 EUR` using `PLN`) and a sale, then verify updated wallet balances and transaction history.
7. Enable Airplane Mode / disconnect network to demonstrate cached rates, the offline UI banner, and safe retry handling with `Idempotency-Key` without duplicate charges.
