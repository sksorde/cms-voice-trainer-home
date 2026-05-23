#!/bin/bash
# ──────────────────────────────────────────────────
# CMS Voice Training — Deploy/Update Script
# Run from the project root to push updates to EC2
# Usage: bash scripts/deploy.sh <ec2-host> [key.pem]
# Example: bash scripts/deploy.sh ec2-user@54.123.45.67 ~/.ssh/my-key.pem
# ──────────────────────────────────────────────────

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: bash scripts/deploy.sh <user@host> [key.pem]"
  echo "Example: bash scripts/deploy.sh ec2-user@54.123.45.67 ~/.ssh/cms-key.pem"
  exit 1
fi

HOST=$1
KEY_OPT=""
if [ $# -ge 2 ]; then
  KEY_OPT="-i $2"
fi

APP_DIR="/opt/cms-voice-trainer"
SSH="ssh $KEY_OPT $HOST"
SCP="scp $KEY_OPT"

echo "═══════════════════════════════════════════"
echo " Deploying to $HOST"
echo "═══════════════════════════════════════════"

# Build locally first
echo "[1/4] Building locally..."
npm run build

# Sync files (excluding node_modules, .env, .git)
echo "[2/4] Syncing files to EC2..."
rsync -avz --delete \
  -e "ssh $KEY_OPT" \
  --exclude 'node_modules' \
  --exclude '.env' \
  --exclude '.git' \
  ./ "$HOST:$APP_DIR/"

# Install deps and restart on remote
echo "[3/4] Installing dependencies on EC2..."
$SSH "cd $APP_DIR && npm install --production && sudo chown -R cms-trainer:cms-trainer $APP_DIR"

echo "[4/4] Restarting service..."
$SSH "sudo systemctl restart cms-voice-trainer"

echo ""
echo "Deployed! Checking health..."
sleep 2
$SSH "curl -s http://localhost:3000/api/health | python3 -m json.tool 2>/dev/null || echo 'Waiting for startup...'"
echo ""
echo "Done. App available at http://$HOST"
