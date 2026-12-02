# Database Schema Documentation

## Entity-Relationship Diagram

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
        timestamp created_at
    }

    WALLETS {
        bigint id PK
        bigint user_id FK
        varchar currency_code
        numeric balance
        bigint version
        timestamp updated_at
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
        timestamp created_at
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
        timestamp fetched_at
    }

    IDEMPOTENCY_RECORDS {
        bigint id PK
        bigint user_id FK
        varchar idempotency_key
        varchar endpoint
        varchar request_hash
        integer response_status
        text response_body
        timestamp created_at
    }
```

## Precision & Integrity Guarantees
- Monetary amounts use `NUMERIC(19, 4)` and exchange rates use `NUMERIC(19, 6)` to avoid floating-point rounding drift.
- `wallets` enforces `CHECK (balance >= 0)` and `UNIQUE (user_id, currency_code)`.
- `idempotency_records` enforces `UNIQUE (user_id, idempotency_key, endpoint)`.
- See [schema.sql](file:///home/nattvind/Desktop/mobile-currency-exchange/docs/schema.sql) and Flyway migration `V1__init_schema.sql` for exact DDL.
