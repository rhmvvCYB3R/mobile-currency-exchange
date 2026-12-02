# Mobile Currency Exchange System

## Project Overview
This repository contains the source code and documentation for **Project A: Mobile Currency Exchange System**, developed over 15 laboratory sessions.

The system allows users to register, log in, top up their accounts using simulated virtual funds, view current and historical exchange rates from the National Bank of Poland (NBP) API, buy and sell currencies, and track their wallet balances and transaction history.

### Team Members
* **Stoychev Kirilo**
* **Rahimov Yusif**

---

## Architecture & Repository Structure
The project follows a client-server architecture with authoritative backend validation and persistent relational storage:

```text
mobile-currency-exchange/
├── docs/              # Conceptual design document, architecture diagrams, and DB schema
├── backend/           # Spring Boot RESTful web service
├── mobile/            # React Native mobile client application
├── docker-compose.yml # PostgreSQL database container configuration
└── README.md          # Project setup, architecture overview, and demonstration instructions
```

---

## Chosen Technologies
* **Mobile Client:** React Native (TypeScript / Expo)
* **Web Service (Backend):** Java / Spring Boot (Spring Web, Spring Security, Spring Data JPA)
* **Database:** PostgreSQL
* **External API:** National Bank of Poland (NBP) Web API (`https://nbp.pl`)

---

## Key System Features
* **User Authentication:** JWT-based registration and login via Spring Security.
* **Simulated Funding:** Virtual balance top-ups clearly labeled as simulated.
* **Live & Historical Rates:** Backend integration and caching of the official NBP API.
* **Currency Exchange:** Authoritative server-side balance validation and atomic (`@Transactional`) buy/sell operations.
* **Resilience to Unreliable Connectivity:** Local rate caching (`AsyncStorage`), offline status detection (`NetInfo`), request timeouts, and idempotency keys to prevent duplicate transactions on retry.

---

## Getting Started (Local Setup)

### Prerequisites
* Docker & Docker Compose (for PostgreSQL)
* Java 17+ & Maven (or use the included `./mvnw` wrapper)
* Node.js 18+ & npm/yarn

### 1. Start PostgreSQL Database
From the repository root, start the database container:
```bash
docker compose up -d
```

### 2. Start Spring Boot Backend
Navigate to the backend folder and run the server:
```bash
cd backend
./mvnw spring-boot:run
```
*The API will be available at `http://localhost:8080`.*

### 3. Start React Native Mobile Client
Open a new terminal, navigate to the mobile folder, install dependencies, and start the app:
```bash
cd mobile
npm install
npx expo start
```
*Press `a` to open in an Android emulator, `i` for iOS simulator, or scan the QR code with the Expo Go app (ensure your phone and PC are on the same Wi-Fi network and update the API base URL to your PC's local IP).*

---

## Demonstration Guide
1. Start PostgreSQL and the Spring Boot backend.
2. Launch the React Native mobile app.
3. Register a new user account and log in.
4. Add simulated virtual funds (e.g., `1000.00 PLN`) to the wallet.
5. View live and historical NBP exchange rates (e.g., `EUR`, `USD`, `GBP`).
6. Execute a currency purchase (e.g., buy `EUR` using `PLN`) and verify updated wallet balances and transaction history.
7. Enable Airplane Mode / disconnect network to demonstrate cached rates, offline UI banner, and safe retry handling without duplicate charges.
