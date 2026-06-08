#!/bin/bash
set -e

# -------- CONFIG --------
SOURCE_DIR="/home/ec2-user"
BUCKET_NAME="cms-voice-trainer"
S3_PREFIX="code-backups"
DATE=$(date +"%Y-%m-%d_%H-%M-%S")

BACKUP_DIR="/home/ec2-user/backups"
BACKUP_NAME="backup_$DATE.tar.gz"
BACKUP_FILE="$BACKUP_DIR/$BACKUP_NAME"

# -------- Ensure backup dir exists --------
mkdir -p "$BACKUP_DIR"

# -------- Check disk space --------
FREE_SPACE=$(df "$BACKUP_DIR" | awk 'NR==2 {print $4}')

if [ "$FREE_SPACE" -lt 1048576 ]; then
  echo "❌ Not enough disk space"
  exit 1
fi

# -------- Create archive --------
echo "Creating backup archive..."
tar --exclude='backups' \
    --exclude='.git' \
    --exclude='node_modules' \
    --exclude='*.log' \
    -czf "$BACKUP_FILE" -C "$SOURCE_DIR" \
    cms-voice-trainer cms-voice-trainer-nginx

# -------- Upload to S3 --------
echo "Uploading to S3..."
aws s3 cp "$BACKUP_FILE" s3://$BUCKET_NAME/$S3_PREFIX/$BACKUP_NAME

# -------- Clean up --------
rm "$BACKUP_FILE"

echo "✅ Backup completed successfully!"
