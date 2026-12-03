# Milestone M4 — Live Demonstration Checklist (Lab 15)

**Live Hosted App:** `https://kiyu-exchanger.store` *(requires host Podman server online)*  
**Local Backup URLs:** `http://localhost:8090` (Nginx + Backend) · `http://localhost:8080/api/health`

## 1. Normal User Flow (Mobile → Service → PostgreSQL)
1. Open `https://kiyu-exchanger.store` (or Android APK / Expo Go) and show `EN` / `PL` language switcher.
2. Register a fresh user account and sign in (JWT issued, `0.0000 PLN` wallet created).
3. Credit simulated funds (`+1000 PLN`), point out **Simulated educational balance · No real money**, and reveal details on the **KIYU NBP** virtual card.
4. Open **Rates**, inspect NBP Table A/C rates, and tap `EUR` to display the `30D` historical SVG chart.
5. Open **Exchange**, buy `50 EUR`, then sell `10 EUR`; verify updated balances in **Home** and ledger rows in **Activity**.
6. Optionally verify the exact rows in PostgreSQL:
   ```bash
   podman exec mce-postgres psql -U mce_user -d currency_exchange \
     -c "SELECT id, type, source_currency, target_currency, source_amount, target_amount, is_simulated, idempotency_key FROM transactions ORDER BY id DESC LIMIT 5;"
   ```

## 2. Unreliable Connectivity & Idempotent Recovery Demo
1. Disconnect network / enable **Offline** in browser DevTools → show red **OfflineBanner** and cached NBP rates/wallets still readable.
2. Temporarily stop backend (`podman stop mce-backend`), tap **Buy**, wait for 10 s timeout (or immediate network error) → **Unconfirmed request / Retry Safely** card appears with the persisted `Idempotency-Key`.
3. Restart backend (`podman start mce-backend`), tap **Retry Safely** → request succeeds and updates balances without duplicate charges.
4. Run `./milestones/m3/verify-resilience.sh` to show duplicate retry replay (`200`) and tampered payload rejection (`409 Conflict`).

## 3. Architecture, Consistency & Limitations Q&A
- Open [Presentation.html](Presentation.html) (or [M4_Final_Report.pdf](M4_Final_Report.pdf)) to walk through slides 1–8.
