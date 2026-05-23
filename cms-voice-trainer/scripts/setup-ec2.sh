#!/bin/bash
# ──────────────────────────────────────────────────
# CMS Voice Training Simulator — EC2 Setup Script
# Run once on a fresh Amazon Linux 2023 or Ubuntu 24 EC2 instance
# Usage: sudo bash scripts/setup-ec2.sh
# ──────────────────────────────────────────────────

set -euo pipefail

APP_DIR="/opt/cms-voice-trainer"
APP_USER="cms-trainer"
NODE_VERSION="20"

echo "═══════════════════════════════════════════"
echo " CMS Voice Training — EC2 Setup"
echo "═══════════════════════════════════════════"

# ── Detect OS ──
if [ -f /etc/os-release ]; then
  . /etc/os-release
  OS=$ID
else
  echo "Cannot detect OS"; exit 1
fi

# ── Install Node.js ──
echo "[1/7] Installing Node.js ${NODE_VERSION}..."
if [ "$OS" = "amzn" ]; then
  curl -fsSL https://rpm.nodesource.com/setup_${NODE_VERSION}.x | bash -
  yum install -y nodejs
elif [ "$OS" = "ubuntu" ]; then
  curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
  apt-get install -y nodejs
fi
echo "  Node: $(node --version), npm: $(npm --version)"

# ── Install Nginx ──
echo "[2/8] Installing Nginx..."
if [ "$OS" = "amzn" ]; then
  yum install -y nginx
elif [ "$OS" = "ubuntu" ]; then
  apt-get install -y nginx
fi

# ── Install ffmpeg (required for Amazon Transcribe audio conversion) ──
echo "[3/8] Installing ffmpeg..."
if ! command -v ffmpeg &>/dev/null; then
  if [ "$OS" = "amzn" ]; then
    # Amazon Linux 2023
    yum install -y ffmpeg || {
      # Fallback: install from static build
      curl -sL https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz | tar xJ -C /tmp
      cp /tmp/ffmpeg-*-static/ffmpeg /usr/local/bin/
      chmod +x /usr/local/bin/ffmpeg
    }
  elif [ "$OS" = "ubuntu" ]; then
    apt-get install -y ffmpeg
  fi
fi
echo "  ffmpeg: $(ffmpeg -version 2>&1 | head -1)"

# ── Create app user ──
echo "[4/8] Creating app user..."
if ! id "$APP_USER" &>/dev/null; then
  useradd --system --shell /bin/false --home-dir "$APP_DIR" "$APP_USER"
fi

# ── Copy project files ──
echo "[4/7] Setting up application..."
mkdir -p "$APP_DIR"

# If running from the project directory
SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
if [ -f "$SCRIPT_DIR/package.json" ]; then
  cp -r "$SCRIPT_DIR"/* "$APP_DIR/"
  cp "$SCRIPT_DIR"/.env.example "$APP_DIR/.env.example" 2>/dev/null || true
  cp "$SCRIPT_DIR"/.gitignore "$APP_DIR/.gitignore" 2>/dev/null || true
fi

cd "$APP_DIR"

# Create .env from example if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "  ⚠️  IMPORTANT: Edit $APP_DIR/.env — set AWS_REGION and BEDROCK_MODEL_ID"
  echo "  If not using an instance role, also set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY"
  echo ""
fi

# ── Install dependencies and build ──
echo "[5/7] Installing dependencies and building..."
npm install --production=false
npm run build
npm prune --production
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"

# ── Create systemd service ──
echo "[6/7] Creating systemd service..."
cat > /etc/systemd/system/cms-voice-trainer.service << EOF
[Unit]
Description=CMS Voice Training Simulator
After=network.target

[Service]
Type=simple
User=${APP_USER}
WorkingDirectory=${APP_DIR}
EnvironmentFile=${APP_DIR}/.env
ExecStart=/usr/bin/node ${APP_DIR}/server.js
Restart=on-failure
RestartSec=5
StandardOutput=journal
StandardError=journal
SyslogIdentifier=cms-voice-trainer

# Security hardening
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=${APP_DIR}
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable cms-voice-trainer

# ── Configure Nginx reverse proxy ──
echo "[7/7] Configuring Nginx..."
cat > /etc/nginx/conf.d/cms-voice-trainer.conf << 'EOF'
server {
    listen 80;
    server_name _;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Permissions-Policy "microphone=(self)";

    # Proxy to Node app
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 120s;
    }

    # Cache static assets
    location /assets/ {
        proxy_pass http://127.0.0.1:3000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# Remove default nginx config if it conflicts
if [ "$OS" = "ubuntu" ]; then
  rm -f /etc/nginx/sites-enabled/default
fi

nginx -t
systemctl enable nginx
systemctl restart nginx

echo ""
echo "═══════════════════════════════════════════"
echo " Setup complete!"
echo "═══════════════════════════════════════════"
echo ""
echo " Next steps:"
echo "  1. Configure Bedrock: sudo nano $APP_DIR/.env"
echo "     (if using instance role, only AWS_REGION and BEDROCK_MODEL_ID needed)"
echo "  2. Start the service: sudo systemctl start cms-voice-trainer"
echo "  3. Check status:      sudo systemctl status cms-voice-trainer"
echo "  4. Verify Bedrock:    curl http://localhost:3000/api/health"
echo "  5. View logs:         sudo journalctl -u cms-voice-trainer -f"
echo ""
echo " The app will be available at http://<your-ec2-public-ip>"
echo ""
echo " ⚠️  For voice (microphone) to work, you need HTTPS."
echo "  See README.md for Certbot/SSL setup instructions."
echo ""
