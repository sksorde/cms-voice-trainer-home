#!/bin/bash
# ──────────────────────────────────────────────────
# Migrate from self-signed to Let's Encrypt (Certbot)
# Usage: sudo bash scripts/migrate-to-certbot.sh your-domain.com [email]
# ──────────────────────────────────────────────────

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: sudo bash scripts/migrate-to-certbot.sh <domain> [email]"
  echo "Example: sudo bash scripts/migrate-to-certbot.sh voice-training.cms-ai.gov.uk admin@dwp.gov.uk"
  exit 1
fi

DOMAIN="$1"
EMAIL="${2:-}"
CONF="/etc/nginx/conf.d/cms-voice-trainer.conf"

echo "═══════════════════════════════════════════"
echo " Migrating to Let's Encrypt: $DOMAIN"
echo "═══════════════════════════════════════════"

# ── Install Certbot ──
echo "[1/4] Installing Certbot..."
if [ -f /etc/os-release ]; then
  . /etc/os-release
  if [ "$ID" = "amzn" ]; then
    yum install -y certbot python3-certbot-nginx
  elif [ "$ID" = "ubuntu" ]; then
    apt-get update && apt-get install -y certbot python3-certbot-nginx
  fi
fi

# ── Update Nginx server_name ──
echo "[2/4] Updating Nginx config with domain..."
sed -i "s/server_name _;/server_name $DOMAIN;/g" "$CONF"
nginx -t && systemctl reload nginx

# ── Run Certbot ──
echo "[3/4] Obtaining certificate..."
CERTBOT_OPTS="--nginx -d $DOMAIN --non-interactive --agree-tos"
if [ -n "$EMAIL" ]; then
  CERTBOT_OPTS="$CERTBOT_OPTS --email $EMAIL"
else
  CERTBOT_OPTS="$CERTBOT_OPTS --register-unsafely-without-email"
fi

certbot $CERTBOT_OPTS

# ── Enable OCSP stapling now we have a real cert ──
echo "[4/4] Enabling OCSP stapling..."
SNIPPET="/etc/nginx/snippets/ssl-params.conf"
sed -i 's/^# ssl_stapling/ssl_stapling/' "$SNIPPET"
sed -i 's/^# resolver/resolver/' "$SNIPPET"

nginx -t && systemctl reload nginx

# ── Set up auto-renewal ──
echo "Setting up auto-renewal..."
certbot renew --dry-run

echo ""
echo "═══════════════════════════════════════════"
echo " Migration complete!"
echo "═══════════════════════════════════════════"
echo ""
echo " Live at: https://$DOMAIN"
echo " Certificate auto-renews via Certbot timer."
echo ""
echo " Old self-signed certs still in /etc/nginx/ssl/"
echo " (safe to remove if no longer needed)"
echo ""
