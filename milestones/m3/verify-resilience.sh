#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-https://kiyu-exchanger.store}"
EMAIL="resilience_$(date +%s)@example.com"
TOPUP_KEY="m3-topup-$(date +%s)"
BUY_KEY="m3-buy-$(date +%s)"

echo "Target: $BASE_URL"
REG_JSON=$(curl -sf -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"fullName\":\"M3 Resilience Tester\",\"password\":\"password123\"}")
TOKEN=$(python3 -c "import sys,json; print(json.loads(sys.argv[1])['token'])" "$REG_JSON")

echo "1) Top-up 1000 PLN (first attempt)"
curl -sf -X POST "$BASE_URL/api/wallets/top-up" \
  -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $TOPUP_KEY" \
  -H "Content-Type: application/json" -d '{"amount":1000.00}' | head -c 220; echo ""

echo "2) Top-up 1000 PLN (duplicate retry with same Idempotency-Key)"
curl -sf -X POST "$BASE_URL/api/wallets/top-up" \
  -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $TOPUP_KEY" \
  -H "Content-Type: application/json" -d '{"amount":1000.00}' | head -c 220; echo ""

echo "3) Buy 25 EUR (first attempt)"
curl -sf -X POST "$BASE_URL/api/exchange/buy" \
  -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $BUY_KEY" \
  -H "Content-Type: application/json" -d '{"currencyCode":"EUR","foreignAmount":25.00}' | head -c 220; echo ""

echo "4) Buy 25 EUR (duplicate retry with same Idempotency-Key)"
curl -sf -X POST "$BASE_URL/api/exchange/buy" \
  -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $BUY_KEY" \
  -H "Content-Type: application/json" -d '{"currencyCode":"EUR","foreignAmount":25.00}' | head -c 220; echo ""

echo "5) Reuse BUY key with tampered payload (expect HTTP 409)"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/api/exchange/buy" \
  -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $BUY_KEY" \
  -H "Content-Type: application/json" -d '{"currencyCode":"EUR","foreignAmount":99.00}')
echo "Tampered retry HTTP status: $STATUS"

echo "6) Authoritative wallets & transaction count:"
curl -sf "$BASE_URL/api/wallets" -H "Authorization: Bearer $TOKEN"; echo ""
curl -sf "$BASE_URL/api/transactions" -H "Authorization: Bearer $TOKEN" | python3 -c "import sys,json; txs=json.load(sys.stdin); print('Transaction count:', len(txs))"
