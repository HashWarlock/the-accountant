# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Critical Project Rules

### Docker Build Requirements
- **ALWAYS** build Docker images with `--platform=linux/amd64` flag for production compatibility
- **NEVER** build without platform specification (will fail on ARM Macs)
- Example: `docker build --platform=linux/amd64 -t the-accountant:latest .`

### Development Environment
- **ALWAYS** use `flox activate` before running any development commands
- **NEVER** run npm commands without flox environment
- Example: `flox activate -- npm run dev`

### Security: APP_NAMESPACE Configuration
- **CRITICAL**: The `APP_NAMESPACE` environment variable is essential for secure key derivation
- Each environment (prod/staging/dev) **MUST** use a unique namespace to prevent key collisions
- Changing the namespace invalidates all user keys
- See SECURITY.md for complete documentation on key derivation security

## Development Commands

### Setup and Installation
```bash
# Activate flox environment
flox activate

# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Push database schema (SQLite or PostgreSQL)
npm run db:push

# Run database migrations
npm run db:migrate

# Open Prisma Studio (database GUI)
npm run db:studio
```

### Development Server
```bash
# Start development server on port 5000
npm run dev

# Build production bundle
npm run build

# Start production server
npm start
```

### Testing
```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Linting
```bash
npm run lint
```

## Architecture Overview

### Core Components

**dstack TEE Integration** (`lib/dstack.ts`)
- Singleton client pattern for TEE connection via Unix socket (`/var/run/dstack.sock`)
- Key derivation path: `wallet/{APP_NAMESPACE}/eth/{SHA256(userId)}`
- Automatic fallback to development mode when TEE unavailable (non-production only)
- Generates Intel TDX attestation quotes for all key operations
- Uploads attestation quotes to Phala Cloud and t16z blockchain explorer

**Wallet Management** (`lib/wallet.ts`)
- Creates deterministic wallets using TEE-derived private keys
- Uses `viem` library for Ethereum account operations (signing, address derivation)
- Each user receives consistent wallet address for same userId + APP_NAMESPACE combination
- Supports attestation quote generation during wallet creation

**Audit Logging** (`lib/audit.ts`)
- Comprehensive audit trail for all key operations (signup, sign, verify)
- Stores attestation quotes with verification URLs
- Tracks attestation checksums for blockchain verification
- Non-blocking - audit failures don't break main operations

**API Routes** (`app/api/*`)
- `POST /api/signup` - Create new user wallet with TEE-backed key
- `POST /api/users/{userId}/sign` - Sign message with user's TEE-protected key
- `POST /api/users/{userId}/verify` - Verify signature against user's public key
- `POST /api/verify` - Verify signature with address or userId
- `GET /api/users/me/keys` - Get user's public key and address
- `GET /api/audit/{userId}` - Get audit logs for specific user
- `GET /api/audit` - Get all audit logs (admin)
- `POST /api/attestation/verify` - Verify attestation quote
- `GET /api/admin/users` - List all users with pagination
- `GET /api/health` - Health check with TEE availability status

### Database Schema

**User Model**
- Stores userId, email, pubKeyHex, and Ethereum address
- One-to-many relationship with AuditLog entries
- Indexed on email, userId, and address for performance

**AuditLog Model**
- Tracks all key operations with full attestation data
- Stores attestation quotes, event logs, and verification URLs
- Links to User via userId with cascade delete
- Indexed on userId, operation, createdAt, attestationChecksum, and verificationStatus

### Key Derivation Security

The application ensures unique keys per user through:
1. **APP_NAMESPACE**: Environment-specific namespace (e.g., `the-accountant-prod`)
2. **User ID Hashing**: SHA256 hash of userId for consistent identifier
3. **Derivation Path**: `wallet/{namespace}/eth/{hash}` ensures globally unique keys

**WARNING**: Never share APP_NAMESPACE values between environments. See SECURITY.md for details.

### TEE Attestation Flow

1. User initiates operation (signup, sign, verify)
2. Application requests key from TEE with structured report data
3. Report data includes operation context (userId, publicKey, address, message, signature)
4. Report data hashed with SHA256 to fit 64-byte limit
5. TEE generates attestation quote with hash as application data
6. Quote uploaded to Phala Cloud public API and t16z blockchain
7. Audit log created with attestation checksum and verification URLs
8. Public verification links available via t16z explorer

### Development vs Production

**Development Mode**
- Falls back to deterministic mock keys when TEE unavailable
- Uses SQLite database (`file:./dev.db`)
- Attestation upload disabled by default
- Extensive logging for debugging

**Production Mode**
- Requires TEE socket (`/var/run/dstack.sock`)
- Uses PostgreSQL database
- Attestation upload enabled (`ENABLE_ATTESTATION_UPLOAD=true`)
- Runs as non-root user in Docker with security hardening

### Docker Deployment

**Multi-stage Build**
- Base stage: Node.js 20 Alpine with production dependencies
- Builder stage: Compiles TypeScript and generates Prisma client
- Production stage: Minimal runtime with non-root user
- Platform: `linux/amd64` required for TEE compatibility

**Security Hardening**
- Runs as non-root user (node:node)
- Drops all capabilities except CHOWN, SETUID, SETGID
- Read-only filesystem where possible
- Health checks via /api/health endpoint

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | `file:./dev.db` | Prisma database connection (SQLite or PostgreSQL) |
| `APP_NAMESPACE` | **CRITICAL** | `the-accountant-v1` | Namespace for key derivation - must be unique per environment |
| `DSTACK_SOCKET_PATH` | No | `/var/run/dstack.sock` | Path to dstack TEE socket |
| `ENABLE_ATTESTATION_UPLOAD` | No | `false` | Enable uploading attestations to t16z blockchain |
| `EXPOSE_INFO` | No | `false` | Show detailed info in health endpoint |
| `NODE_ENV` | No | `development` | Environment mode |
| `PORT` | No | `3000` | Server port |

## Common Patterns

### Creating a New API Route

1. Create route file in `app/api/{route-name}/route.ts`
2. Import required libraries from `lib/` directory
3. Use `createAuditLog()` for operations involving keys
4. Use `createWalletWithAttestation()` for attestation-enabled operations
5. Handle errors gracefully with appropriate HTTP status codes
6. Return JSON responses with consistent structure

### Database Operations

```typescript
// Always use Prisma client from lib/db.ts
import { prisma } from '@/lib/db'

// Create user
const user = await prisma.user.create({
  data: { email, userId, pubKeyHex, address }
})

// Query with error handling
try {
  const user = await prisma.user.findUnique({ where: { userId } })
  if (!user) return Response.json({ error: 'User not found' }, { status: 404 })
} catch (error) {
  console.error('Database error:', error)
  return Response.json({ error: 'Database error' }, { status: 500 })
}
```

### Working with TEE Keys

```typescript
import { createWalletWithAttestation } from '@/lib/wallet'
import { createAuditLog } from '@/lib/audit'

// Get wallet with attestation
const wallet = await createWalletWithAttestation(
  userId,
  'sign',
  { message: 'Hello, world!' }
)

// Sign message
const signature = await wallet.signMessage(message)

// Create audit log
await createAuditLog({
  userId,
  operation: 'sign',
  address: wallet.address,
  publicKey: wallet.publicKey,
  message,
  signature,
  attestationQuote: wallet.attestationQuote,
  eventLog: wallet.eventLog,
  attestationChecksum: wallet.attestationChecksum,
  phalaVerificationUrl: wallet.phalaVerificationUrl,
  t16zVerificationUrl: wallet.t16zVerificationUrl,
  applicationData: wallet.reportData
})
```

## Important Files

- `lib/dstack.ts` - TEE client and key derivation logic
- `lib/wallet.ts` - Wallet creation and signing operations
- `lib/audit.ts` - Audit logging functions
- `lib/phala-cloud.ts` - Attestation quote upload to Phala Cloud and t16z
- `prisma/schema.prisma` - Database schema definition
- `SECURITY.md` - Complete security documentation
- `.taskmaster/CLAUDE.md` - Task Master AI workflow integration (imported below)

## Task Master AI Integration

**Import Task Master's development workflow commands and guidelines:**
@./.taskmaster/CLAUDE.md

See the imported Task Master documentation for:
- Task-driven development workflow
- PRD parsing and task generation
- Complexity analysis and task expansion
- MCP integration for Claude Code
- Git workflow best practices
