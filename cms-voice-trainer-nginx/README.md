# CMS Voice Training — Nginx HTTPS Package

Self-signed SSL configuration for the CMS Voice Training Simulator. Enables the browser microphone for voice interaction over HTTPS.

## Why HTTPS?

The Web Speech API (microphone access) is blocked by browsers on non-secure origins. This package sets up a self-signed HTTPS reverse proxy so caseworkers can use voice input during training. The setup works immediately on EC2 without needing a registered domain.

## What's included

```
cms-voice-trainer-nginx/
├── cms-voice-trainer.conf      # Nginx site config (HTTPS + proxy)
├── ssl-params.conf             # TLS hardening (TLS 1.2+, strong ciphers)
├── scripts/
│   ├── setup-ssl-nginx.sh      # One-time setup (generates cert, installs config)
│   ├── renew-cert.sh           # Regenerate self-signed cert (when it expires)
│   └── migrate-to-certbot.sh   # Swap to Let's Encrypt when you get a domain
└── README.md
```

## Quick setup

Assumes the voice trainer app (`cms-voice-trainer`) is already running on port 3000.

```bash
# Copy to EC2
scp -i key.pem -r cms-voice-trainer-nginx ec2-user@<IP>:/home/ec2-user/

# SSH in
ssh -i key.pem ec2-user@<IP>

# Run setup (auto-detects EC2 hostname/IP)
cd cms-voice-trainer-nginx
sudo bash scripts/setup-ssl-nginx.sh
```

The script will:
1. Install Nginx (if not present)
2. Generate 2048-bit DH parameters
3. Create a self-signed certificate with SANs for the EC2 hostname, public IP, private IP, and localhost
4. Install the site config and SSL hardening snippet
5. Test and restart Nginx

**Output:**

```
 URLs:
   https://ec2-54-123-45-67.eu-west-2.compute.amazonaws.com
   https://54.123.45.67
   http://...  (redirects to HTTPS)

 Health: {"status":"ok","apiKeyConfigured":true}
```

## Custom hostname

```bash
sudo bash scripts/setup-ssl-nginx.sh voice-training.internal.dwp.gov.uk
```

## Browser setup

On first visit, the browser shows a certificate warning (expected for self-signed):

**Chrome:** "Your connection is not private" → click **Advanced** → click **Proceed to ... (unsafe)**

**Edge:** same flow as Chrome.

**Firefox:** "Warning: Potential Security Risk" → click **Advanced** → click **Accept the Risk and Continue**

After accepting once, the mic works. The browser remembers the exception.

## Certificate details

The generated certificate includes:
- **Subject:** `O=DWP CMS AI Factory, OU=Voice Training, CN=<hostname>`
- **SANs:** hostname, localhost, 127.0.0.1, EC2 public IP, EC2 private IP
- **Validity:** 365 days
- **Key:** RSA 2048-bit

## SSL hardening

The configuration follows Mozilla's Modern SSL guidelines:
- TLS 1.2 and 1.3 only (no SSLv3, TLS 1.0, TLS 1.1)
- Strong cipher suites (ECDHE + AES-GCM / CHACHA20)
- Server cipher preference
- 2048-bit DH parameters
- Session tickets disabled
- HSTS enabled (1 year)

## Renewing the certificate

Self-signed certs expire after 365 days. To regenerate:

```bash
sudo bash scripts/renew-cert.sh
# or with a specific hostname and duration
sudo bash scripts/renew-cert.sh voice-training.internal 730
```

## Migrating to a real certificate

When you have a domain name pointing to the EC2 instance:

```bash
sudo bash scripts/migrate-to-certbot.sh voice-training.your-domain.com admin@dwp.gov.uk
```

This installs Certbot, obtains a Let's Encrypt certificate, updates the Nginx config, enables OCSP stapling, and sets up auto-renewal.

## Nginx operations

```bash
# Test config
sudo nginx -t

# Reload (no downtime)
sudo systemctl reload nginx

# Restart
sudo systemctl restart nginx

# View access logs
sudo tail -f /var/log/nginx/cms-voice-trainer-access.log

# View error logs
sudo tail -f /var/log/nginx/cms-voice-trainer-error.log

# Check certificate expiry
sudo openssl x509 -in /etc/nginx/ssl/cms-voice-trainer.crt -noout -dates

# View full certificate details
sudo openssl x509 -in /etc/nginx/ssl/cms-voice-trainer.crt -noout -text
```

## Traffic flow

```
Caseworker browser
    │
    │ HTTPS :443
    ▼
┌─────────────────────────┐
│  Nginx reverse proxy    │
│  - SSL termination      │
│  - Permissions-Policy:  │
│    microphone=(self)    │
│  - Security headers     │
│  - Static asset caching │
└────────┬────────────────┘
         │ HTTP :3000 (loopback)
         ▼
┌─────────────────────────┐
│  Express server         │
│  - Serves Vite build    │
│  - /api/chat proxy to   │
│    Anthropic API        │
└─────────────────────────┘
```

## Security notes

- The self-signed cert is for **internal/dev use only**. For production, use Certbot or ACM+ALB.
- The Nginx config blocks access to `.git`, `.env`, and common scanner paths.
- The private key (`cms-voice-trainer.key`) has `600` permissions — only root can read it.
- The `Permissions-Policy` header explicitly allows `microphone=(self)` and denies `camera`.
- API calls to Anthropic are proxied server-side — the API key never reaches the browser.
