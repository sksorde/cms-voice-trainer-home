#!/bin/bash
# ──────────────────────────────────────────────────
# CMS Voice Training — Nginx SSL Setup
# Generates self-signed certificate and configures
# Nginx as HTTPS reverse proxy to the voice trainer
#
# Usage: sudo bash scripts/setup-ssl-nginx.sh [hostname]
# Example: sudo bash scripts/setup-ssl-nginx.sh voice-training.cms-ai.internal
#
# If no hostname given, uses the EC2 public hostname
# ──────────────────────────────────────────────────

set -euo pipefail

CERT_DIR="/etc/nginx/ssl"
SNIPPET_DIR="/etc/nginx/snippets"
CONF_DIR="/etc/nginx/conf.d"
SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CERT_DAYS=365

# ── Determine hostname ──
if [ $# -ge 1 ]; then
  HOSTNAME="$1"
else
  # Try EC2 metadata for public hostname
  HOSTNAME=$(curl -sf --connect-timeout 2 http://169.254.169.254/latest/meta-data/public-hostname 2>/dev/null || true)
  if [ -z "$HOSTNAME" ]; then
    # Try public IP
    HOSTNAME=$(curl -sf --connect-timeout 2 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true)
  fi
  if [ -z "$HOSTNAME" ]; then
    HOSTNAME=$(hostname -f)
  fi
fi

echo ""
echo "═══════════════════════════════════════════════════"
echo " CMS Voice Training — Nginx HTTPS Setup"
echo "═══════════════════════════════════════════════════"
echo " Hostname: $HOSTNAME"
echo " Cert validity: $CERT_DAYS days"
echo ""

# ── Check Nginx is installed ──
if ! command -v nginx &>/dev/null; then
  echo "[!] Nginx not found. Installing..."
  if [ -f /etc/os-release ]; then
    . /etc/os-release
    if [ "$ID" = "amzn" ]; then
      yum install -y nginx
    elif [ "$ID" = "ubuntu" ]; then
      apt-get update && apt-get install -y nginx
    fi
  fi
fi

# ── Create directories ──
echo "[1/6] Creating directories..."
mkdir -p "$CERT_DIR"
mkdir -p "$SNIPPET_DIR"
chmod 700 "$CERT_DIR"

# ── Generate DH parameters (if not exists) ──
if [ ! -f "$CERT_DIR/dhparam.pem" ]; then
  echo "[2/6] Generating DH parameters (2048-bit) — this takes ~30 seconds..."
  openssl dhparam -out "$CERT_DIR/dhparam.pem" 2048 2>/dev/null
else
  echo "[2/6] DH parameters already exist, skipping."
fi

# ── Generate self-signed certificate ──
echo "[3/6] Generating self-signed certificate for: $HOSTNAME"

# Create OpenSSL config with SAN (required for modern Chrome)
cat > /tmp/cms-ssl.cnf << EOF
[req]
default_bits       = 2048
prompt             = no
default_md         = sha256
x509_extensions    = v3_req
distinguished_name = dn

[dn]
C  = GB
ST = West Yorkshire
L  = Leeds
O  = DWP CMS AI Factory
OU = Voice Training
CN = $HOSTNAME

[v3_req]
subjectAltName = @alt_names
basicConstraints = CA:FALSE
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth

[alt_names]
DNS.1 = $HOSTNAME
DNS.2 = localhost
IP.1  = 127.0.0.1
EOF

# Check for existing IP and add as SAN
EC2_IP=$(curl -sf --connect-timeout 2 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true)
if [ -n "$EC2_IP" ]; then
  echo "IP.2  = $EC2_IP" >> /tmp/cms-ssl.cnf
  echo "  Added EC2 public IP to SANs: $EC2_IP"
fi

PRIVATE_IP=$(curl -sf --connect-timeout 2 http://169.254.169.254/latest/meta-data/local-ipv4 2>/dev/null || true)
if [ -n "$PRIVATE_IP" ]; then
  echo "IP.3  = $PRIVATE_IP" >> /tmp/cms-ssl.cnf
  echo "  Added EC2 private IP to SANs: $PRIVATE_IP"
fi

openssl req -x509 -nodes \
  -days $CERT_DAYS \
  -newkey rsa:2048 \
  -keyout "$CERT_DIR/cms-voice-trainer.key" \
  -out "$CERT_DIR/cms-voice-trainer.crt" \
  -config /tmp/cms-ssl.cnf

chmod 600 "$CERT_DIR/cms-voice-trainer.key"
chmod 644 "$CERT_DIR/cms-voice-trainer.crt"
rm -f /tmp/cms-ssl.cnf

echo "  Certificate: $CERT_DIR/cms-voice-trainer.crt"
echo "  Private key: $CERT_DIR/cms-voice-trainer.key"

# ── Install SSL params snippet ──
echo "[4/6] Installing SSL configuration..."
cp "$SCRIPT_DIR/ssl-params.conf" "$SNIPPET_DIR/ssl-params.conf"

# ── Install site config ──
echo "[5/6] Installing site configuration..."

# Remove default configs that might conflict
rm -f /etc/nginx/conf.d/default.conf
rm -f /etc/nginx/sites-enabled/default 2>/dev/null || true

# If there's an existing cms config from setup-ec2.sh, back it up
if [ -f "$CONF_DIR/cms-voice-trainer.conf" ]; then
  cp "$CONF_DIR/cms-voice-trainer.conf" "$CONF_DIR/cms-voice-trainer.conf.bak.$(date +%s)"
fi

cp "$SCRIPT_DIR/cms-voice-trainer.conf" "$CONF_DIR/cms-voice-trainer.conf"

# ── Test and restart ──
echo "[6/6] Testing and restarting Nginx..."
nginx -t

systemctl enable nginx
systemctl restart nginx

# ── Verify ──
echo ""
echo "═══════════════════════════════════════════════════"
echo " Setup complete!"
echo "═══════════════════════════════════════════════════"
echo ""
echo " Certificate details:"
openssl x509 -in "$CERT_DIR/cms-voice-trainer.crt" -noout \
  -subject -dates -ext subjectAltName 2>/dev/null | sed 's/^/   /'
echo ""
echo " URLs:"
echo "   https://$HOSTNAME  (voice + mic enabled)"
if [ -n "$EC2_IP" ]; then
  echo "   https://$EC2_IP   (direct IP access)"
fi
echo "   http://$HOSTNAME   (redirects to HTTPS)"
echo ""
echo " Health check:"
echo "   curl -k https://localhost/api/health"
echo ""
echo " ┌───────────────────────────────────────────────┐"
echo " │  BROWSER NOTE                                 │"
echo " │  Self-signed certs trigger a browser warning. │"
echo " │  Chrome: click 'Advanced' → 'Proceed to...'  │"
echo " │  The mic will work after accepting the cert.  │"
echo " └───────────────────────────────────────────────┘"
echo ""

# ── Quick health test ──
sleep 1
HEALTH=$(curl -sk https://localhost/api/health 2>/dev/null || echo '{"status":"not reachable — is cms-voice-trainer service running?"}')
echo " Health: $HEALTH"
echo ""
