# PROJECT DOCUMENTATION — Part 1: Conceptual Design

**Subject:** Networking Issues in Mobile Systems  
**Project Topic:** Project A — Mobile Currency Exchange System (`KIYU NBP`)

---

## 1. General Information

| Field | Value |
|---|---|
| **Project Name** | KIYU NBP — Mobile Currency Exchange System (Project A) |
| **Project Authors** | Stoychev Kirilo, Rahimov Yusif |
| **Field of Study** | Computer Science *(update specialization if required)* |
| **Year / Semester** | 2026 / Winter Semester (15 laboratory meetings × 3 hours) |
| **Supervisor** | Marcin Kacprowicz (UV) |
| **Submission Date** | 2026-12-03 |

---

## 2. Project Description

### 2.1. Project Objective
The aim of the project is to design and implement an integrated mobile currency exchange system (**KIYU NBP**) consisting of a cross-platform mobile client, an authoritative RESTful web service, and a relational database. The application enables users to register and authenticate, top up their accounts with **explicitly simulated virtual PLN funds**, browse live and historical exchange rates fetched from the **National Bank of Poland (NBP) Web API**, execute server-validated currency buy and sell transactions, and inspect multi-currency wallet balances and transaction history.

Because mobile devices frequently experience intermittent connectivity, packet loss, and high latency, a core objective of the system is **explicit resilience to unreliable mobile networks**—combining connectivity detection, local offline caching, bounded HTTP timeouts, backend rate-cache fallback, and idempotent transaction processing to prevent duplicate charges on retries. The user interface defaults to **English (`EN`)** and provides full **Polish (`PL`) localization**.

### 2.2. Project Scope
The system is divided into four cooperating modules:

1. **Mobile Client (`mobile/` — React Native / TypeScript / Expo SDK 52):**
   - Cross-platform client running natively on Android/iOS (Expo Go / APK) and as an installable Progressive Web App (PWA).
   - Provides registration/login, virtual Revolut-style multi-currency card and wallet dashboard, simulated PLN funding, live NBP rate browsing with 7D/30D/90D SVG trend charts, currency buy/sell converter, activity ledger, and an informational/settings view with live `EN` / `PL` language switching.
   - Handles unreliable mobile connectivity using `@react-native-community/netinfo` (offline status banner), `@react-native-async-storage/async-storage` (offline cache for rates, wallets, transactions, and pending request keys), `AbortController` request timeouts (10 s), and persistent UUID `Idempotency-Key` retry protection.

2. **Web Service (`backend/` — Java 21 / Spring Boot 3.4):**
   - Authoritative REST API responsible for business logic, authentication, authorization, NBP integration, validation, and transaction recording.
   - Secures endpoints with stateless JWT tokens (`jjwt`) and `BCrypt` password hashing via Spring Security.
   - Fetches official rates from `https://api.nbp.pl/api` (Table A `mid`, Table C `bid`/`ask`, and historical series) using `RestClient` with bounded connect/read timeouts, persisting snapshots in PostgreSQL as a fallback cache.
   - Executes all balance-modifying actions (`SIMULATED_TOP_UP`, `BUY`, `SELL`) inside ACID `@Transactional` blocks with pessimistic database row locks (`PESSIMISTIC_WRITE`) and `Idempotency-Key` deduplication.

3. **Relational Database (`PostgreSQL 16/17` + `Flyway`):**
   - Stores users, multi-currency wallets, immutable transaction records, cached NBP exchange rates, and idempotency keys using fixed-point `NUMERIC(19, 4)` / `NUMERIC(19, 6)` precision and schema migrations managed automatically by Flyway (`V1__init_schema.sql`).

4. **Deployment & Reverse-Proxy Infrastructure (`Docker / Podman` + `Nginx` + `Cloudflare Tunnel`):**
   - Containerized deployment orchestrating PostgreSQL, Spring Boot, Nginx reverse proxy (serving the web client and forwarding `/api/*`), and an HTTPS Cloudflare Tunnel (`https://kiyu-exchanger.store`).

---

## 3. System Requirements

### 3.1. Functional Requirements

| ID | Function Name | Description | Priority |
|---|---|---|---|
| **F1** | User registration | A new user can register with email, full name, and password; the backend creates a `0.0000 PLN` wallet and issues a JWT. | High |
| **F2** | User login & session check | Registered users authenticate via email/password and retrieve their profile using a Bearer JWT. | High |
| **F3** | Simulated virtual funding | Authenticated users can add virtual `PLN` funds (`SIMULATED_TOP_UP`), clearly labeled as simulated in both UI and DB (`is_simulated = true`). | High |
| **F4** | Live NBP exchange rates | Users can browse and search current NBP Table A (`mid`) and Table C (`bid`/`ask`) exchange rates against `PLN`. | High |
| **F5** | Historical NBP rate charts | Users can inspect historical NBP mid-rate series (`7D`, `30D`, `90D`) plotted on an interactive SVG chart with min/max/% change. | High |
| **F6** | Currency purchase (`BUY`) | Users can buy foreign currency using `PLN` at the authoritative NBP `ask` rate after server-side balance validation. | High |
| **F7** | Currency sale (`SELL`) | Users can sell held foreign currency back to `PLN` at the authoritative NBP `bid` rate after server-side balance validation. | High |
| **F8** | Wallet balances overview | Users can view all currency wallet balances and estimated total portfolio value in `PLN`. | High |
| **F9** | Transaction history | Users can review a chronological ledger of all simulated top-ups, buys, and sells with applied rates and references. | High |
| **F10** | Offline resilience & safe retry | The app detects offline states, serves cached NBP rates/wallets, guards trades when offline, and retries timed-out requests safely with the same `Idempotency-Key`. | High |
| **F11** | Bilingual localization (`EN` / `PL`) | Users can switch the entire mobile interface and localized error messages between English (default) and Polish. | Medium |

### 3.2. Non-Functional Requirements

| ID | Name | Description | Category |
|---|---|---|---|
| **N1** | Performance | Standard API responses (auth, wallet lookup, cached rates, trades) complete within ≤ 2 s under normal network conditions. | Performance |
| **N2** | Authoritative validation & security | Passwords are stored using `BCrypt`; all protected endpoints require valid JWTs; clients never submit exchange rates or bypass server balance checks. | Security |
| **N3** | Financial precision & atomicity | Monetary values use `NUMERIC(19, 4)` (`BigDecimal`) with `@Transactional` execution and `PESSIMISTIC_WRITE` row locks to prevent race conditions and negative balances. | Reliability |
| **N4** | Idempotency under packet loss | Retrying `POST /api/wallets/top-up`, `/api/exchange/buy`, or `/api/exchange/sell` with the same `Idempotency-Key` returns the stored response without double-charging; payload mismatch returns `409 Conflict`. | Reliability |
| **N5** | External API fault tolerance | NBP `RestClient` enforces 5 s connect / 8 s read timeouts and falls back to PostgreSQL `exchange_rates_cache` (`stale: true`) if `api.nbp.pl` is unreachable. | Availability |
| **N6** | Reproducible deployment | Database migrations run automatically via Flyway (`V1__init_schema.sql`), and all services start reproducibly via Docker/Podman Compose and Maven Wrapper. | Maintainability |
| **N7** | Responsive & accessible UI | Mobile UI adapts cleanly across narrow smartphones (`360px+`), PWA standalone mode (iOS/Android), and desktop viewports (`900px+`). | Usability |

---

## 4. UML Diagrams

### 4.1. Use Case Diagram

```mermaid
flowchart LR
    User(["Mobile User"])
    NBP(["NBP Web API (api.nbp.pl)"])

    subgraph System["KIYU NBP — Mobile Currency Exchange System"]
        UC1(["UC1: Register & Sign In (JWT)"])
        UC2(["UC2: Add Simulated PLN Funds"])
        UC3(["UC3: View Current Exchange Rates"])
        UC4(["UC4: View Historical Rate Charts"])
        UC5(["UC5: Buy Foreign Currency"])
        UC6(["UC6: Sell Foreign Currency"])
        UC7(["UC7: View Wallets & Transaction History"])
        UC8(["UC8: Retry Pending Action (Idempotency)"])
        UC9(["UC9: Switch Language (EN / PL)"])
    end

    User --> UC1
    User --> UC2
    User --> UC3
    User --> UC4
    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC9

    UC3 -.-> NBP
    UC4 -.-> NBP
    UC5 -.-> UC3
    UC6 -.-> UC3
```

### 4.2. Class Diagram

```mermaid
classDiagram
    class User {
        +Long id
        +String email
        +String fullName
        +String passwordHash
        +Instant createdAt
    }

    class Wallet {
        +Long id
        +String currencyCode
        +BigDecimal balance
        +Long version
        +Instant updatedAt
    }

    class Transaction {
        +Long id
        +TransactionType type
        +String sourceCurrency
        +String targetCurrency
        +BigDecimal sourceAmount
        +BigDecimal targetAmount
        +BigDecimal exchangeRate
        +String rateTable
        +LocalDate rateEffectiveDate
        +boolean simulated
        +TransactionStatus status
        +String idempotencyKey
        +Instant createdAt
    }

    class CachedExchangeRate {
        +Long id
        +String currencyCode
        +String currencyName
        +String tableType
        +BigDecimal midRate
        +BigDecimal bidRate
        +BigDecimal askRate
        +LocalDate effectiveDate
        +Instant fetchedAt
    }

    class IdempotencyRecord {
        +Long id
        +String idempotencyKey
        +String endpoint
        +String requestHash
        +int responseStatus
        +String responseBody
        +Instant createdAt
    }

    class AuthService {
        +register(RegisterRequest) AuthResponse
        +login(LoginRequest) AuthResponse
        +getProfile(Long userId) UserProfileResponse
    }

    class WalletService {
        +getUserWallets(Long userId) List~WalletResponse~
        +topUpSimulated(Long userId, SimulatedTopUpRequest, String key) TopUpResponse
    }

    class ExchangeService {
        +buyCurrency(Long userId, TradeRequest, String key) TradeResponse
        +sellCurrency(Long userId, TradeRequest, String key) TradeResponse
    }

    class RateService {
        +getCurrentRates(boolean forceRefresh) CurrentRatesResponse
        +getAuthoritativeRate(String code) ExchangeRateItem
        +getRateHistory(String code, int days) RateHistoryResponse
    }

    class NbpApiClient {
        +fetchCurrentRates() List~ExchangeRateItem~
        +fetchRateHistory(String code, int days) NbpHistoryPayload
    }

    class IdempotencyService {
        +validateKey(String key) String
        +findExistingResponse(...) Optional~T~
        +saveRecord(...) void
    }

    User "1" --> "1..*" Wallet : owns
    User "1" --> "0..*" Transaction : initiates
    User "1" --> "0..*" IdempotencyRecord : scopes
    AuthService --> User
    WalletService --> Wallet
    WalletService --> Transaction
    WalletService --> IdempotencyService
    ExchangeService --> Wallet
    ExchangeService --> Transaction
    ExchangeService --> RateService
    ExchangeService --> IdempotencyService
    RateService --> NbpApiClient
    RateService --> CachedExchangeRate
```

---

## 5. Database Design

The relational schema is managed by Flyway in `backend/src/main/resources/db/migration/V1__init_schema.sql` (and mirrored in [schema.sql](schema.sql)).

### 5.1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ WALLETS : owns
    USERS ||--o{ TRANSACTIONS : initiates
    USERS ||--o{ IDEMPOTENCY_RECORDS : scopes

    USERS {
        bigint id PK
        varchar email UK
        varchar full_name
        varchar password_hash
        timestamptz created_at
    }

    WALLETS {
        bigint id PK
        bigint user_id FK
        varchar currency_code
        numeric balance
        bigint version
        timestamptz updated_at
    }

    TRANSACTIONS {
        bigint id PK
        bigint user_id FK
        varchar type
        varchar source_currency
        varchar target_currency
        numeric source_amount
        numeric target_amount
        numeric exchange_rate
        varchar rate_table
        date rate_effective_date
        boolean is_simulated
        varchar status
        varchar idempotency_key
        varchar description
        timestamptz created_at
    }

    EXCHANGE_RATES_CACHE {
        bigint id PK
        varchar currency_code UK
        varchar currency_name
        varchar table_type
        numeric mid_rate
        numeric bid_rate
        numeric ask_rate
        date effective_date
        timestamptz fetched_at
    }

    IDEMPOTENCY_RECORDS {
        bigint id PK
        bigint user_id FK
        varchar idempotency_key
        varchar endpoint
        varchar request_hash
        integer response_status
        text response_body
        timestamptz created_at
    }
```

### 5.2. Tables, Keys, and Data Types

1. **`users`**
   - **PK:** `id` (`BIGINT GENERATED BY DEFAULT AS IDENTITY`)
   - **Columns:** `email` (`VARCHAR(255) UNIQUE NOT NULL`), `full_name` (`VARCHAR(120) NOT NULL`), `password_hash` (`VARCHAR(255) NOT NULL`), `created_at` (`TIMESTAMP WITH TIME ZONE NOT NULL`).
2. **`wallets`**
   - **PK:** `id` (`BIGINT`), **FK:** `user_id -> users(id) ON DELETE CASCADE`
   - **Constraints:** `UNIQUE (user_id, currency_code)`, `CHECK (balance >= 0)`
   - **Columns:** `currency_code` (`VARCHAR(3)`), `balance` (`NUMERIC(19, 4)`), `version` (`BIGINT`, optimistic lock alongside pessimistic `FOR UPDATE`), `updated_at` (`TIMESTAMP WITH TIME ZONE`).
3. **`transactions`**
   - **PK:** `id` (`BIGINT`), **FK:** `user_id -> users(id) ON DELETE CASCADE`
   - **Index:** `idx_transactions_user_created ON transactions(user_id, created_at DESC)`
   - **Columns:** `type` (`SIMULATED_TOP_UP`, `BUY`, `SELL`), `source_currency` / `target_currency` (`VARCHAR(3)`), `source_amount` / `target_amount` (`NUMERIC(19, 4) CHECK (> 0)`), `exchange_rate` (`NUMERIC(19, 6) CHECK (> 0)`), `rate_table` (`VARCHAR(16)`), `rate_effective_date` (`DATE`), `is_simulated` (`BOOLEAN`), `status` (`COMPLETED` / `FAILED`), `idempotency_key` (`VARCHAR(100)`), `description` (`VARCHAR(255)`), `created_at` (`TIMESTAMP WITH TIME ZONE`).
4. **`exchange_rates_cache`**
   - **PK:** `id` (`BIGINT`), **Unique:** `currency_code` (`VARCHAR(3)`)
   - **Columns:** `currency_name` (`VARCHAR(120)`), `table_type` (`VARCHAR(8)` — `A` or `C`), `mid_rate`, `bid_rate`, `ask_rate` (`NUMERIC(19, 6)`), `effective_date` (`DATE`), `fetched_at` (`TIMESTAMP WITH TIME ZONE`).
5. **`idempotency_records`**
   - **PK:** `id` (`BIGINT`), **FK:** `user_id -> users(id) ON DELETE CASCADE`
   - **Constraints:** `UNIQUE (user_id, idempotency_key, endpoint)`
   - **Columns:** `idempotency_key` (`VARCHAR(100)`), `endpoint` (`VARCHAR(120)`), `request_hash` (`VARCHAR(64)` SHA-256), `response_status` (`INTEGER`), `response_body` (`TEXT`), `created_at` (`TIMESTAMP WITH TIME ZONE`).

---

## 6. System Architecture

The application follows a three-tier client–service–database architecture behind an Nginx reverse proxy and TLS-terminated Cloudflare Tunnel. All monetary calculations and validations are authoritative on the backend.

### 6.1. Component & Data Flow Diagram

```mermaid
flowchart LR
    Mobile["React Native Mobile / PWA Client"]
    LocalCache["AsyncStorage + NetInfo Monitor"]
    Proxy["Nginx Reverse Proxy (:80) + Cloudflare Tunnel (HTTPS)"]
    API["Spring Boot REST Service (:8080)"]
    Security["Spring Security + JWT Filter"]
    DB[("PostgreSQL 17 + Flyway")]
    NBP["NBP Web API (api.nbp.pl)"]

    Mobile --- LocalCache
    Mobile -- "HTTPS REST + Bearer JWT + Idempotency-Key" --> Proxy
    Proxy -- "/* static web" --> Mobile
    Proxy -- "/api/*" --> Security
    Security --> API
    API -- "JPA + Pessimistic Row Locks" --> DB
    API -- "RestClient (5s/8s Timeouts + DB Fallback)" --> NBP
```

### 6.2. Idempotent Currency Exchange Data Flow

```mermaid
sequenceDiagram
    actor User
    participant App as Mobile App
    participant Store as AsyncStorage
    participant API as Spring Boot API
    participant DB as PostgreSQL
    participant NBP as NBP API

    User->>App: Confirm Buy 100 EUR
    App->>Store: Persist pending Idempotency-Key (UUID)
    App->>API: POST /api/exchange/buy (JWT, Idempotency-Key)
    API->>DB: Lookup idempotency_records (user_id, key, endpoint)
    alt First execution
        API->>NBP: Fetch latest Table C/A rate (or DB cache fallback)
        API->>DB: Lock PLN & EUR wallets (FOR UPDATE)
        API->>API: Validate PLN balance >= foreignAmount * askRate
        API->>DB: Update balances, insert Transaction & IdempotencyRecord
        API-->>App: 200 OK (receipt + updated wallets)
        App->>Store: Clear pending key & cache updated wallets
    else Network drop/timeout -> User taps Retry Safely
        App->>API: POST /api/exchange/buy (same Idempotency-Key)
        API->>DB: Found matching IdempotencyRecord
        API-->>App: Return stored 200 OK (no duplicate charge)
        App->>Store: Clear pending key
    end
```

---

## 7. Project Implementation Plan

| Stage | Description | Deadline (Lab Window) | Responsible Person |
|---|---|---|---|
| **1** | **Requirements analysis & conceptual design:** topic selection (Project A), tech stack decision, Git repository setup, UML/ERD design. | Labs 1–2 | Stoychev Kirilo, Rahimov Yusif |
| **2** | **Database & backend skeleton:** Docker/Podman PostgreSQL setup, Flyway `V1__init_schema.sql`, Spring Boot entities, repositories, and Spring Security + JWT configuration. | Labs 3–4 | Stoychev Kirilo, Rahimov Yusif |
| **3** | **Authentication & simulated funding:** registration, login, initial `PLN` wallet creation, simulated `PLN` top-up endpoint with `is_simulated = true`. | Labs 5–6 | Stoychev Kirilo, Rahimov Yusif |
| **4** | **NBP API integration & caching:** `NbpApiClient` for Tables A/C and historical series, `exchange_rates_cache` persistence and stale fallback on NBP outage. | Labs 7–8 | Stoychev Kirilo, Rahimov Yusif |
| **5** | **Authoritative exchange & idempotency:** atomic `BUY` / `SELL` endpoints with `PESSIMISTIC_WRITE` locks and SHA-256 `Idempotency-Key` deduplication. | Labs 9–10 | Stoychev Kirilo, Rahimov Yusif |
| **6** | **Mobile client UI:** Expo TypeScript app, Revolut-inspired Home + Virtual Card, Rates + SVG historical chart, Buy/Sell converter, Activity ledger, Info tab. | Labs 11–12 | Stoychev Kirilo, Rahimov Yusif |
| **7** | **Connectivity resilience, PWA & localization:** `NetInfo` offline banner, `AsyncStorage` caches, safe retry card, `EN`/`PL` i18n, PWA manifest/service worker, responsive desktop layout. | Labs 13–14 | Stoychev Kirilo, Rahimov Yusif |
| **8** | **Integration testing, containerization & demo prep:** Spring Boot MockMvc integration tests, Jest unit tests, Podman + Cloudflare Tunnel deployment, documentation & presentation. | Lab 15 | Stoychev Kirilo, Rahimov Yusif |

---

## 8. Conclusions and Possible Extensions

The implemented **KIYU NBP** system satisfies all core objectives of **Project A**: it delivers an integrated mobile client, authoritative Spring Boot REST service, and Flyway-managed PostgreSQL database with real NBP exchange rates, explicitly simulated virtual funding, bilingual (`EN`/`PL`) support, and verified resilience to unreliable mobile connectivity.

**Possible Future Extensions:**
- **Target-Rate / Limit Orders:** Background scheduler checking NBP rate updates to automatically execute user-configured currency orders when a target rate is reached.
- **Biometric Authentication:** Local fingerprint / Face ID unlock via `expo-local-authentication` paired with secure token storage (`expo-secure-store`).
- **Push Notifications:** Rate-threshold alerts and transaction confirmations via Expo Notifications.
- **Peer-to-Peer Virtual Transfers:** Instant simulated multi-currency transfers between registered student/demo accounts.
- **Multi-Currency Fee & Spread Analytics:** Portfolio profit/loss tracking based on historical NBP acquisition rates.

---

## 9. Sources

1. National Bank of Poland (NBP) Web API Documentation — `https://api.nbp.pl/en.html`
2. Spring Boot 3.4 Reference Documentation — `https://docs.spring.io/spring-boot/index.html`
3. Spring Security Reference Documentation — `https://docs.spring.io/spring-security/reference/`
4. Flyway Database Migrations Documentation — `https://documentation.red-gate.com/fd`
5. PostgreSQL 16/17 Official Documentation — `https://www.postgresql.org/docs/`
6. React Native Documentation — `https://reactnative.dev/docs/getting-started`
7. Expo SDK 52 Documentation — `https://docs.expo.dev/`
8. React Native NetInfo & AsyncStorage Documentation — `https://github.com/react-native-netinfo/react-native-netinfo` and `https://react-native-async-storage.github.io/async-storage/`
9. Cloudflare Tunnel (`cloudflared`) Documentation — `https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/`
