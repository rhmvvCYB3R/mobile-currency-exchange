# System Architecture

## 1. Component Overview

```mermaid
flowchart LR
    Mobile["React Native Mobile App (Expo / TypeScript)"]
    Cache["AsyncStorage (Cached Rates, Wallets, Pending Keys)"]
    Net["NetInfo Connectivity Monitor"]
    API["Spring Boot REST Service (Java 21)"]
    Auth["Spring Security + JWT Filter"]
    Svc["Exchange, Wallet & Rate Services"]
    DB[("PostgreSQL 16")]
    NBP["National Bank of Poland API (api.nbp.pl)"]

    Mobile --- Net
    Mobile --- Cache
    Mobile -- "HTTPS/JSON + JWT + Idempotency-Key" --> Auth
    Auth --> Svc
    Svc -- "JPA / Pessimistic Locks" --> DB
    Svc -- "RestClient (Timeouts + DB Fallback)" --> NBP
```

## 2. Authoritative Buy/Sell & Idempotency Sequence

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
    App->>API: POST /api/exchange/buy (Bearer JWT, Idempotency-Key)
    API->>DB: Check idempotency_records for (user_id, key)
    alt First attempt
        API->>NBP: Fetch latest Table C/A rate (or DB cache fallback)
        API->>DB: Lock user PLN & EUR wallets (FOR UPDATE)
        API->>API: Validate PLN balance >= required PLN
        API->>DB: Debit PLN, credit EUR, insert Transaction & IdempotencyRecord
        API-->>App: 200 OK (Transaction receipt + updated wallets)
        App->>Store: Clear pending key & update wallet cache
    else Network timeout -> User taps Retry Safely (same key)
        App->>API: POST /api/exchange/buy (same Idempotency-Key)
        API->>DB: Found existing IdempotencyRecord
        API-->>App: Return stored 200 OK response (NO double charge)
        App->>Store: Clear pending key
    end
```

## 3. REST API Contract

### Health & Authentication
- `GET /api/health` — Public health probe (`status`, `timestamp`, `database`).
- `POST /api/auth/register` — Registers a user, creates an initial `0.0000 PLN` wallet, returns JWT & profile.
- `POST /api/auth/login` — Authenticates credentials, returns JWT & profile.
- `GET /api/auth/me` — Returns current authenticated user profile.

### NBP Exchange Rates
- `GET /api/rates/current` — Returns latest merged NBP Table A (`mid`) and Table C (`bid`, `ask`) rates in `PLN`, with `effectiveDate`, `source` (`NBP_LIVE` or `NBP_CACHE`), and `stale` flag.
- `GET /api/rates/{currency}/history?days=30` — Returns historical mid rates for `{currency}` over the last `N` days (supported range: `1..90`).

### Wallets & Simulated Funding
- `GET /api/wallets` — Returns all currency wallets belonging to the authenticated user.
- `POST /api/wallets/top-up` — Credits virtual `PLN` funds (`simulated = true`). Requires `Idempotency-Key` header.

### Authoritative Currency Exchange
- `POST /api/exchange/buy` — Buys `foreignAmount` of `currencyCode` using `PLN` at the authoritative NBP `ask` rate. Requires `Idempotency-Key` header.
- `POST /api/exchange/sell` — Sells `foreignAmount` of `currencyCode` for `PLN` at the authoritative NBP `bid` rate. Requires `Idempotency-Key` header.

### Transactions
- `GET /api/transactions` — Returns the authenticated user's transaction history ordered newest first.
