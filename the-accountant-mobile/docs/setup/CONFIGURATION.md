# Configuration Guide

This document explains how to configure The Accountant Mobile with your sensitive credentials.

## Environment Variables

### Backend Configuration (`packages/backend/.env`)

```bash
# Database
DATABASE_URL="file:./dev.db"

# JWT Secret (change in production!)
JWT_SECRET="your-super-secret-jwt-key-change-me"

# App Configuration
APP_NAMESPACE="the-accountant-mobile-dev"
NODE_ENV="development"
PORT=4000

# CORS
CORS_ORIGIN="*"

# TEE Configuration
DSTACK_SOCKET_PATH="/var/run/dstack.sock"

# Attestation
ENABLE_ATTESTATION_UPLOAD="true"
PHALA_CLOUD_API_URL="https://cloud-api.phala.network/api/v1"

# AI Configuration (for PC Controller chat)
# Add your API keys here - these are NEVER committed to git
REDPILL_API_KEY="sk-your-redpill-key-here"
ANTHROPIC_API_KEY="sk-ant-your-anthropic-key-here"

# Optional
EXPOSE_INFO="false"
ATTESTATION_UPLOAD_TIMEOUT="30000"
```

### Frontend Configuration (`packages/web/.env`)

```bash
# Backend API URL
VITE_API_URL=http://localhost:4000

# PC Controller API URL (sandbox/dev environment)
VITE_PC_API_URL=http://localhost:8000

# Default PC Controller URL (optional)
# This sets the initial value in the PC Controller interface
VITE_DEFAULT_PC_URL=https://your-sandbox-url.dstack-pha-prod9.phala.network
```

## Security Best Practices

### 1. Never Commit Sensitive Data

**Files that should NEVER be committed:**
- `packages/backend/.env` - Contains API keys
- `packages/web/.env` - May contain sensitive URLs
- Any file with actual credentials

**Files that ARE safe to commit:**
- `packages/backend/.env.example` - Template with placeholders
- `packages/web/.env.example` - Template with placeholders
- `CONFIGURATION.md` - This documentation file

### 2. API Key Management

**Redpill API Key:**
- Format: `sk-[alphanumeric]`
- Used for: TEE-protected AI inference
- Provider: Phala Cloud
- Obtain from: https://cloud.phala.network

**Anthropic API Key:**
- Format: `sk-ant-[alphanumeric]`
- Used for: Direct Claude API access
- Provider: Anthropic
- Obtain from: https://console.anthropic.com

### 3. PC Controller URL

**What it is:**
- Your dstack sandbox endpoint
- Provides terminal and file system access
- Format: `https://[subdomain].dstack-pha-prod9.phala.network`

**How to obtain:**
1. Create a dstack sandbox at https://dstack.phala.network
2. Copy the full URL including port (e.g., `-8080`)
3. Add to `VITE_DEFAULT_PC_URL` in `packages/web/.env`

**Security note:**
- This URL is sensitive as it provides access to your development environment
- Do not share publicly or commit to version control
- Users can still manually enter URLs in the UI settings

## Setup Instructions

### Initial Setup

1. **Copy example files:**
   ```bash
   cp packages/backend/.env.example packages/backend/.env
   cp packages/web/.env.example packages/web/.env
   ```

2. **Add your API keys to `packages/backend/.env`:**
   ```bash
   REDPILL_API_KEY="sk-your-actual-key"
   ANTHROPIC_API_KEY="sk-ant-your-actual-key"
   ```

3. **Add your PC URL to `packages/web/.env`:**
   ```bash
   VITE_DEFAULT_PC_URL=https://your-sandbox-url.phala.network
   ```

4. **Verify `.gitignore` includes:**
   ```
   .env
   .env.local
   ```

### Sharing Configuration

When sharing code with team members:

1. Share `.env.example` files (safe)
2. Share this `CONFIGURATION.md` (safe)
3. Share API keys via secure channel (Bitwarden, 1Password, etc.)
4. Never share via Slack, Discord, or email

### Development vs Production

**Development:**
- Use `DATABASE_URL="file:./dev.db"` (SQLite)
- Use `NODE_ENV="development"`
- Use `CORS_ORIGIN="*"`

**Production:**
- Use PostgreSQL for `DATABASE_URL`
- Use `NODE_ENV="production"`
- Set specific `CORS_ORIGIN`
- Generate secure `JWT_SECRET`
- Use production API keys

## Environment Variable Reference

### Backend Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | `file:./dev.db` | Database connection string |
| `JWT_SECRET` | Yes | - | Secret for JWT token signing |
| `APP_NAMESPACE` | Yes | `the-accountant-mobile-dev` | Key derivation namespace |
| `NODE_ENV` | No | `development` | Environment mode |
| `PORT` | No | `4000` | Server port |
| `REDPILL_API_KEY` | No* | - | Redpill AI API key |
| `ANTHROPIC_API_KEY` | No* | - | Anthropic API key |

*At least one AI API key required for PC Controller chat functionality

### Frontend Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_URL` | Yes | `http://localhost:4000` | Backend API endpoint |
| `VITE_PC_API_URL` | No | `http://localhost:8000` | PC Controller API base |
| `VITE_DEFAULT_PC_URL` | No | `http://localhost:8000` | Default PC Controller URL in UI |

## Troubleshooting

### "API key not configured" error

**Problem:** Backend returns 401 or 403 when using PC Controller

**Solution:**
1. Check `packages/backend/.env` has `REDPILL_API_KEY` or `ANTHROPIC_API_KEY`
2. Restart backend server after adding keys
3. Verify key format is correct

### PC Controller connection fails

**Problem:** Terminal shows "Connection error" or "Disconnected"

**Solution:**
1. Verify `VITE_DEFAULT_PC_URL` is accessible
2. Check URL includes protocol (`https://`)
3. Try manual connection in settings drawer
4. Verify dstack sandbox is running

### Settings don't persist

**Problem:** URL/credentials reset on page reload

**Solution:**
- This is expected behavior for security
- Set `VITE_DEFAULT_PC_URL` in `.env` for initial value
- Users can enter credentials each session

## CI/CD Configuration

For GitHub Actions, GitLab CI, etc.:

```yaml
# .github/workflows/deploy.yml
env:
  DATABASE_URL: ${{ secrets.DATABASE_URL }}
  JWT_SECRET: ${{ secrets.JWT_SECRET }}
  REDPILL_API_KEY: ${{ secrets.REDPILL_API_KEY }}
  ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

Store secrets in your CI/CD provider's secret management system.

## Questions?

- Check `.env.example` files for templates
- Review code in `packages/*/src/` for usage
- Open an issue on GitHub for clarification
