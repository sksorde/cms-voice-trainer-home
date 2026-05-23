# CMS Voice Training Simulator

AI-powered voice training for CMS caseworkers. An AI caller simulates real scenarios while the UI navigates Siebel-like screens in real time. Runs on **Amazon Bedrock** in eu-west-2 for DWP data residency compliance.

## Architecture

```
Caseworker browser (mic + speakers)
    │
    ├── Web Speech API (STT) → caseworker speech → text
    │
    ├── /api/chat → Express server → Amazon Bedrock (eu-west-2)
    │                                    │ Claude via InvokeModel
    │               caller response  ◄───┘
    │
    └── Web Speech API (TTS) → caller speaks aloud
```

The Express server calls Bedrock using IAM credentials (instance role or access keys). No API keys are exposed to the browser.

---

## 1. AWS prerequisites

### 1.1 Enable model access in Bedrock

Before anything else, enable Claude in the Bedrock console:

1. Go to **Bedrock** → **Model access** in eu-west-2
   https://eu-west-2.console.aws.amazon.com/bedrock/home?region=eu-west-2#/modelaccess
2. Request access to **Anthropic Claude** models
3. Wait for approval (usually instant for Claude)

### 1.2 Create IAM role for EC2

Run from your local machine (or CloudShell) with admin credentials:

```bash
cd cms-voice-trainer

# Creates role + instance profile + Bedrock policy
bash scripts/setup-iam-role.sh cms-voice-trainer-role

# Or with auto-attach to an existing instance:
bash scripts/setup-iam-role.sh cms-voice-trainer-role i-0abc123def456789
```

This creates:
- IAM role `cms-voice-trainer-role` with `bedrock:InvokeModel` permission
- Instance profile `cms-voice-trainer-role-profile`
- Scoped to specific Claude models in eu-west-2

The IAM policy (`iam/bedrock-invoke-policy.json`) grants:

```json
{
  "Action": ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
  "Resource": [
    "arn:aws:bedrock:eu-west-2::foundation-model/anthropic.claude-sonnet-4-20250514-v1:0",
    "arn:aws:bedrock:eu-west-2::foundation-model/anthropic.claude-3-5-sonnet-20241022-v2:0"
  ]
}
```

---

## 2. Local development

```bash
cd cms-voice-trainer
npm install
cp .env.example .env
```

Edit `.env` — for local dev, use access keys:

```env
AWS_REGION=eu-west-2
BEDROCK_MODEL_ID=anthropic.claude-sonnet-4-20250514-v1:0
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=wJal...
```

```bash
npm run dev
# → http://localhost:3000  (mic works on localhost without HTTPS)
```

---

## 3. Deploy to EC2

### 3.1 Launch instance

```bash
aws ec2 run-instances \
  --image-id ami-0c76bd4bd302b30ec \
  --instance-type t3.small \
  --key-name your-key-pair \
  --security-group-ids sg-xxxxxxxx \
  --iam-instance-profile Name=cms-voice-trainer-role-profile \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=cms-voice-trainer}]' \
  --region eu-west-2
```

Key points:
- **Instance type:** `t3.small` (2 vCPU, 2 GB)
- **Region:** `eu-west-2` (London)
- **IAM profile:** `cms-voice-trainer-role-profile` (from step 1.2)
- **Security group:** open ports 22, 80, 443

### 3.2 Deploy and setup

```bash
# Copy to EC2
scp -i key.pem -r cms-voice-trainer ec2-user@<IP>:/home/ec2-user/

# SSH in
ssh -i key.pem ec2-user@<IP>

# Run setup
cd cms-voice-trainer
sudo bash scripts/setup-ec2.sh
```

### 3.3 Configure environment

```bash
sudo nano /opt/cms-voice-trainer/.env
```

With an instance role attached, you only need:

```env
AWS_REGION=eu-west-2
BEDROCK_MODEL_ID=anthropic.claude-sonnet-4-20250514-v1:0
PORT=3000
```

No access keys needed — the SDK auto-discovers the instance role.

### 3.4 Start and verify

```bash
sudo systemctl start cms-voice-trainer
curl http://localhost:3000/api/health
```

Expected response:

```json
{
  "status": "ok",
  "backend": "bedrock",
  "region": "eu-west-2",
  "modelId": "anthropic.claude-sonnet-4-20250514-v1:0",
  "credentialSource": "instance role / credential chain"
}
```

### 3.5 Add HTTPS for microphone

Use the `cms-voice-trainer-nginx` package:

```bash
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
```

---

## 4. Bedrock model options

| Model ID | Speed | Cost | Use case |
|---|---|---|---|
| `anthropic.claude-sonnet-4-20250514-v1:0` | Medium | Medium | Default — best quality for caller simulation |
| `anthropic.claude-3-5-sonnet-20241022-v2:0` | Medium | Medium | Fallback if Sonnet 4 not in region |
| `anthropic.claude-3-5-haiku-20241022-v1:0` | Fast | Low | Faster responses, slightly less nuanced |
| `anthropic.claude-haiku-4-5-20251001-v1:0` | Fast | Low | Latest Haiku — good speed/quality balance |

For cross-region inference (if model unavailable in eu-west-2):

```env
BEDROCK_MODEL_ID=eu.anthropic.claude-sonnet-4-20250514-v1:0
```

Change the model by editing `.env` and restarting:

```bash
sudo nano /opt/cms-voice-trainer/.env
sudo systemctl restart cms-voice-trainer
```

---

## 5. Credential methods

| Method | Where | How |
|---|---|---|
| **Instance role** (recommended) | EC2 | Attach `cms-voice-trainer-role-profile` to instance. No env vars needed. |
| **Access keys** | Local dev / anywhere | Set `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` in `.env` |
| **SSO session** | Local dev | `aws sso login`, then SDK picks up session automatically |
| **AWS profile** | Local dev | Set `AWS_PROFILE=your-profile` in `.env` |

The SDK resolves credentials in this order: env vars → instance role → SSO → profile → config file.

---

## 6. Operations

```bash
# Service
sudo systemctl start|stop|restart|status cms-voice-trainer

# Logs
sudo journalctl -u cms-voice-trainer -f

# Health check (shows backend, region, model, credential source)
curl http://localhost:3000/api/health

# Test Bedrock connectivity from EC2
aws bedrock-runtime invoke-model \
  --model-id anthropic.claude-sonnet-4-20250514-v1:0 \
  --region eu-west-2 \
  --content-type application/json \
  --accept application/json \
  --body '{"anthropic_version":"bedrock-2023-05-31","max_tokens":50,"messages":[{"role":"user","content":"Hello"}]}' \
  /dev/stdout 2>/dev/null | python3 -m json.tool
```

---

## 7. Troubleshooting

| Error | Cause | Fix |
|---|---|---|
| `AccessDeniedException` | IAM role missing `bedrock:InvokeModel` | Run `scripts/setup-iam-role.sh` or check policy |
| `ResourceNotFoundException` | Model not enabled in region | Enable in Bedrock console → Model access |
| `CredentialsProviderError` | No AWS credentials found | Attach instance role or set keys in `.env` |
| `ThrottlingException` | Bedrock rate limit hit | Wait and retry, or request quota increase |
| `ExpiredTokenException` | Temp credentials expired | Re-login SSO or refresh session token |
| Health shows `"credentialSource":"not configured"` | SDK can't find any credentials | Attach instance role to EC2 |

---

## 8. Project structure

```
cms-voice-trainer/
├── index.html
├── package.json
├── vite.config.js
├── server.js                 # Express + Bedrock InvokeModel proxy
├── .env.example              # AWS/Bedrock config template
├── iam/
│   ├── bedrock-invoke-policy.json   # Bedrock permissions (least privilege)
│   └── ec2-trust-policy.json        # EC2 assume-role trust
├── scripts/
│   ├── setup-ec2.sh          # One-time EC2 setup
│   ├── setup-iam-role.sh     # Create IAM role + instance profile
│   └── deploy.sh             # Push updates to EC2
├── src/
│   ├── main.jsx
│   └── App.jsx               # Voice training simulator
└── dist/                     # Vite build output
```

---

## 9. Next steps

- **OpenClaw Voice** — replace Web Speech API with Whisper STT + ElevenLabs TTS for better accuracy and natural caller voices
- **Siebel integration** — inject Intro.js walkthroughs via the JavaScript bridge into live Siebel Open UI
- **Flowchart pipeline** — pull training steps from the existing Visio/draw.io → JSON CI/CD pipeline
- **Training analytics** — persist scores to DynamoDB, build a manager dashboard
- **Bedrock guardrails** — add Bedrock Guardrails for content filtering on training conversations
- **Multi-model** — use Haiku for fast evaluation scoring, Sonnet for the caller persona
