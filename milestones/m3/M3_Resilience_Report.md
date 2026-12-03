# Milestone M3 — Network-Resilient Application & Failure-Test Evidence (Teaching Week 13)

**Subject:** Networking Issues in Mobile Systems (`NIMB2026`)  
**Project:** Project A — Mobile Currency Exchange System (**KIYU NBP**)  
**Authors:** Stoychev Kirilo, Rahimov Yusif  
**Supervisor:** Marcin Kacprowicz (UV)

---

## 1. M3 Resilience Mechanisms Implemented

| Mechanism | Implementation Details | Files |
|---|---|---|
| **Client Request Timeout** | `AbortController` aborts any HTTP request exceeding `10,000 ms`, throwing `ApiClientError('NETWORK_TIMEOUT', ..., isConnectivityError=true)`. | [../../mobile/src/services/api.ts](../../mobile/src/services/api.ts) |
| **External API Timeout & Fallback** | `NbpApiClient` enforces 5 s connect / 8 s read timeouts; `RateService` serves `exchange_rates_cache` (`NBP_CACHE_FALLBACK`, `stale: true`) on NBP failure. | [../../backend/src/main/java/com/currencyexchange/service/RateService.java](../../backend/src/main/java/com/currencyexchange/service/RateService.java) |
| **Offline Detection & Cached View** | `@react-native-community/netinfo` drives `OfflineBanner`; `AsyncStorage` caches NBP rates (`cachedAt`), wallets, and transactions for offline viewing. | [../../mobile/src/context/NetworkContext.tsx](../../mobile/src/context/NetworkContext.tsx), [../../mobile/src/components/OfflineBanner.tsx](../../mobile/src/components/OfflineBanner.tsx) |
| **Reconnection Synchronisation** | `NetworkContext` and `AuthContext` re-fetch rates, wallets, and transaction history automatically when `isOnline` returns `true`. | [../../mobile/src/context/AuthContext.tsx](../../mobile/src/context/AuthContext.tsx) |
| **Safe Repetition (`Idempotency-Key`)** | Mobile persists `PendingIdempotentAction` in `AsyncStorage` and offers **Retry Safely** (`PendingRetryCard`); backend checks `idempotency_records` + SHA-256 `request_hash`. | [../../backend/src/main/java/com/currencyexchange/service/IdempotencyService.java](../../backend/src/main/java/com/currencyexchange/service/IdempotencyService.java), [../../mobile/src/components/PendingRetryCard.tsx](../../mobile/src/components/PendingRetryCard.tsx) |
| **Concurrency & Balance Consistency** | `@Transactional` + `PESSIMISTIC_WRITE` (`SELECT ... FOR UPDATE`) on `wallets`, `NUMERIC(19,4)`, `CHECK (balance >= 0)`. | [../../backend/src/main/java/com/currencyexchange/service/ExchangeService.java](../../backend/src/main/java/com/currencyexchange/service/ExchangeService.java) |

---

## 2. Reproducible Failure-Test Evidence

To reproduce the network-retry and idempotency verification against a running backend (`http://localhost:8080` or `https://kiyu-exchanger.store`):
```bash
./milestones/m3/verify-resilience.sh
```

### Observed Live Test Output (2026-12-03, `https://kiyu-exchanger.store` → `mce-backend` → `mce-postgres`)
1. **Simulated Top-Up + Duplicate Retry (`Idempotency-Key: m4-topup-uuid-0001`):**
   - First `POST /api/wallets/top-up` (`1000.00 PLN`) → `HTTP 200`, transaction `id=42`, balance `1000.0000 PLN`.
   - Second `POST /api/wallets/top-up` (simulating retry after client timeout) → `HTTP 200`, returned identical `id=42`, balance remained `1000.0000 PLN`.
2. **Authoritative Buy + Duplicate Retry + Tamper Guard (`Idempotency-Key: m4-buy-uuid-0001`):**
   - First `POST /api/exchange/buy` (`50.00 EUR`) → `HTTP 200`, rate `4.465200` (`NBP-C`), debited `223.2600 PLN`, credited `50.0000 EUR`, transaction `id=43`.
   - Retry with same `Idempotency-Key` → `HTTP 200`, returned identical `id=43` (`EUR=50.0000`, `PLN=776.7400`).
   - Reusing `m4-buy-uuid-0001` with `99.00 EUR` → rejected with `HTTP 409 Conflict` (`IDEMPOTENCY_CONFLICT`).
3. **Authoritative PostgreSQL State (`mce-postgres`):**
   - `wallets`: `EUR = 50.0000 (version 1)`, `PLN = 776.7400 (version 2)`
   - `transactions`: 2 rows (`id=42 SIMULATED_TOP_UP`, `id=43 BUY`)
   - `idempotency_records`: 2 rows (`3ac723a4c3223306...`, `2c5563e56591701f...`, status `200`)
4. **NBP API Outage Fallback Test (`CurrencyExchangeIntegrationTest.ratesEndpointFallsBackToCachedRatesWhenNbpFails`):**
   - Verified via `./mvnw test`: after priming `exchange_rates_cache`, mocking `NbpApiClient` to throw `RuntimeException("NBP timeout")` returns `HTTP 200` with `source: "NBP_CACHE_FALLBACK"` and `stale: true`.
