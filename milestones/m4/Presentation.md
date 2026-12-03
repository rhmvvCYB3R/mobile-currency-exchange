# KIYU NBP — Final Presentation (M4 / Lab 15)

> An interactive browser slide deck is also available at [presentation.html](presentation.html) (open in any browser and navigate with `←` / `→` keys or export to PDF).

---

## Slide 1 — Title & Team
- **Project:** Project A — Mobile Currency Exchange System (**KIYU NBP**)
- **Course:** Networking Issues in Mobile Systems (Lab 15 / M4)
- **Authors:** Stoychev Kirilo, Rahimov Yusif
- **Supervisor:** Marcin Kacprowicz (UV)
- **Live Demo:** `https://kiyu-exchanger.store`

## Slide 2 — Project Objective & Scope
- End-to-end mobile currency exchange wallet using official **National Bank of Poland (NBP) Web API** rates.
- **Strict Client–Server Boundary:** Client handles presentation, offline cache, and retry UX; Spring Boot backend validates and records all authoritative state in PostgreSQL.
- **Simulated Virtual Funding:** Explicitly labeled (`Simulated educational balance · No real money`, `is_simulated = true`).
- Bilingual **English (default) & Polish (`EN` / `PL`)** interface.

## Slide 3 — Architecture & Tech Stack
- **Mobile Client:** React Native + TypeScript + Expo SDK 52 (Android `.apk`, Expo Go, iOS/Android PWA)
- **Web Service:** Java 21 + Spring Boot 3.4 (Spring Security JWT, Spring Data JPA, `RestClient`)
- **Database:** PostgreSQL 17 + Flyway (`V1__init_schema.sql`)
- **Networking & Edge:** Podman (`mce-postgres`, `mce-backend`, `mce-web` Nginx) + Cloudflare Named Tunnel (`https://kiyu-exchanger.store`)

## Slide 4 — Normal User Flow (Mobile → Service → DB)
1. **Register / Sign In:** `POST /api/auth/register` → creates user + `0.0000 PLN` wallet → returns JWT.
2. **Simulated Top-Up:** `POST /api/wallets/top-up` → credits virtual `PLN`, records `SIMULATED_TOP_UP`.
3. **Live & Historical NBP Rates:** `GET /api/rates/current` (Tables A & C) + `GET /api/rates/{code}/history?days=30`.
4. **Buy / Sell Currency:** `POST /api/exchange/buy` & `/sell` → server applies NBP rate, updates wallets & `transactions` ledger.

## Slide 5 — Unreliable Mobile Connectivity & Recovery
- **Detection:** `@react-native-community/netinfo` + API reachability checks → instant `OfflineBanner`.
- **Caching:** `AsyncStorage` stores rates, wallets, and activity with timestamps; backend stores `exchange_rates_cache` (`NBP_CACHE_FALLBACK`, `stale: true`) if `api.nbp.pl` fails.
- **Bounded Timeouts:** Mobile `AbortController` (10 s) + backend NBP `RestClient` (5 s connect / 8 s read).
- **Idempotent Retries:** UUID `Idempotency-Key` persisted in `AsyncStorage` (`PendingRetryCard`) and `idempotency_records` (SHA-256 request hash); duplicate retries replay stored `200 OK`, mismatched payloads return `409 Conflict`.

## Slide 6 — Consistency & Authoritative Server Record
- Client **never** sends exchange rates or final PLN totals.
- `@Transactional` + `PESSIMISTIC_WRITE` (`SELECT ... FOR UPDATE`) lock `PLN` and target currency rows in deterministic order.
- Fixed-point `NUMERIC(19,4)` / `NUMERIC(19,6)` arithmetic with `CHECK (balance >= 0)` DB constraint.

## Slide 7 — Verification & Live Evidence
- **Backend Integration Tests (`./mvnw test`):** 3/3 passed (Auth, Simulated Top-Up, Idempotency Replay & `409` Conflict, Authoritative Buy/Sell, `422` Balance Guard, NBP Cache Fallback).
- **Mobile Verification (`npm run typecheck && npm test`):** 0 TypeScript errors, 5/5 Jest tests passed.
- **Live PostgreSQL Recovery Proof:** Verified `m4-topup-uuid-0001` & `m4-buy-uuid-0001` replay producing single authoritative rows (`wallets`, `transactions`, `idempotency_records`).

## Slide 8 — Limitations & Future Extensions
- **Limitations:** Simulated funds only; ±1% derived spread for non-Table-C currencies; historical charts require connectivity; self-hosted server must be online for public URL.
- **Extensions:** Automated limit/target-rate orders, biometric login (`expo-local-authentication`), push rate alerts, P2P virtual transfers.
