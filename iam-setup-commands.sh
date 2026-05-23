# ════════════════════════════════════════════════════
# CMS Voice Trainer — IAM Role Setup
# Run these commands from your local machine or CloudShell
# ════════════════════════════════════════════════════

# ── Step 1: Create the IAM role ──
aws iam create-role \
  --role-name cms-voice-trainer-role \
  --assume-role-policy-document file://trust-policy.json \
  --description "CMS Voice Training Simulator - Bedrock and Transcribe access" \
  --tags Key=Project,Value=cms-voice-trainer Key=Team,Value=cms-ai-factory \
  --region eu-west-2

# ── Step 2: Attach the permissions policy ──
aws iam put-role-policy \
  --role-name cms-voice-trainer-role \
  --policy-name cms-voice-trainer-permissions \
  --policy-document file://permissions-policy.json

# ── Step 3: Create the instance profile ──
aws iam create-instance-profile \
  --instance-profile-name cms-voice-trainer-profile

# ── Step 4: Add the role to the instance profile ──
aws iam add-role-to-instance-profile \
  --instance-profile-name cms-voice-trainer-profile \
  --role-name cms-voice-trainer-role

# ── Step 5: Wait for IAM propagation ──
echo "Waiting 10 seconds for IAM propagation..."
sleep 10

# ── Step 6: Attach to your EC2 instance ──
# Replace i-0xxxxxxxxxxxx with your actual instance ID
aws ec2 associate-iam-instance-profile \
  --instance-id i-0xxxxxxxxxxxx \
  --iam-instance-profile Name=cms-voice-trainer-profile \
  --region eu-west-2

# ── Verify ──
aws iam get-role --role-name cms-voice-trainer-role --query 'Role.Arn' --output text
aws iam get-role-policy --role-name cms-voice-trainer-role --policy-name cms-voice-trainer-permissions
