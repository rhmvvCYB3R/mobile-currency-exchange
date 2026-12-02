#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

echo "[1/5] Ensuring Podman network mce-net exists..."
podman network exists mce-net || podman network create mce-net

echo "[2/5] Starting PostgreSQL (mce-postgres)..."
podman rm -f mce-postgres >/dev/null 2>&1 || true
podman run -d \
  --name mce-postgres \
  --network mce-net \
  -e POSTGRES_DB=currency_exchange \
  -e POSTGRES_USER=mce_user \
  -e POSTGRES_PASSWORD=mce_password \
  -p 5432:5432 \
  -v mce_postgres_data:/var/lib/postgresql/data \
  docker.io/library/postgres:17 >/dev/null

for i in $(seq 1 25); do
  if podman exec mce-postgres pg_isready -U mce_user -d currency_exchange >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "[3/5] Building Podman images (mce-backend, mce-web)..."
podman build -t mce-backend ./backend
podman build -t mce-web ./mobile

echo "[4/5] Starting Spring Boot backend & Nginx web app..."
podman rm -f mce-backend mce-web mce-cloudflared >/dev/null 2>&1 || true

podman run -d \
  --name mce-backend \
  --network mce-net \
  -e DB_URL=jdbc:postgresql://mce-postgres:5432/currency_exchange \
  -e DB_USERNAME=mce_user \
  -e DB_PASSWORD=mce_password \
  -p 8080:8080 \
  mce-backend >/dev/null

podman run -d \
  --name mce-web \
  --network mce-net \
  -p 8090:80 \
  mce-web >/dev/null

echo "[5/5] Starting Cloudflare Tunnel (cloudflared)..."
if [ -n "${CLOUDFLARE_TUNNEL_TOKEN:-}" ]; then
  podman run -d \
    --name mce-cloudflared \
    --network mce-net \
    --restart unless-stopped \
    docker.io/cloudflare/cloudflared:latest \
    tunnel --no-autoupdate run --token "$CLOUDFLARE_TUNNEL_TOKEN" >/dev/null
  echo ""
  echo "============================================================"
  echo " Local Web UI:    http://localhost:8090"
  echo " Local Backend:   http://localhost:8080/api/health"
  echo " Permanent Tunnel active via CLOUDFLARE_TUNNEL_TOKEN"
  echo "============================================================"
  exit 0
fi

podman run -d \
  --name mce-cloudflared \
  --network mce-net \
  docker.io/cloudflare/cloudflared:latest \
  tunnel --no-autoupdate --url http://mce-web:80 >/dev/null

for i in $(seq 1 25); do
  URL=$(podman logs mce-cloudflared 2>&1 | grep -oE 'https://[a-zA-Z0-9.-]+\.trycloudflare\.com' | head -n 1 || true)
  if [ -n "$URL" ]; then
    echo ""
    echo "============================================================"
    echo " Local Web UI:    http://localhost:8090"
    echo " Local Backend:   http://localhost:8080/api/health"
    echo " Global HTTPS:    $URL"
    echo "============================================================"
    exit 0
  fi
  sleep 1
done

echo "Cloudflare tunnel started; check logs with: podman logs mce-cloudflared"
