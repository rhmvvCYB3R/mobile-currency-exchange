# KIYU NBP — Mobile Currency Exchange System

<p align="center">
  <strong>Project A · University Team Project (15 Laboratory Sessions)</strong><br/>
  Authoritative Spring Boot REST Service · PostgreSQL Persistence · React Native (Expo) Client · Live NBP API · Offline Resilience
</p>

<p align="center">
  <strong>Live Demo:</strong> <a href="https://kiyu-exchanger.store"><strong>https://kiyu-exchanger.store</strong></a><br/>
  <sub><em>Note: The live link is self-hosted via Podman + Cloudflare Tunnel and works only when the server computer is powered on.</em></sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Mobile-React%20Native%20%2F%20Expo-0075EB?style=flat-square" alt="React Native Expo" />
  <img src="https://img.shields.io/badge/Backend-Spring%20Boot%203.4%20(Java%2021)-00A86B?style=flat-square" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL%2016%20%2B%20Flyway-336791?style=flat-square" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Rates-NBP%20Web%20API-14171F?style=flat-square" alt="NBP API" />
  <img src="https://img.shields.io/badge/i18n-English%20%7C%20Polski-5B21B6?style=flat-square" alt="EN PL" />
</p>

<p align="center">
  <img src="docs/media/showcase.png" alt="KIYU NBP Mobile App Showcase" width="100%" />
</p>

---

## Live Walkthrough & Screen Previews

<table>
  <tr>
    <td align="center" width="50%">
      <strong>Interactive Flow (GIF)</strong><br/><br/>
      <img src="docs/media/demo.gif" alt="KIYU NBP Animated Walkthrough" width="340" />
    </td>
    <td align="center" width="50%">
      <strong>Home & Virtual Card</strong><br/><br/>
      <img src="docs/media/home-phone.png" alt="Home and Virtual Card" width="340" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>Currency Exchange (Buy & Sell)</strong><br/><br/>
      <img src="docs/media/exchange-phone.png" alt="Currency Exchange Converter" width="340" />
    </td>
    <td align="center" width="50%">
      <strong>Project Info & Team</strong><br/><br/>
      <img src="docs/media/info-phone.png" alt="Project Info Tab" width="340" />
    </td>
  </tr>
</table>

---

## Project Overview

**KIYU NBP** is an integrated mobile currency exchange system built for **Project A: Mobile Currency Exchange System** across 15 laboratory sessions.

Users can register and sign in with JWT authentication, add **simulated virtual PLN funds** (explicitly labeled throughout the UI and database as simulated), browse current and historical exchange rates from the **National Bank of Poland (NBP) Web API**, buy and sell foreign currencies with **authoritative server-side validation**, inspect multi-currency wallet balances and transaction history, and continue operating safely under **unreliable mobile connectivity**.

The mobile client defaults to **English (`EN`)** and includes complete **Polish (`PL`) localization** switchable in real time.

### Team Members (Creators)
* **Stoychev Kirilo**
* **Rahimov Yusif**

> **Educational Simulation Notice:** All virtual cards, balances, and top-up operations are strictly simulated for educational demonstration. No real money or banking operations are processed.

---

## Instructor Requirements Compliance

| Requirement | Implementation & Verification |
|---|---|
| **Chosen Topic & Technologies in Git** | Recorded in [README.md](README.md) and [Conceptual Design](docs/conceptual-design.md) (`Project A`, React Native + Spring Boot + PostgreSQL). |
| **Registration & Login** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` with `BCrypt` password hashing and stateless JWT (`SecurityConfig`, `JwtService`). |
| **Simulated Account Funding** | `POST /api/wallets/top-up` credits virtual `PLN`, enforces limits, sets `is_simulated = true` in PostgreSQL, and displays explicit simulated labels in UI receipts and wallet cards. |
| **Current & Historical NBP Rates** | `GET /api/rates/current` (NBP Tables A & C) and `GET /api/rates/{currency}/history?days=7\|30\|90` with interactive SVG trend chart. |
| **Currency Buy & Sell Actions** | `POST /api/exchange/buy` (NBP `ask` rate) and `POST /api/exchange/sell` (NBP `bid` rate). Client never supplies rates; server validates balances atomically (`@Transactional` + `PESSIMISTIC_WRITE`). |
| **Wallet Balances & History** | `GET /api/wallets` and `GET /api/transactions` backed by PostgreSQL (`NUMERIC(19,4)` amounts, `NUMERIC(19,6)` rates). |
| **Unreliable Mobile Connectivity** | `NetInfo` offline detection + banner, `AsyncStorage` rate/wallet/transaction caching, `AbortController` 10s timeouts, `RestClient` NBP timeouts + PostgreSQL `exchange_rates_cache` fallback (`stale: true`), and `Idempotency-Key` deduplication with safe client retry. |
| **Reproducible Startup & Automated Tests** | Docker Compose (`docker-compose.yml`), Flyway migrations (`V1__init_schema.sql`), backend integration suite (`./mvnw test`), mobile typecheck & Jest tests (`npm run typecheck && npm test`). |

---

## System Architecture

```mermaid
flowchart LR
    Mobile["React Native Mobile App (Expo / TypeScript)"]
    Net["NetInfo + AsyncStorage Cache"]
    API["Spring Boot REST Service (Java 21)"]
    Auth["Spring Security + JWT"]
    DB[("PostgreSQL 16 + Flyway")]
    NBP["National Bank of Poland API (api.nbp.pl)"]

    Mobile --- Net
    Mobile -- "REST/JSON + Bearer JWT + Idempotency-Key" --> Auth
    Auth --> API
    API -- "@Transactional + FOR UPDATE Locks" --> DB
    API -- "RestClient (Timeouts + DB Cache Fallback)" --> NBP
```

### Repository Structure
```text
mobile-currency-exchange/
├── milestones/               # Course milestone deliverables structured for Moodle submission
│   ├── m1/                   # Week 04: M1_Design_Report.pdf, editable .mmd UML/ERD, API & failure scenarios
│   ├── m2/                   # Week 08: M2_Prototype_Report.pdf/.md (prototype, DB, auth, NBP substitute)
│   ├── m3/                   # Week 13: M3_Resilience_Report.pdf/.md + reproducible verify-resilience.sh
│   └── m4/                   # Week 15: M4_Final_Report.pdf, User_Manual.pdf, Presentation.pdf/.html, Demo Checklist
├── docs/
│   ├── conceptual-design.md  # Part 1: Conceptual Design (template filled for Marcin Kacprowicz)
│   ├── final-report.md       # Lab 15 / M4 Final Report + live DB/network recovery evidence
│   ├── user-manual.md        # Short User Manual (PWA, mobile, offline & safe retry)
│   ├── presentation.md       # M4 Slide Deck outline (plus interactive presentation.html)
│   ├── architecture.md       # Component & idempotent trade sequence diagrams, API contract
│   ├── database-schema.md    # Entity-Relationship diagram & precision rules
│   ├── schema.sql            # PostgreSQL reference DDL
│   └── media/                # Smartphone mockups, showcase banner & animated demo GIF
├── backend/                  # Spring Boot 3.4 REST service (Java 21, Maven Wrapper)
├── mobile/                   # React Native Expo TypeScript app (EN / PL localized)
├── docker-compose.yml        # PostgreSQL 16 container configuration
├── .env.example              # Environment variable template
└── README.md                 # Project overview, compliance, setup & demonstration guide
```

### Course Milestones (`milestones/m1` – `m4`)
* **M1 (Week 04 — Analysis & Design):** [M1_Design_Report.pdf](milestones/m1/M1_Design_Report.pdf), [Editable UML/ERD Diagrams](milestones/m1/diagrams/), [API Contract](milestones/m1/api-contract.md), [Network-Failure Scenarios](milestones/m1/network-failure-scenarios.md)
* **M2 (Week 08 — Prototype):** [M2_Prototype_Report.pdf](milestones/m2/M2_Prototype_Report.pdf) / [Markdown](milestones/m2/M2_Prototype_Report.md)
* **M3 (Week 13 — Network Resilience):** [M3_Resilience_Report.pdf](milestones/m3/M3_Resilience_Report.pdf) / [Markdown](milestones/m3/M3_Resilience_Report.md), [verify-resilience.sh](milestones/m3/verify-resilience.sh)
* **M4 (Week 15 — Final System):** [M4_Final_Report.pdf](milestones/m4/M4_Final_Report.pdf), [User_Manual.pdf](milestones/m4/User_Manual.pdf), [Presentation.pdf](milestones/m4/Presentation.pdf) / [Interactive HTML](milestones/m4/Presentation.html), [Live_Demo_Checklist.md](milestones/m4/Live_Demo_Checklist.md)

### Source Documentation Links
* [Conceptual Design (Part 1)](docs/conceptual-design.md)
* [Final Report & Recovery Evidence (M4)](docs/final-report.md)
* [Short User Manual](docs/user-manual.md)
* [Presentation Outline](docs/presentation.md) & [Interactive HTML Slides](docs/presentation.html)
* [System Architecture](docs/architecture.md) & [Database Schema](docs/database-schema.md)

---

## Chosen Technologies

| Layer | Technology | Purpose |
|---|---|---|
| **Mobile Client** | React Native, TypeScript, Expo SDK 52 | Revolut-inspired mobile UI, virtual card, SVG charts, EN/PL i18n, `NetInfo`, `AsyncStorage` |
| **Web Service** | Java 21, Spring Boot 3.4, Spring Security, Spring Data JPA | Authoritative validation, JWT auth, transactional exchange engine, idempotency store |
| **Database** | PostgreSQL 16, Flyway | Relational persistence (`users`, `wallets`, `transactions`, `exchange_rates_cache`, `idempotency_records`) |
| **External API** | National Bank of Poland (`https://api.nbp.pl/api`) | Official Table A (`mid`), Table C (`bid`/`ask`), and historical rate series |

---

## Getting Started (Reproducible Local Setup)

### Prerequisites
* **Docker & Docker Compose** (or **Podman**) for PostgreSQL 16
* **Java 21+** (Maven is bundled via `./mvnw`)
* **Node.js 18+** & **npm**

### 1. Start PostgreSQL Database
From the repository root:
```bash
docker compose up -d
```
*(Alternatively with Podman: `podman run -d --name mce-postgres -e POSTGRES_DB=currency_exchange -e POSTGRES_USER=mce_user -e POSTGRES_PASSWORD=mce_password -p 5432:5432 docker.io/library/postgres:17`)*

### 2. Start Spring Boot Backend
Flyway automatically creates all tables (`V1__init_schema.sql`) on startup:
```bash
cd backend
./mvnw spring-boot:run
```
*API base URL: `http://localhost:8080` (health check: `GET http://localhost:8080/api/health`).*

*(Quick fallback without Docker/PostgreSQL: `./mvnw spring-boot:run -Dspring-boot.run.profiles=local` runs against a local H2 database in PostgreSQL compatibility mode.)*

### 3. Start React Native Mobile Client
In a new terminal:
```bash
cd mobile
npm install
npx expo start
```
* Press **`w`** to open the web preview (`http://localhost:8081`), **`a`** for Android emulator, **`i`** for iOS simulator, or scan the QR code in **Expo Go**.
* On a physical phone via Expo Go, open **Server URL** on the Auth/Info screen and set your computer's LAN IP (e.g. `http://192.168.1.50:8080`).

### 4. Full-Stack Podman + Global HTTPS Preview (`cloudflared`)
To build and run the entire stack (`postgres`, `backend`, `web` Nginx reverse proxy, and a free `*.trycloudflare.com` or named `CLOUDFLARE_TUNNEL_TOKEN` HTTPS tunnel) inside Podman:
```bash
./scripts/podman-tunnel.sh
```
Or with Compose (`docker compose -f compose.full.yml up -d --build`). The Nginx proxy serves the web client on `http://localhost:8090` and forwards `/api/*` to the Spring Boot backend, while `cloudflared` exposes everything over a public HTTPS URL.

---

## Install on iOS & Android (Phone App)

### Option A — Install directly from `https://kiyu-exchanger.store` (PWA)
The hosted web app includes a Web App Manifest (`manifest.json`), Service Worker (`sw.js`), and native-style icons so it installs straight onto a phone's Home Screen in standalone full-screen mode:
* **iOS (Safari):** Open `https://kiyu-exchanger.store` → tap **Share** → **Add to Home Screen** → **Add**.
* **Android (Chrome):** Open `https://kiyu-exchanger.store` → tap **Install app** (or menu `⋮` → **Add to Home screen**).

### Option B — Native React Native App (Expo Go & Android APK)
* **Expo Go (iOS / Android):** Run `cd mobile && npx expo start`, scan the QR code in Expo Go, and set **Server URL** in the app to `https://kiyu-exchanger.store` (or your LAN IP `http://<PC_IP>:8080`).
* **Standalone Android APK:** Using the included [eas.json](mobile/eas.json), build a native APK via:
  ```bash
  cd mobile
  npx eas-cli build -p android --profile preview
  ```

---

## REST API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Service health & timestamp |
| `POST` | `/api/auth/register` | Public | Register user, create `0.0000 PLN` wallet, return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user, return JWT |
| `GET` | `/api/auth/me` | JWT | Current user profile |
| `GET` | `/api/rates/current` | Public | Live NBP Table A & C rates (with DB cache fallback) |
| `GET` | `/api/rates/{code}/history?days=30` | Public | Historical NBP mid rates (`1..90` days) |
| `GET` | `/api/wallets` | JWT | List user currency wallets |
| `POST` | `/api/wallets/top-up` | JWT + `Idempotency-Key` | Simulated virtual `PLN` funding (`is_simulated = true`) |
| `POST` | `/api/exchange/buy` | JWT + `Idempotency-Key` | Buy foreign currency using `PLN` at NBP `ask` rate |
| `POST` | `/api/exchange/sell` | JWT + `Idempotency-Key` | Sell foreign currency for `PLN` at NBP `bid` rate |
| `GET` | `/api/transactions` | JWT | Chronological user transaction history |

---

## Automated Tests

### Backend Integration Tests (`backend/`)
Runs full Spring Boot + MockMvc + Flyway + H2 (PostgreSQL mode) integration scenarios covering JWT auth, simulated funding, idempotency replay & `409` conflict protection, authoritative buy/sell validation, `422` insufficient balance rejection, and NBP outage fallback:
```bash
cd backend
./mvnw test
```

### Mobile Typecheck & Unit Tests (`mobile/`)
Verifies strict TypeScript compilation, EN/PL translation parity, error code localization, exchange calculations, and RFC4122 idempotency key generation:
```bash
cd mobile
npm run typecheck
npm test
```

---

## Demonstration Guide (For Lab Evaluation)
1. **Startup:** Launch PostgreSQL, the Spring Boot backend (`:8080`), and the Expo client (`:8081`).
2. **Registration & Localization:** Register a new account, sign in, and toggle between **EN** and **PL** in the header.
3. **Simulated Funding & Virtual Card:** On the **Home** tab, tap **Add money** to credit virtual `PLN` (e.g. `1000.00 PLN`), confirm the simulated balance notice, and tap **Show details** on the **KIYU NBP** virtual card.
4. **Live & Historical NBP Rates:** Open **Rates**, inspect Table A/C rates, and tap `EUR` or `USD` to view the `7D / 30D / 90D` historical chart.
5. **Authoritative Currency Exchange:** Open **Exchange**, buy `50 EUR` using `PLN` (at NBP `ask` rate), then sell `10 EUR` back to `PLN` (at NBP `bid` rate), and confirm an oversized sell returns a server-validated insufficient balance error.
6. **Activity Ledger:** Open **Activity** to verify all `Added virtual PLN`, `Bought EUR`, and `Sold EUR` entries with exact NBP rates.
7. **Unreliable Connectivity Demo:** Disconnect the network (or enable Airplane Mode) to observe the offline banner, cached NBP rates, blocked offline trades, and safe `Idempotency-Key` retry recovery without duplicate charges.
8. **Project Info:** Open the **Info** tab to review the educational disclaimer, creators (**Stoychev Kirilo** & **Rahimov Yusif**), technology stack, and cache/server diagnostics.
