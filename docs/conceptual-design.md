# Conceptual Design Document — Project A: Mobile Currency Exchange System

## 1. Chosen Topic & Team
- **Project Topic:** Project A — Mobile Currency Exchange System
- **Course Scope:** 15 laboratory sessions (3 hours each)
- **Team Members:**
  - Stoychev Kirilo
  - Rahimov Yusif
- **Repository:** `mobile-currency-exchange`

## 2. Chosen Technology Stack
| Layer | Technology | Rationale |
|---|---|---|
| **Mobile Client** | React Native (TypeScript / Expo SDK 52) | Cross-platform iOS/Android/Web mobile UI with `NetInfo` connectivity monitoring and `AsyncStorage` offline caching. |
| **Web Service (Backend)** | Java 21 / Spring Boot 3.4 (Spring Web, Spring Security, Spring Data JPA, Flyway) | Authoritative server-side business logic, JWT authentication, transactional locking, and NBP API integration. |
| **Database** | PostgreSQL 16 (Docker Compose) | ACID-compliant relational persistence for users, currency wallets, immutable transaction ledger, cached NBP rates, and idempotency keys. |
| **External API** | National Bank of Poland (NBP) Web API (`https://api.nbp.pl/api`) | Official current (Tables A & C) and historical exchange rates. |
| **Localization** | English (default) & Polish (`en` / `pl`) | Bilingual mobile UI supporting instant language switching. |

## 3. System Boundaries & Authoritative Validation
The system enforces a strict client–server boundary:
1. **Mobile Client Responsibilities:** Presentation, user input collection, local caching of NBP exchange rates, offline state detection, request timeouts, idempotency key generation, and safe retry UX.
2. **Authoritative Backend Responsibilities:**
   - All authentication and authorization (JWT verification via Spring Security).
   - Fetching, caching, and validating NBP exchange rates (the client never submits exchange rates for trades).
   - Validating all data-changing actions (positive amounts, valid currency codes, sufficient wallet balances).
   - Executing balance changes inside ACID database transactions (`@Transactional`) with pessimistic row-level locks (`SELECT ... FOR UPDATE`) to prevent race conditions.
   - Enforcing idempotency via the `Idempotency-Key` HTTP header so network retries never result in duplicate top-ups or trades.
3. **Simulated Virtual Funding:**
   - Top-up operations credit virtual `PLN` funds only.
   - Every simulated funding flow, receipt, wallet badge, and database transaction row (`is_simulated = true`) explicitly labels funds as **SIMULATED / VIRTUAL**.

## 4. Handling Unreliable Mobile Connectivity
Mobile networks frequently drop packets, stall, or go offline. The system addresses this across both tiers:
1. **Connectivity Monitoring:** The mobile client uses `@react-native-community/netinfo` plus API health checks to display an immediate offline banner when disconnected.
2. **Local Rate & Wallet Caching:** Latest NBP rates, historical series, wallet balances, and transaction lists are persisted in `AsyncStorage` with timestamps so users can still inspect rates and portfolios offline, clearly marked as cached data.
3. **Explicit Request Timeouts:** Both mobile HTTP calls (`AbortController`, 10s timeout) and backend NBP API calls (`RestClient` connect/read timeouts) fail predictably rather than hanging indefinitely.
4. **Idempotent Retries:** Before submitting any `POST /api/wallets/top-up`, `POST /api/exchange/buy`, or `POST /api/exchange/sell` request, the mobile client generates and persists a UUID `Idempotency-Key`. If a timeout or dropped connection leaves the outcome uncertain, the user can safely retry with the same key. The backend checks `idempotency_records`:
   - Matching key + matching request hash → returns the original stored HTTP response without re-executing the trade.
   - Matching key + mismatched payload → rejects with `409 Conflict`.
5. **Backend NBP Resilience:** If `api.nbp.pl` is temporarily unreachable, the backend falls back to the latest rates stored in PostgreSQL (`exchange_rates_cache`) and returns `stale: true` so read views stay functional while clearly signaling stale data.

## 5. Functional Requirements Summary
- **FR-1 Registration & Login:** Email + password + full name registration; JWT login; automatic initialization of a `PLN` wallet (`0.0000 PLN`).
- **FR-2 Simulated Funding:** Top up `PLN` balance with virtual funds (`SIMULATED_TOP_UP`), subject to server-side validation and maximum single-top-up guardrails.
- **FR-3 Current & Historical NBP Rates:** Live Table A (mid rates) and Table C (official bid/ask rates), plus 7/30/90-day historical rates with interactive chart.
- **FR-4 Currency Buy & Sell:** Buy foreign currencies using `PLN` (at NBP `ask` rate) and sell foreign currencies back to `PLN` (at NBP `bid` rate).
- **FR-5 Wallet Balances & Transaction History:** Multi-currency wallet overview, estimated total portfolio in `PLN`, and chronological ledger of all top-ups and exchanges.
- **FR-6 Localization:** English (default) and Polish (`PL`) UI translations.

## 6. 15-Laboratory Semester Plan
| Labs | Milestone | Deliverables |
|---|---|---|
| 1–2 | Requirements & Conceptual Design | Topic selection, tech stack decision, Git repository setup, conceptual design doc |
| 3–4 | Database & Backend Skeleton | Docker PostgreSQL, Flyway migrations, Spring Boot entities & security setup |
| 5–6 | Authentication & Wallets | JWT registration/login, simulated virtual funding endpoint & tests |
| 7–8 | NBP API Integration & Caching | NBP Table A/C & historical endpoints, DB cache fallback |
| 9–10 | Exchange Engine & Idempotency | Atomic buy/sell endpoints, pessimistic locking, idempotency key store |
| 11–12 | Mobile Client Core | Expo TypeScript navigation, Auth, Wallet, NBP Rates & historical charts |
| 13–14 | Offline Resilience & Localization | `NetInfo`, `AsyncStorage` cache, retry with idempotency, EN/PL i18n |
| 15 | Integration Testing & Demo Prep | End-to-end verification, unit/integration test suite, demonstration guide |
