#!/bin/bash
# ──────────────────────────────────────────────────
# Renew self-signed certificate
# Usage: sudo bash scripts/renew-cert.sh [hostname] [days]
# Default: current hostname, 365 days
# ──────────────────────────────────────────────────

set -euo pipefail

CERT_DIR="/etc/nginx/ssl"
HOSTNAME="${1:-$(openssl x509 -in $CERT_DIR/cms-voice-trainer.crt -noout -subject 2>/dev/null | sed 's/.*CN = //' || hostname -f)}"
DAYS="${2:-365}"

echo "Renewing certificate for: $HOSTNAME ($DAYS days)"

# Build SAN config
cat > /tmp/cms-ssl-renew.cnf << EOF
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

EC2_IP=$(curl -sf --connect-timeout 2 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true)
[ -n "$EC2_IP" ] && echo "IP.2 = $EC2_IP" >> /tmp/cms-ssl-renew.cnf
PRIV_IP=$(curl -sf --connect-timeout 2 http://169.254.169.254/latest/meta-data/local-ipv4 2>/dev/null || true)
[ -n "$PRIV_IP" ] && echo "IP.3 = $PRIV_IP" >> /tmp/cms-ssl-renew.cnf

# Backup old cert
cp "$CERT_DIR/cms-voice-trainer.crt" "$CERT_DIR/cms-voice-trainer.crt.bak.$(date +%Y%m%d)"

# Generate new cert
openssl req -x509 -nodes \
  -days "$DAYS" \
  -newkey rsa:2048 \
  -keyout "$CERT_DIR/cms-voice-trainer.key" \
  -out "$CERT_DIR/cms-voice-trainer.crt" \
  -config /tmp/cms-ssl-renew.cnf

chmod 600 "$CERT_DIR/cms-voice-trainer.key"
rm -f /tmp/cms-ssl-renew.cnf

# Reload Nginx
nginx -t && systemctl reload nginx

echo ""
echo "Certificate renewed. New expiry:"
openssl x509 -in "$CERT_DIR/cms-voice-trainer.crt" -noout -dates | sed 's/^/  /'
echo ""
