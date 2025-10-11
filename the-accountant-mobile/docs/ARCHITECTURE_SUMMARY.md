# Mobile Architecture Documentation Summary

> Quick reference for The Accountant Mobile architecture documentation

**Generated**: 2024-10-12
**Version**: 2.0.0 (Mobile)
**Related**: Backend architecture docs at `/docs/architecture/`

## What's Included

Comprehensive architecture documentation for the mobile monorepo:

### 📊 C4 Model Diagrams (3 diagrams)
Visual architecture for the Turborepo monorepo:
- **System Context**: Mobile app in ecosystem with backend TEE services
- **Container**: Monorepo packages (App, SDK, Backend)
- **Component**: SDK hooks and mobile app screens

**Location**: `docs/architecture/c4-model/`
**Format**: PlantUML

### 🔄 Data Flow Diagrams
Complete mobile-specific flows with implementation examples:
- **Mobile Signup Flow**: End-to-end user registration with JWT session
- Includes React Native code examples
- SDK hook patterns with TanStack Query
- SecureStore integration for JWT tokens

**Location**: `docs/architecture/diagrams/`
**Format**: Mermaid + Markdown

### 📘 Architecture Guide
Comprehensive documentation covering:
- Turborepo monorepo pattern
- React Native SDK architecture
- JWT session management
- Expo Router file-based routing
- Backend TEE integration proxy
- Complete technology stack

**Location**: `docs/architecture/README.md`

## Project Overview

**The Accountant Mobile** is a **Turborepo monorepo** with three packages:

```
packages/
├── backend/              # Express API with TEE integration
├── dstack-react-native/  # Reusable React Native SDK
└── app/                 # Expo mobile app (iOS/Android/Web)
```

### Key Architectural Decisions

1. **Turborepo Monorepo**: Share dependencies, coordinated builds, single source of truth
2. **React Native SDK Pattern**: Reusable hooks inspired by openfort-react
3. **JWT Session Management**: 15-minute tokens stored in hardware-encrypted SecureStore
4. **Expo Router**: File-based routing (app/ directory structure = routes)
5. **Backend as TEE Proxy**: Express API fronts TEE, keys never reach client

## Technology Stack

### Mobile App (Frontend)
- **Expo SDK 51** + React Native 0.74
- **Expo Router v3** (file-based routing)
- **React Native Paper** (Material Design 3)
- **TanStack Query v5** (server state)
- **Expo SecureStore** (encrypted JWT storage)

### SDK (@dstack/react-native)
- **TanStack Query** (state management)
- **Expo SecureStore** (token persistence)
- **TypeScript** (full type safety)
- **Custom Hooks**: useDstackWallet, useDstackSign, useAuditLog

### Backend
- **Express.js** + TypeScript (ESM)
- **@phala/dstack-sdk 0.5.5** (TEE integration)
- **PostgreSQL** + Prisma (database)
- **JWT** (session tokens)
- **viem** (Ethereum operations)

## Quick Links

| Audience | Start Here |
|----------|-----------|
| **Mobile Developers** | [Architecture README](./architecture/README.md) |
| **Backend Developers** | [Backend Architecture](../../docs/architecture/) |
| **SDK Users** | [Mobile Signup Flow](./architecture/diagrams/01-mobile-signup-flow.md) |
| **Security Auditors** | [Backend Threat Model](../../docs/architecture/security/threat-model.md) |

## Architecture Highlights

### Monorepo Structure

The project uses **Turborepo** for:
- ✅ Shared dependencies across packages
- ✅ Build caching for faster CI/CD
- ✅ Coordinated package builds
- ✅ Single npm install at root

```bash
npm run dev          # Run all packages
npm run backend:dev  # Backend only
npm run app:dev      # Mobile app only
```

### SDK Architecture

Inspired by **openfort-react**, provides:

**Provider Pattern**:
```typescript
<DstackProvider config={{ apiEndpoint, appNamespace }}>
  <App />
</DstackProvider>
```

**React Hooks**:
```typescript
const { address, signup } = useDstackWallet();
const { sign, verify } = useDstackSign();
const { logs } = useAuditLog();
```

**Benefits**:
- Automatic token management
- React Query caching
- Type-safe API
- Reusable in other React Native apps

### Security Model

```
Mobile App (React Native)
  ↓ HTTPS + JWT Token
Backend API (Express)
  ↓ Unix Socket
Intel TDX TEE
  ↓
Private Keys (never leave TEE)
```

**Key Points**:
- Private keys NEVER reach mobile app
- JWT tokens hardware-encrypted on device
- 15-minute token expiry for security
- All operations logged with attestation

## Core Workflows

### 1. User Signup
```
User Input → useDstackWallet.signup()
  → POST /api/wallet/signup
  → TEE derives key
  → JWT token returned
  → Store in SecureStore (encrypted)
  → Navigate to home
```

[Full Flow →](./architecture/diagrams/01-mobile-signup-flow.md)

### 2. Message Signing
```
User Input → useDstackSign.sign()
  → POST /api/wallet/sign (with JWT)
  → TEE signs message
  → Return signature + attestation
  → Display to user
```

### 3. Session Management
```
App Launch → Check SecureStore
  → Valid JWT? Auto-connect
  → Expired/None? Show login
  → On Logout: Clear SecureStore
```

## Key Features

### Cross-Platform Support
- ✅ **iOS**: Simulator + Physical devices
- ✅ **Android**: Emulator + Physical devices
- ✅ **Web**: Browser + PWA support

### Security Features
- ✅ Hardware-backed key storage (Keychain/EncryptedSharedPreferences)
- ✅ TEE attestation for all operations
- ✅ JWT session management
- ✅ Rate limiting (100 req/15min)
- ✅ Public blockchain verification

### Developer Experience
- ✅ Reusable SDK for other apps
- ✅ Type-safe API with TypeScript
- ✅ Hot reload in development
- ✅ Comprehensive error handling

## Performance Metrics

| Operation | Time | Notes |
|-----------|------|-------|
| **Mobile Signup** | 300-700ms | Including TEE + DB + JWT |
| **Message Signing** | 200-500ms | TEE signing + attestation |
| **SecureStore R/W** | 50-100ms | Hardware encryption |
| **API Latency** | 200-500ms | Network + backend |

## Documentation Structure

```
docs/
├── ARCHITECTURE_SUMMARY.md         # This file
└── architecture/
    ├── README.md                   # Main architecture guide
    ├── c4-model/                   # PlantUML diagrams
    │   ├── 01-system-context.puml
    │   ├── 02-container-diagram.puml
    │   └── 03-component-diagram.puml
    └── diagrams/                   # Sequence diagrams
        └── 01-mobile-signup-flow.md
```

## Getting Started

### Quick Start

```bash
# 1. Install all dependencies
npm install

# 2. Setup backend
cd packages/backend
cp .env.example .env
npm run db:push

# 3. Setup mobile app
cd ../app
cp .env.example .env

# 4. Run everything
cd ../..
npm run dev

# 5. Launch mobile app
cd packages/app
npm run ios      # or: android, web
```

### Development Workflow

```bash
# Run all packages (backend + app)
npm run dev

# Run specific packages
npm run backend:dev
npm run app:dev

# Build SDK after changes
npm run sdk:build

# Database operations
cd packages/backend
npm run db:generate
npm run db:migrate
npm run db:push
```

## Architecture Patterns

### 1. Turborepo Monorepo
- Single repository with multiple packages
- Shared dependencies and build pipeline
- Workspace protocol for cross-package references

### 2. React Native SDK Pattern
- Provider + Context for configuration
- Custom hooks for features
- TanStack Query for server state

### 3. JWT Session Management
- Short-lived tokens (15 minutes)
- Hardware-encrypted storage
- Automatic refresh (to be implemented)

### 4. Backend as TEE Proxy
- Express API fronts TEE services
- Validates JWT, rate limits, logs
- Keeps keys secure in TEE

## Common Tasks

### Adding a New Screen
1. Create `app/my-screen.tsx`
2. Use SDK hooks: `useDstackWallet()`, etc.
3. Style with React Native Paper
4. Navigate with `router.push('/my-screen')`

### Adding a New SDK Hook
1. Create `packages/dstack-react-native/src/hooks/useMyFeature.ts`
2. Use `useDstackContext()` for API client
3. Wrap with `useMutation` or `useQuery`
4. Export from `src/index.ts`

### Adding a New API Endpoint
1. Add route in `packages/backend/src/routes/*.ts`
2. Use `authenticateJWT` middleware
3. Validate with Zod
4. Update SDK hook

## Troubleshooting

### "Cannot find module @dstack/react-native"
```bash
npm run sdk:build  # Rebuild SDK
npm install        # Reinstall dependencies
```

### "TEE not available"
- Check backend logs
- Verify `/var/run/dstack.sock` exists
- Falls back to dev mode in development

### "JWT token expired"
- Tokens expire after 15 minutes
- Implement refresh logic or re-authenticate

### Metro bundler issues
```bash
npx expo start --clear  # Clear cache
rm -rf node_modules && npm install  # Clean install
```

## Comparison: Backend vs Mobile

| Feature | Backend (Original) | Mobile |
|---------|-------------------|--------|
| **Framework** | Next.js 15 | Expo React Native |
| **Platforms** | Web only | iOS, Android, Web |
| **Routing** | App Router | Expo Router |
| **UI** | shadcn/ui | React Native Paper |
| **State** | React state | TanStack Query |
| **Storage** | Browser cookies | Expo SecureStore |
| **Auth** | (Not implemented) | JWT tokens |
| **SDK** | No | Yes (@dstack/react-native) |
| **Monorepo** | No | Yes (Turborepo) |

## Security Considerations

### Client-Side
- ✅ No private keys stored locally
- ✅ JWT tokens hardware-encrypted
- ✅ HTTPS for all API calls
- ✅ Input validation (Zod)

### Backend
- ✅ JWT authentication (15min expiry)
- ✅ Rate limiting (100/15min per IP)
- ✅ Helmet security headers
- ✅ SQL injection protection (Prisma)
- ✅ TEE boundary (keys never leave)

### TEE
- ✅ Intel TDX hardware security
- ✅ Namespace isolation
- ✅ Remote attestation
- ✅ Public blockchain verification

## Future Enhancements

- [ ] Biometric authentication (Face ID/Touch ID)
- [ ] Token refresh logic
- [ ] Offline queue for operations
- [ ] Multi-chain support (Bitcoin, Solana)
- [ ] Transaction history screen
- [ ] Push notifications
- [ ] QR code scanner
- [ ] WalletConnect protocol

## Related Documentation

- **Backend Architecture**: `/docs/architecture/`
- **Backend Threat Model**: `/docs/architecture/security/threat-model.md`
- **Backend ADRs**: `/docs/architecture/adr/`
- **Backend C4 Diagrams**: `/docs/architecture/c4-model/`
- **Main README**: `/the-accountant-mobile/README.md`
- **Backend README**: `/README.md`

## Key Metrics

### Documentation Coverage
- **C4 Diagrams**: 3/3 (Context, Container, Component) ✅
- **Sequence Diagrams**: 1/1 (Mobile Signup Flow) ✅
- **Architecture Guide**: Complete ✅
- **Code Examples**: Included in diagrams ✅

### Architecture Highlights
- **Monorepo Packages**: 3 (Backend, SDK, App) ✅
- **Cross-Platform**: iOS, Android, Web ✅
- **Reusable SDK**: @dstack/react-native ✅
- **Security**: JWT + TEE + SecureStore ✅

## Questions?

- **Architecture**: See `docs/architecture/README.md`
- **Setup**: See main `README.md`
- **Security**: See backend threat model
- **SDK Usage**: See signup flow diagram

---

**Version**: 2.0.0
**Last Updated**: 2024-10-12
**Platform**: iOS, Android, Web (PWA)
**Backend Version**: 1.7.4
