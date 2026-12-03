# Final Report — Milestone M4 (Lab 15)

**Course:** Networking Issues in Mobile Systems  
**Project:** Project A — Mobile Currency Exchange System (**KIYU NBP**)  
**Authors:** Stoychev Kirilo, Rahimov Yusif  
**Supervisor:** Marcin Kacprowicz (UV)  
**Submission Date:** 2026-12-03  
**Live Hosted Endpoint:** `https://kiyu-exchanger.store` *(active while self-hosted Podman + Cloudflare Tunnel server is online)*

---

## 1. Executive Summary
**KIYU NBP** is an integrated three-tier currency exchange system built across 15 laboratory sessions. It connects a cross-platform React Native / Expo client (`mobile/`, running natively on Android/iOS and as an installable PWA) to an authoritative Spring Boot 3.4 REST web service (`backend/`) backed by PostgreSQL 17 with Flyway schema migrations (`V1__init_schema.sql`) and live integration with the National Bank of Poland (NBP) Web API.

The system directly addresses **unreliable mobile networking**—combining `NetInfo` connectivity monitoring, local `AsyncStorage` caching, bounded HTTP timeouts, backend PostgreSQL rate-cache fallback, and idempotent write operations (`Idempotency-Key` + SHA-256 request hashing) so intermittent networks never cause inconsistent balances or duplicate charges.

---

## 2. Architecture Choices & Trade-offs

| Decision | Choice Made | Rationale & Trade-off |
|---|---|---|
| **Mobile Client** | React Native + TypeScript + Expo SDK 52 (with PWA export) | Single codebase supports Android (`.apk` / Expo Go), iOS (Expo Go / Safari PWA), and responsive desktop browsers. Web PWA enables zero-friction live evaluation without Play Store / App Store review. |
| **Web Service** | Java 21 + Spring Boot 3.4 (Spring Web, Security, JPA, Flyway) | Strong typing, mature `@Transactional` + pessimistic locking support, and clean separation of REST controllers, domain services, and NBP integration. |
| **Database** | PostgreSQL 17 + Flyway migrations | ACID transactions, `NUMERIC(19,4)` fixed-point currency storage, `CHECK (balance >= 0)` guardrails, and deterministic schema versioning via `V1__init_schema.sql`. |
| **External Rates** | NBP Table A (`mid`) + Table C (`bid`/`ask`) + Historical Table A | Table C provides official NBP buy/sell spreads for major currencies; currencies listed only in Table A use a transparent ±1% spread around `mid`. |
| **Connectivity Resilience** | `NetInfo` + `AsyncStorage` + `AbortController` (10 s) + `Idempotency-Key` | Keeps read views usable offline while strictly blocking/guarding unconfirmed mutations until the server returns an authoritative receipt. |
| **Hosting & Transport** | Podman (`postgres`, `backend`, `nginx` web proxy) + Cloudflare Named Tunnel | Eliminates CORS and mixed-content issues by exposing both the static web app (`/`) and backend (`/api/*`) over one HTTPS origin (`https://kiyu-exchanger.store`). |

---

## 3. Consistency & Authoritative Server Record
The client is treated strictly as untrusted presentation:
1. **No Client-Supplied Rates:** `POST /api/exchange/buy` and `POST /api/exchange/sell` accept only `{ currencyCode, foreignAmount }`. The backend resolves the authoritative `askRate` / `bidRate` from `RateService`.
2. **ACID Transactions & Pessimistic Locking:** `WalletService.topUpSimulated` and `ExchangeService.executeTrade` run inside `@Transactional` boundaries and acquire `PESSIMISTIC_WRITE` locks (`SELECT ... FOR UPDATE`) on `PLN` and foreign currency wallets in deterministic order (`PLN` first, then foreign currency) to prevent deadlocks and concurrent double-spending.
3. **Database Constraints:** `wallets.balance` enforces `NUMERIC(19,4)` and `CHECK (balance >= 0)` plus `UNIQUE (user_id, currency_code)`.
4. **Explicit Simulated Funding:** Virtual top-ups record `type = SIMULATED_TOP_UP`, `is_simulated = TRUE`, and an explicit notice (`"Simulated virtual funding — no real money was transferred."`), matching UI disclosures.

---

## 4. Handling Unreliable Mobile Connectivity & Recovery Mechanism

| Failure Mode | Client Behaviour | Server Behaviour |
|---|---|---|
| **Slow / hanging request** | `AbortController` aborts HTTP call after 10 s (`NETWORK_TIMEOUT`); pending `Idempotency-Key` stays persisted in `AsyncStorage`. | NBP `RestClient` enforces 5 s connect / 8 s read timeouts so backend threads never hang indefinitely. |
| **Device goes offline** | `NetInfo` displays `OfflineBanner`; cached NBP rates, wallets, and activity from `AsyncStorage` remain readable with cached timestamps; trades are blocked with localized notice. | N/A (offline client). |
| **External NBP API outage** | Mobile displays cached/stale badge (`staleBanner`). | `RateService` catches NBP exceptions and serves PostgreSQL `exchange_rates_cache` with `source: "NBP_CACHE_FALLBACK"`, `stale: true`. |
| **Dropped connection after POST sent** | `PendingRetryCard` surfaces **"Retry Safely"** with the stored UUID `Idempotency-Key` so retrying sends the identical key. | `IdempotencyService` checks `(user_id, idempotency_key, endpoint)` + SHA-256 `request_hash`. Matching retry returns the exact stored HTTP 200 receipt without re-executing; mismatched payload returns `409 Conflict`. |
| **Reconnection** | `NetworkContext` and `AuthContext` listen to `isOnline` and automatically refresh rates, wallets, and transaction history upon reconnection. | Stateless JWT + PostgreSQL state immediately reflect authoritative balances. |

---

## 5. System Limitations
1. **Simulated Financial Scope:** Funding is strictly virtual (`PLN` top-ups capped at `100,000.00 PLN` per request; single trades capped at `500,000.00 PLN`); no real payment gateway or banking integration exists.
2. **Non-Table-C Spread Approximation:** Currencies present in NBP Table A but absent from Table C (e.g., `THB`, `BRL`) derive `bid`/`ask` via a ±1% spread around `mid`.
3. **Historical Charts Offline:** Historical series (`7D` / `30D` / `90D`) are fetched on demand from NBP via the backend and are not pre-cached per currency in `AsyncStorage`.
4. **Self-Hosted Availability:** Because the Podman stack and Cloudflare Tunnel run on the team's server computer, `https://kiyu-exchanger.store` is reachable only while that host is powered on.
5. **Client-Side Pending Queue Scope:** `PendingRetryCard` persists the latest unconfirmed idempotent action for safe manual retry rather than executing background OS-level sync jobs when the app is force-closed.

---

## 6. Network-Test & Database Recovery Evidence

### 6.1. Live End-to-End Idempotency & Recovery Test (`https://kiyu-exchanger.store` → PostgreSQL)
Executed live on `2026-12-03` against the running Podman stack (`mce-web` → `mce-backend` → `mce-postgres`):

1. **User Registration:** `POST /api/auth/register` (`m4_recovery_test@example.com`) → `HTTP 201`, `user_id = 3`.
2. **Simulated Top-Up + Network-Retry Replay (`Idempotency-Key: m4-topup-uuid-0001`):**
   - Initial request (`1000.00 PLN`) → `HTTP 200`, `"simulated": true`, wallet balance = `1000.0000 PLN`, transaction `id = 42`.
   - Simulated timeout retry with identical `Idempotency-Key` → `HTTP 200`, returned identical transaction `id = 42` and wallet balance `1000.0000 PLN` (**no double-credit**).
3. **Authoritative Buy + Duplicate Retry + Payload Tampering (`Idempotency-Key: m4-buy-uuid-0001`):**
   - Initial `BUY 50.00 EUR` → `HTTP 200`, authoritative NBP Table C ask rate `4.465200`, debited `223.2600 PLN`, credited `50.0000 EUR`, transaction `id = 43`.
   - Duplicate retry with identical `Idempotency-Key` → `HTTP 200`, returned identical receipt (`id = 43`, `EUR = 50.0000`, `PLN = 776.7400` — **no double-charge**).
   - Reusing `m4-buy-uuid-0001` with tampered amount (`99.00 EUR`) → rejected with `HTTP 409 Conflict` (`"code": "IDEMPOTENCY_CONFLICT"`).

#### Authoritative PostgreSQL State After Recovery (`mce-postgres`)
```text
currency_code | balance  | version
--------------+----------+---------
EUR           |  50.0000 |       1
PLN           | 776.7400 |       2

id |       type       | source_currency | target_currency | source_amount | target_amount | exchange_rate | is_simulated |  idempotency_key
---+------------------+-----------------+-----------------+---------------+---------------+---------------+--------------+--------------------
42 | SIMULATED_TOP_UP | PLN             | PLN             |     1000.0000 |     1000.0000 |      1.000000 | t            | m4-topup-uuid-0001
43 | BUY              | PLN             | EUR             |      223.2600 |       50.0000 |      4.465200 | f            | m4-buy-uuid-0001

id |         endpoint         |  idempotency_key   |    sha256_prefix    | response_status
---+--------------------------+--------------------+---------------------+-----------------
42 | POST:/api/wallets/top-up | m4-topup-uuid-0001 | 3ac723a4c3223306... |             200
43 | POST:/api/exchange/buy   | m4-buy-uuid-0001   | 2c5563e56591701f... |             200

cached_currencies | latest_nbp_date
------------------+-----------------
               32 | 2026-12-03
```

### 6.2. Automated Test Suites
- **Backend Integration Suite (`cd backend && ./mvnw test`):** `Tests run: 3, Failures: 0, Errors: 0, Skipped: 0` (`CurrencyExchangeIntegrationTest` covering auth, simulated top-up, idempotency replay/conflict, buy/sell authoritative balance validation, `422` rejection, and `NBP_CACHE_FALLBACK` with `stale: true` when `NbpApiClient` throws an outage exception).
- **Mobile TypeScript & Jest Suite (`cd mobile && npm run typecheck && npm test`):** `tsc --noEmit` (0 errors) and `5/5` Jest unit tests passed (EN/PL translation parity, error-code translation, ask/bid trade estimation, portfolio valuation, UUID v4 idempotency key generation).
