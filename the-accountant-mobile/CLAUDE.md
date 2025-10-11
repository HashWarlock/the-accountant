# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **monorepo** for The Accountant Mobile - a cross-platform mobile application (iOS, Android, Web/PWA) for TEE-backed deterministic key management. Built with Expo React Native following the openfort-react SDK pattern.

The project uses **Turborepo** for monorepo management with three main packages:
- `backend` - Express API with TEE integration via @phala/dstack-sdk
- `dstack-react-native` - Reusable React Native SDK for TEE wallet operations
- `app` - Expo mobile application with Expo Router

## Development Commands

### Monorepo Commands (from root)
```bash
# Install dependencies for all packages
npm install

# Run all packages in development mode
npm run dev

# Build all packages
npm run build

# Run tests for all packages
npm test

# Lint all packages
npm run lint

# Clean all packages and node_modules
npm run clean

# Run specific package
npm run backend:dev    # Backend API only
npm run app:dev        # Mobile app only
npm run sdk:build      # Build SDK only
```

### Backend Commands (packages/backend)
```bash
cd packages/backend

# Development with auto-reload
npm run dev

# Database operations
npm run db:generate    # Generate Prisma client
npm run db:migrate     # Run migrations
npm run db:push        # Push schema changes

# Production
npm run build          # Compile TypeScript
npm start              # Run compiled server
```

### Mobile App Commands (packages/app)
```bash
cd packages/app

# Start development server
npm run dev            # Interactive menu
npm run ios            # iOS simulator
npm run android        # Android emulator
npm run web            # Web browser

# Production builds (requires EAS account)
npm run build:android  # Build for Play Store
npm run build:ios      # Build for App Store
npm run build:web      # Build PWA
```

### React Native SDK Commands (packages/dstack-react-native)
```bash
cd packages/dstack-react-native

npm run build          # Compile TypeScript
npm run dev            # Watch mode
npm run test           # Run tests
npm run lint           # Lint code
```

## Architecture Overview

### Monorepo Structure
This is a **Turborepo workspace** with shared dependencies and build orchestration:
- Root `package.json` defines workspace packages and scripts
- `turbo.json` configures build pipeline, caching, and task dependencies
- Each package has independent TypeScript configuration
- SDK is referenced by app using workspace protocol (`"@dstack/react-native": "*"`)

### Backend Architecture (packages/backend)

**Core Libraries** (`src/lib/`):
- `dstack.ts` - Singleton client for TEE operations via Unix socket (`/var/run/dstack.sock`)
  - Key derivation: `wallet/{APP_NAMESPACE}/eth/{SHA256(userId)}`
  - Generates Intel TDX attestation quotes
  - Fallback to dev mode when TEE unavailable
- `wallet.ts` - Wallet creation and signing using `viem` library
- `audit.ts` - Non-blocking audit logging with attestation tracking
- `phala-cloud.ts` - Attestation quote upload to Phala Cloud and t16z blockchain
- `db.ts` - Prisma client singleton

**API Routes** (`src/routes/`):
- `auth.ts` - JWT session management (POST `/api/auth/session`, `/api/auth/refresh`)
- `wallet.ts` - Wallet operations (POST `/api/wallet/signup`, `/sign`, `/verify`; GET `/api/wallet/keys`)
- `audit.ts` - Audit logs (GET `/api/audit/logs`, `/export`)
- `admin.ts` - Admin operations (GET `/api/admin/users`, `/stats`)
- `passkey.ts` - Passkey/WebAuthn authentication
- `pc.ts` - PC controller features

**Security**:
- JWT tokens with 15-minute expiration
- Rate limiting (100 req/15min per IP)
- Helmet security headers
- CORS protection
- Zod schema validation

**Database** (`prisma/schema.prisma`):
- **User** model: userId, email, pubKeyHex, address, createdAt
- **AuditLog** model: operation logs with attestation data, verification URLs
- Uses SQLite by default, supports PostgreSQL for production
- Indexed on userId, email, address, attestationChecksum, verificationStatus

### React Native SDK Architecture (packages/dstack-react-native)

**Provider Pattern** (`src/providers/DstackProvider.tsx`):
- Root provider wrapping app with configuration
- Creates API client singleton via React context
- Must be inside QueryClientProvider from @tanstack/react-query

**Custom Hooks** (`src/hooks/`):
- `useDstackWallet.ts` - Wallet operations (signup, connect, disconnect)
- `useDstackSign.ts` - Sign and verify messages
- `useAuditLog.ts` - Fetch audit logs
- All hooks use React Query for caching and state management

**Utilities** (`src/utils/`):
- `api.ts` - Fetch-based API client with JWT token management
- `storage.ts` - Expo SecureStore wrapper for encrypted local storage
- `types.ts` - Shared TypeScript types (DstackConfig, SignupParams, etc.)

**State Management**:
- Uses @tanstack/react-query (v5+) for server state
- Expo SecureStore for JWT token persistence (hardware-encrypted)
- React Context for configuration and API client

### Mobile App Architecture (packages/app)

**Routing** (`app/` directory):
- Uses **Expo Router v3** file-based routing
- `_layout.tsx` - Root layout with providers (QueryClient, DstackProvider, React Native Paper theme)
- `index.tsx` - Home screen with feature overview
- `signup.tsx` - User registration and wallet creation
- `sign.tsx` - Message signing screen
- `verify.tsx` - Signature verification screen
- `audit.tsx` - Activity history with attestation links

**UI Framework**:
- React Native Paper (Material Design 3)
- Consistent theming across all screens
- Safe area handling with react-native-safe-area-context

## Key Derivation Security

**Critical**: The `APP_NAMESPACE` environment variable determines key derivation paths:
- **Must be unique per environment** (prod/staging/dev)
- Changing namespace invalidates all user keys
- Path format: `wallet/{APP_NAMESPACE}/eth/{SHA256(userId)}`
- Backend-only configuration (never exposed to client)

**Example namespaces**:
- Production: `the-accountant-mobile-prod`
- Staging: `the-accountant-mobile-staging`
- Development: `the-accountant-mobile-dev`

## Environment Configuration

### Backend (.env in packages/backend)
```bash
DATABASE_URL=postgresql://user:pass@host:5432/db  # Or file:./dev.db for SQLite
JWT_SECRET=your-secret-key                        # Required for JWT signing
APP_NAMESPACE=the-accountant-mobile-prod          # Required - must be unique per env
NODE_ENV=production                               # development | production
PORT=4000                                         # Server port
ENABLE_ATTESTATION_UPLOAD=true                    # Enable attestation upload
EXPOSE_INFO=false                                 # Show TEE info in health endpoint
CORS_ORIGIN=*                                     # CORS allowed origins
```

### Mobile App (.env in packages/app)
```bash
EXPO_PUBLIC_API_ENDPOINT=https://api.yourapp.com  # Backend API URL
```

## Common Development Patterns

### Adding a New API Endpoint

1. Create/edit route file in `packages/backend/src/routes/*.ts`
2. Use JWT middleware from `src/middleware/auth.ts` for protected routes
3. Import utilities from `src/lib/` (dstack, wallet, audit, db)
4. Validate request bodies with Zod schemas
5. Create audit logs for key operations
6. Return consistent JSON responses with error handling

Example:
```typescript
import { authenticateJWT } from '../middleware/auth.js';
import { createWalletWithAttestation } from '../lib/wallet.js';
import { createAuditLog } from '../lib/audit.js';

router.post('/new-operation', authenticateJWT, async (req, res) => {
  // Validate, process, audit, respond
});
```

### Adding a New SDK Hook

1. Create hook in `packages/dstack-react-native/src/hooks/useMyFeature.ts`
2. Use `useDstackContext()` to access API client
3. Wrap API calls with `useMutation` or `useQuery` from @tanstack/react-query
4. Export from `src/index.ts`

Example:
```typescript
import { useMutation } from '@tanstack/react-query';
import { useDstackContext } from '../providers/DstackProvider';

export function useMyFeature() {
  const { apiClient } = useDstackContext();

  return useMutation({
    mutationFn: async (params) => {
      return apiClient.post('/api/my-feature', params);
    }
  });
}
```

### Adding a New Mobile Screen

1. Create file in `packages/app/app/my-screen.tsx`
2. Import SDK hooks from `@dstack/react-native`
3. Use React Native Paper components for UI
4. Use `router.push()` from Expo Router for navigation

Example:
```typescript
import { View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { useMyFeature } from '@dstack/react-native';

export default function MyScreen() {
  const { mutate, isPending } = useMyFeature();

  return (
    <View>
      <Button onPress={() => mutate()}>Action</Button>
    </View>
  );
}
```

## Testing and Deployment

### Running Tests
```bash
# From root
npm test                    # All packages

# Individual packages
cd packages/backend && npm test
cd packages/app && npm test
```

### Building for Production
```bash
# Build all packages
npm run build

# Backend only
cd packages/backend
npm run build
npm start

# Mobile app
cd packages/app
eas build --platform all    # Requires EAS account
```

## Important Notes

- **Never commit `.env` files** - use `.env.example` templates
- **Always use workspace root** for installing dependencies (`npm install` from root)
- **SDK changes require rebuild** - run `npm run sdk:build` before testing in app
- **Database schema changes** - run `npm run db:generate` after editing `schema.prisma`
- **TEE socket path** - `/var/run/dstack.sock` must exist in production
- **JWT tokens expire in 15 minutes** - implement refresh logic in long-running apps
- **Turborepo caching** - `turbo run build` caches outputs for faster rebuilds

## File References

- Monorepo config: `package.json:5-7` (workspaces), `turbo.json:4-23` (pipeline)
- Backend entry: `packages/backend/src/server.ts:1-180`
- Database schema: `packages/backend/prisma/schema.prisma:1-55`
- SDK provider: `packages/dstack-react-native/src/providers/DstackProvider.tsx:1-44`
- App layout: `packages/app/app/_layout.tsx`
