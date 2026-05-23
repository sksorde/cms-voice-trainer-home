#!/bin/bash
# ──────────────────────────────────────────────────
# CMS Voice Training — IAM Role Setup for Bedrock
# Creates IAM role + instance profile for EC2 to call Bedrock
#
# Usage: bash scripts/setup-iam-role.sh [role-name] [instance-id]
#
# Examples:
#   bash scripts/setup-iam-role.sh
#   bash scripts/setup-iam-role.sh cms-voice-trainer-role
#   bash scripts/setup-iam-role.sh cms-voice-trainer-role i-0abc123def456789
# ──────────────────────────────────────────────────

set -euo pipefail

ROLE_NAME="${1:-cms-voice-trainer-role}"
INSTANCE_ID="${2:-}"
PROFILE_NAME="${ROLE_NAME}-profile"
POLICY_NAME="cms-voice-trainer-bedrock"
REGION="${AWS_REGION:-eu-west-2}"
SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo ""
echo "═══════════════════════════════════════════"
echo " CMS Voice Training — IAM Setup"
echo "═══════════════════════════════════════════"
echo " Role:     $ROLE_NAME"
echo " Profile:  $PROFILE_NAME"
echo " Region:   $REGION"
echo ""

# ── Check AWS CLI ──
if ! command -v aws &>/dev/null; then
  echo "[!] AWS CLI not found. Install: https://docs.aws.amazon.com/cli/latest/userguide/install-cliv2.html"
  exit 1
fi

# ── Check caller identity ──
echo "[1/5] Checking AWS credentials..."
CALLER=$(aws sts get-caller-identity --query 'Arn' --output text 2>/dev/null || true)
if [ -z "$CALLER" ]; then
  echo "[!] No valid AWS credentials. Configure with: aws configure"
  exit 1
fi
echo "  Authenticated as: $CALLER"

# ── Create IAM Role ──
echo "[2/5] Creating IAM role: $ROLE_NAME"
if aws iam get-role --role-name "$ROLE_NAME" &>/dev/null; then
  echo "  Role already exists, skipping creation."
else
  aws iam create-role \
    --role-name "$ROLE_NAME" \
    --assume-role-policy-document "file://$SCRIPT_DIR/iam/ec2-trust-policy.json" \
    --description "CMS Voice Training Simulator — Bedrock access for EC2" \
    --tags Key=Project,Value=cms-voice-trainer Key=Team,Value=cms-ai-factory \
    --query 'Role.Arn' --output text
  echo "  Role created."
fi

# ── Attach Bedrock policy ──
echo "[3/5] Attaching Bedrock invoke policy..."

# Create inline policy (or update if exists)
aws iam put-role-policy \
  --role-name "$ROLE_NAME" \
  --policy-name "$POLICY_NAME" \
  --policy-document "file://$SCRIPT_DIR/iam/bedrock-invoke-policy.json"
echo "  Policy attached: $POLICY_NAME"

# ── Create instance profile ──
echo "[4/5] Creating instance profile: $PROFILE_NAME"
if aws iam get-instance-profile --instance-profile-name "$PROFILE_NAME" &>/dev/null; then
  echo "  Instance profile already exists, skipping."
else
  aws iam create-instance-profile \
    --instance-profile-name "$PROFILE_NAME"

  # Add role to profile
  aws iam add-role-to-instance-profile \
    --instance-profile-name "$PROFILE_NAME" \
    --role-name "$ROLE_NAME"

  echo "  Instance profile created and role attached."
  echo "  Waiting 10s for IAM propagation..."
  sleep 10
fi

# ── Attach to EC2 instance ──
if [ -n "$INSTANCE_ID" ]; then
  echo "[5/5] Attaching instance profile to: $INSTANCE_ID"

  # Check if instance already has a profile
  CURRENT_PROFILE=$(aws ec2 describe-iam-instance-profile-associations \
    --filters "Name=instance-id,Values=$INSTANCE_ID" "Name=state,Values=associated" \
    --query 'IamInstanceProfileAssociations[0].AssociationId' --output text 2>/dev/null || echo "None")

  if [ "$CURRENT_PROFILE" != "None" ] && [ -n "$CURRENT_PROFILE" ]; then
    echo "  Replacing existing profile association: $CURRENT_PROFILE"
    aws ec2 replace-iam-instance-profile-association \
      --association-id "$CURRENT_PROFILE" \
      --iam-instance-profile Name="$PROFILE_NAME"
  else
    aws ec2 associate-iam-instance-profile \
      --instance-id "$INSTANCE_ID" \
      --iam-instance-profile Name="$PROFILE_NAME"
  fi
  echo "  Instance profile attached. Credentials available in ~30 seconds."
else
  echo "[5/5] No instance ID provided — attach manually:"
  echo ""
  echo "  # Via CLI:"
  echo "  aws ec2 associate-iam-instance-profile \\"
  echo "    --instance-id i-0your-instance-id \\"
  echo "    --iam-instance-profile Name=$PROFILE_NAME"
  echo ""
  echo "  # Or in the console:"
  echo "  EC2 → Instance → Actions → Security → Modify IAM role"
  echo "  Select: $PROFILE_NAME"
fi

echo ""
echo "═══════════════════════════════════════════"
echo " IAM setup complete"
echo "═══════════════════════════════════════════"
echo ""
echo " Role ARN:"
aws iam get-role --role-name "$ROLE_NAME" --query 'Role.Arn' --output text
echo ""
echo " Permissions granted:"
echo "   bedrock:InvokeModel"
echo "   bedrock:InvokeModelWithResponseStream"
echo "   bedrock:ListFoundationModels"
echo "   bedrock:GetFoundationModel"
echo ""
echo " Models allowed:"
echo "   anthropic.claude-sonnet-4-20250514-v1:0"
echo "   anthropic.claude-3-5-sonnet-20241022-v2:0"
echo "   anthropic.claude-3-5-haiku-20241022-v1:0"
echo "   anthropic.claude-haiku-4-5-20251001-v1:0"
echo ""
echo " IMPORTANT: Also enable model access in the Bedrock console:"
echo "   https://$REGION.console.aws.amazon.com/bedrock/home?region=$REGION#/modelaccess"
echo ""
