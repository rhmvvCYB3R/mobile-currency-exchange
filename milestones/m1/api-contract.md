# M1 — REST API Contract Outline

**Base URL:** `https://kiyu-exchanger.store` (or `http://localhost:8080` locally)  
**Auth Header:** `Authorization: Bearer <JWT>` (for protected endpoints)  
**Idempotency Header:** `Idempotency-Key: <UUIDv4>` (required on `POST /api/wallets/top-up`, `/api/exchange/buy`, `/api/exchange/sell`)

| Method | Endpoint | Auth | Request Body | Success Response | Error Codes |
|---|---|---|---|---|---|
| `GET` | `/api/health` | Public | — | `200`: `{ status, service, timestamp }` | — |
| `POST` | `/api/auth/register` | Public | `{ email, fullName, password }` | `201`: `{ token, tokenType, user }` | `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS` |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200`: `{ token, tokenType, user }` | `401 INVALID_CREDENTIALS` |
| `GET` | `/api/auth/me` | JWT | — | `200`: `{ id, email, fullName, createdAt }` | `401 UNAUTHORIZED` |
| `GET` | `/api/rates/current?refresh=false` | Public | — | `200`: `{ baseCurrency, source, stale, fetchedAt, rates[] }` | `503 NBP_UNAVAILABLE` |
| `GET` | `/api/rates/{currency}/history?days=30` | Public | — | `200`: `{ currencyCode, currencyName, baseCurrency, daysRequested, source, history[] }` | `503 NBP_HISTORY_UNAVAILABLE` |
| `GET` | `/api/wallets` | JWT | — | `200`: `[{ currencyCode, balance, updatedAt }]` | `401 UNAUTHORIZED` |
| `POST` | `/api/wallets/top-up` | JWT + Key | `{ amount }` | `200`: `{ simulated: true, notice, transaction, wallets[] }` | `400 MISSING_IDEMPOTENCY_KEY`, `400 TOP_UP_LIMIT_EXCEEDED`, `409 IDEMPOTENCY_CONFLICT` |
| `POST` | `/api/exchange/buy` | JWT + Key | `{ currencyCode, foreignAmount }` | `200`: `{ transaction, wallets[] }` | `400 INVALID_CURRENCY`, `409 IDEMPOTENCY_CONFLICT`, `422 INSUFFICIENT_PLN_BALANCE` |
| `POST` | `/api/exchange/sell` | JWT + Key | `{ currencyCode, foreignAmount }` | `200`: `{ transaction, wallets[] }` | `400 INVALID_CURRENCY`, `409 IDEMPOTENCY_CONFLICT`, `422 INSUFFICIENT_CURRENCY_BALANCE` |
| `GET` | `/api/transactions` | JWT | — | `200`: `[{ id, type, sourceCurrency, targetCurrency, sourceAmount, targetAmount, exchangeRate, simulated, status, idempotencyKey, createdAt }]` | `401 UNAUTHORIZED` |
