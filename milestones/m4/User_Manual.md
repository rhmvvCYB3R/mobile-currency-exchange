# KIYU NBP — Short User Manual

## 1. Accessing & Installing the App
- **Live Web & PWA:** Open **`https://kiyu-exchanger.store`** in Chrome, Safari, or any desktop/mobile browser *(requires the host Podman server to be online)*.
  - **Install on iPhone (Safari):** Tap **Share** (`↑`) → **Add to Home Screen** → **Add**.
  - **Install on Android (Chrome):** Tap **Install** on the top banner (or `⋮` → **Install app**).
- **Native Mobile (Expo Go / Android APK):**
  - Launch `cd mobile && npx expo start`, scan the QR code in Expo Go, and tap **Server URL** on the login screen to set `https://kiyu-exchanger.store` (or your local backend IP).
  - Prebuilt standalone Android APKs connect automatically to `https://kiyu-exchanger.store`.

---

## 2. Registration & Sign In
1. On the **Sign up** tab, enter your **Full name**, **Email**, and **Password** (minimum 6 characters), then tap **Create account**.
2. Use the **`EN` / `PL`** toggle in the top bar at any time to switch between **English** and **Polish**.

---

## 3. Virtual Card & Simulated Funding (**Home**)
1. Your **Home** tab displays your **Total balance** in `PLN`, quick actions (**Add money**, **Exchange**, **Rates**, **Info**), the **KIYU NBP** virtual card, and your currency **Accounts**.
2. Tap **Show details** on the virtual card to toggle masked/visible simulated card number and CVV.
3. Tap **Add money**, choose a preset (`+100`, `+500`, `+1000`, `+5000`) or enter a custom amount, and confirm **Add virtual PLN**. All balances are virtual and explicitly marked **Simulated**.

---

## 4. Checking NBP Rates & Historical Charts (**Rates**)
1. Open the **Rates** tab to view live **NBP Table A / C** rates (`Sell` / `Bid` and `Buy` / `Ask`).
2. Use the search bar to filter currencies (e.g., `EUR`, `USD`, `GBP`, `CHF`).
3. Tap any currency row to view its **7D / 30D / 90D** historical SVG chart, Low/High/Change statistics, and quick **Buy** / **Sell** shortcuts.

---

## 5. Buying & Selling Currencies (**Exchange**)
1. Open **Exchange**, choose **Buy** or **Sell** (or tap the center swap `⇅` icon), and select a currency pill.
2. Enter the foreign currency amount; the estimated `PLN` equivalent updates automatically using the current NBP rate.
3. Tap **Buy / Sell** — the backend validates your balance atomically and updates your wallets.

---

## 6. Activity History & Project Info (**Activity** / **Info**)
- **Activity:** Lists all simulated top-ups (`Simulated`), purchases, and sales chronologically with exact applied NBP rates.
- **Info:** Displays the educational project disclaimer, creators (**Stoychev Kirilo**, **Rahimov Yusif**), technology stack, `EN`/`PL` switcher, API connectivity status, rate cache timestamp, **Server URL** configuration, and **Log out**.

---

## 7. Unreliable Connectivity & Safe Retry
- If internet access drops, a red **Offline** banner appears and cached NBP rates/wallets remain visible.
- If a top-up or exchange times out mid-request, an **Unconfirmed request** card appears with **Retry Safely**, re-sending the exact same `Idempotency-Key` so you are never charged twice.
