# The Accountant Mobile - Architecture Documentation

> Comprehensive architecture documentation for The Accountant Mobile - a cross-platform TEE-backed wallet app

**Version**: 2.0.0
**Last Updated**: 2024-10-12
**Platform**: iOS, Android, Web (PWA)

## Overview

The Accountant Mobile is a **Turborepo monorepo** containing three interconnected packages:
1. **Backend** - Express API with TEE integration
2. **SDK** - Reusable React Native package (`@dstack/react-native`)
3. **Mobile App** - Expo React Native application

This architecture enables:
- 🔐 **TEE-backed security** via Intel TDX for key management
- 📱 **Cross-platform** support (iOS, Android, Web)
- 🔄 **Reusable SDK** for third-party React Native apps
- 🚀 **Monorepo benefits** with Turborepo (shared deps, build caching)

## Quick Links

### For Mobile Developers
- [C4 Diagrams](./c4-model/) - Visual architecture overview
- [Mobile Signup Flow](./diagrams/01-mobile-signup-flow.md) - Complete implementation guide
- [Main README](../../README.md) - Setup and development guide

### For Backend Developers
- [Backend Architecture](../../../docs/architecture/) - Backend TEE integration
- [API Security](./diagrams/01-mobile-signup-flow.md#security-considerations)

### For SDK Users
- [SDK Documentation](../../packages/dstack-react-native/README.md)
- [Hook Examples](./diagrams/01-mobile-signup-flow.md#implementation-details)

## Architecture Overview

### High-Level System

```
┌─────────────────────────────────────────────────────┐
│              Mobile User (iOS/Android/Web)           │
└────────────────┬────────────────────────────────────┘
                 │ Touch/Click Interactions
                 ▼
┌─────────────────────────────────────────────────────┐
│         Mobile App (Expo React Native)              │
│  Screens: Home, Signup, Sign, Verify, Audit        │
│  UI: React Native Paper + Expo Router               │
└────────────────┬────────────────────────────────────┘
                 │ Uses
                 ▼
┌─────────────────────────────────────────────────────┐
│     @dstack/react-native SDK (Workspace Package)    │
│  Hooks: useDstackWallet, useDstackSign, etc.       │
│  State: TanStack Query + Expo SecureStore          │
└────────────────┬────────────────────────────────────┘
                 │ HTTPS + JWT
                 ▼
┌─────────────────────────────────────────────────────┐
│       Backend API (Express + TypeScript)            │
│  Routes: /api/auth, /api/wallet, /api/audit        │
│  Security: JWT, Rate Limiting, Helmet              │
└────────────────┬────────────────────────────────────┘
                 │ Unix Socket
                 ▼
        ┌────────────────────┐
        │  Intel TDX TEE     │
        │  - Key derivation  │
        │  - Attestation     │
        └────────────────────┘
```

### Monorepo Structure

```
the-accountant-mobile/
├── packages/
│   ├── backend/                # Express API with TEE
│   │   ├── src/
│   │   │   ├── routes/        # API endpoints
│   │   │   ├── lib/           # dstack integration
│   │   │   ├── middleware/    # JWT auth
│   │   │   └── server.ts      # Express server
│   │   └── prisma/            # Database schema
│   │
│   ├── dstack-react-native/   # React Native SDK
│   │   ├── src/
│   │   │   ├── providers/     # DstackProvider
│   │   │   ├── hooks/         # React hooks
│   │   │   └── utils/         # API client, storage
│   │   └── package.json       # npm package config
│   │
│   └── app/                   # Expo mobile app
│       ├── app/               # Screens (Expo Router)
│       │   ├── _layout.tsx    # Root layout
│       │   ├── index.tsx      # Home
│       │   ├── signup.tsx     # Registration
│       │   ├── sign.tsx       # Sign messages
│       │   ├── verify.tsx     # Verify signatures
│       │   └── audit.tsx      # Activity history
│       └── components/        # Reusable UI
│
├── turbo.json                 # Turborepo config
├── package.json               # Workspace root
└── docs/architecture/         # This documentation
```

## Key Architectural Patterns

### 1. **Turborepo Monorepo**

**Why**: Shared dependencies, coordinated builds, single source of truth

**Benefits**:
- Install once at root, works everywhere
- Build caching speeds up CI/CD
- Easy cross-package refactoring
- SDK development alongside app

**How it Works**:
```bash
# Root package.json workspaces
"workspaces": ["packages/*"]

# SDK referenced by app
"dependencies": {
  "@dstack/react-native": "*"  // workspace protocol
}

# Turborepo orchestrates builds
turbo run build  // Builds in dependency order
```

### 2. **React Native SDK Pattern**

Inspired by [openfort-react](https://github.com/openfort-xyz/openfort-react), our SDK provides:

**Provider Pattern**:
```typescript
<DstackProvider config={{ apiEndpoint, appNamespace }}>
  <App />
</DstackProvider>
```

**Custom Hooks**:
```typescript
const { address, signup } = useDstackWallet();
const { sign, verify } = useDstackSign();
const { logs } = useAuditLog();
```

**React Query Integration**:
- Server state management
- Automatic caching and refetching
- Optimistic updates
- Error handling

### 3. **JWT Session Management**

**Flow**:
1. User signs up → Backend generates JWT (15 min expiry)
2. SDK stores JWT in Expo SecureStore (hardware-encrypted)
3. API client attaches JWT to all requests
4. Backend validates JWT with middleware
5. Token refreshed automatically before expiry

**Security**:
- Short expiry (15 minutes)
- Hardware-encrypted storage
- Automatic refresh logic
- Logout clears all tokens

### 4. **Expo Router File-Based Routing**

**Convention**: File structure = route structure

```
app/
├── _layout.tsx    → Layout for all routes
├── index.tsx      → / (home)
├── signup.tsx     → /signup
├── sign.tsx       → /sign
├── verify.tsx     → /verify
└── audit.tsx      → /audit
```

**Benefits**:
- No manual route configuration
- Type-safe navigation
- Deep linking support
- Easy to understand structure

### 5. **Backend TEE Integration**

**Architecture**: Express API acts as proxy to TEE

```
Mobile App
  ↓ HTTPS
Backend API
  ↓ Unix Socket (/var/run/dstack.sock)
Intel TDX TEE
  ↓
Private Keys (never leave TEE)
```

**Key Points**:
- Private keys NEVER exposed to API or mobile app
- Only public keys and addresses returned
- APP_NAMESPACE enforced server-side only
- All operations logged with attestation

## Technology Stack

### Frontend (Mobile App)

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Framework** | Expo SDK 51 + React Native 0.74 | Cross-platform mobile framework |
| **Routing** | Expo Router v3 | File-based navigation |
| **UI Library** | React Native Paper | Material Design 3 components |
| **State Management** | TanStack Query v5 | Server state and caching |
| **Local Storage** | Expo SecureStore | Encrypted JWT storage |
| **Forms** | React Hook Form + Zod | Form validation |
| **Navigation** | Expo Router | Type-safe routing |

### SDK (@dstack/react-native)

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **State** | TanStack Query | Server state management |
| **Storage** | Expo SecureStore | Token persistence |
| **HTTP** | Fetch API | API requests with JWT |
| **Types** | TypeScript | Full type safety |
| **Build** | TSC | TypeScript compilation |

### Backend

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Framework** | Express.js | REST API server |
| **Language** | TypeScript (ESM) | Type-safe backend |
| **TEE Integration** | @phala/dstack-sdk 0.5.5 | Intel TDX key derivation |
| **Database** | PostgreSQL + Prisma | User data, audit logs |
| **Authentication** | jsonwebtoken | JWT session tokens |
| **Validation** | Zod | Request validation |
| **Security** | Helmet, CORS, Rate Limiting | API protection |
| **Crypto** | viem 2.21.58 | Ethereum operations |

## Core Workflows

### 1. User Signup

```mermaid
graph LR
    A[User Input] --> B[useDstackWallet.signup]
    B --> C[POST /api/wallet/signup]
    C --> D[TEE Key Derivation]
    D --> E[Create User in DB]
    E --> F[Generate JWT]
    F --> G[Store in SecureStore]
    G --> H[Update React Query Cache]
    H --> I[Navigate to Home]
```

[Detailed Flow →](./diagrams/01-mobile-signup-flow.md)

### 2. Message Signing

```
User Input → useDstackSign.sign()
  → POST /api/wallet/sign (with JWT)
  → TEE Signs Message
  → Return Signature + Attestation
  → Display to User
```

### 3. Session Management

```
App Launch → Check SecureStore for JWT
  → If Valid: Auto-connect user
  → If Expired: Show login screen
  → On Logout: Clear SecureStore
```

## Security Architecture

### Client-Side Security

1. **No Private Keys**: Never stored or transmitted
2. **JWT Storage**: Hardware-encrypted (Keychain/EncryptedSharedPreferences)
3. **HTTPS Only**: All API calls encrypted
4. **Input Validation**: Zod schemas on client and server

### Backend Security

1. **JWT Authentication**: 15-minute expiry, signed tokens
2. **Rate Limiting**: 100 requests per 15 minutes per IP
3. **Helmet Headers**: XSS protection, CORS, CSP
4. **SQL Injection Protection**: Prisma ORM parameterized queries
5. **TEE Boundary**: Keys never leave trusted execution environment

### TEE Security

1. **Intel TDX**: Hardware-backed key derivation
2. **Namespace Isolation**: APP_NAMESPACE prevents cross-env collisions
3. **Remote Attestation**: Every operation generates cryptographic proof
4. **Public Verification**: Attestations viewable on t16z blockchain

## Data Flow

### Signup Data Flow

```
User Input (email, userId)
  ↓
Mobile App (React Native)
  ↓ [HTTPS + JSON]
Backend API (Express)
  ↓ [Unix Socket]
Intel TDX TEE
  ↓ [Key Derivation]
PostgreSQL (User Record)
  ↓
JWT Token
  ↓ [Encrypted]
Expo SecureStore (Device)
```

### API Request Flow

```
Screen Component
  ↓
useDstackWallet Hook
  ↓
TanStack Query (useMutation)
  ↓
API Client (Fetch)
  ↓ [Get JWT from SecureStore]
HTTP Request (Authorization: Bearer <JWT>)
  ↓
Backend API (JWT Middleware)
  ↓ [Validate Token]
Route Handler
  ↓
Response
  ↓
React Query Cache Update
  ↓
UI Re-render
```

## Performance Considerations

### Mobile App

| Metric | Target | Notes |
|--------|--------|-------|
| **Initial Load** | <2s | Expo splash screen |
| **Screen Navigation** | <16ms | 60 FPS animations |
| **API Call Latency** | 200-500ms | Depends on network |
| **SecureStore Read** | <50ms | Hardware decryption |

### Backend API

| Metric | Target | Notes |
|--------|--------|-------|
| **TEE Key Derivation** | 50-100ms | Unix socket |
| **Database Query** | 10-50ms | Indexed queries |
| **JWT Validation** | <5ms | crypto.verify |
| **Total API Response** | 200-500ms | End-to-end |

### Optimization Strategies

1. **React Query Caching**: Reduces redundant API calls
2. **Turbo build caching**: Speeds up development builds
3. **Database Indexes**: Fast lookups on userId, address
4. **Connection Pooling**: Reuse database connections
5. **Rate Limiting**: Prevents abuse and overload

## Deployment Architecture

### Development

```bash
# All packages in watch mode
npm run dev

# Backend: http://localhost:4000
# App: Expo Dev Server (iOS/Android/Web)
# SDK: Builds automatically when app runs
```

### Production

**Backend**: Railway/Render/Fly.io
```bash
cd packages/backend
npm run build
npm start
```

**Mobile Apps**:
- **iOS**: EAS Build → App Store Connect → App Store
- **Android**: EAS Build → Play Console → Play Store
- **Web**: Expo export → Vercel/Netlify → PWA

## Documentation Structure

```
docs/architecture/
├── README.md                       # This file
├── c4-model/                       # C4 architecture diagrams
│   ├── 01-system-context.puml      # System overview
│   ├── 02-container-diagram.puml   # Monorepo packages
│   └── 03-component-diagram.puml   # SDK & app internals
├── diagrams/                       # Sequence diagrams
│   └── 01-mobile-signup-flow.md    # Complete signup flow
└── deployment/                     # Deployment guides
    └── [Coming soon]
```

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL database
- Expo CLI
- iOS Simulator (Mac) or Android Emulator

### Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up backend
cd packages/backend
cp .env.example .env
npm run db:push

# 3. Set up mobile app
cd ../app
cp .env.example .env

# 4. Run everything
cd ../..
npm run dev

# 5. Open app
cd packages/app
npm run ios      # or android, or web
```

## Common Tasks

### Adding a New Screen

1. Create `app/new-screen.tsx`
2. Add navigation from existing screen
3. Use SDK hooks for data
4. Style with React Native Paper

### Adding a New SDK Hook

1. Create `packages/dstack-react-native/src/hooks/useNewFeature.ts`
2. Use `useDstackContext()` for API client
3. Wrap with `useMutation` or `useQuery`
4. Export from `src/index.ts`

### Adding a New API Endpoint

1. Add route in `packages/backend/src/routes/*.ts`
2. Use `authenticateJWT` middleware if protected
3. Validate with Zod schema
4. Update SDK hook to call new endpoint

## Troubleshooting

### Common Issues

1. **"Cannot find module @dstack/react-native"**
   - Run `npm run sdk:build` from root
   - Make sure workspaces are installed correctly

2. **"TEE not available"**
   - Check backend logs for socket path
   - Verify `/var/run/dstack.sock` exists
   - Falls back to dev mode in development

3. **"JWT token expired"**
   - Token expires after 15 minutes
   - Implement refresh logic or re-authenticate

4. **Metro bundler issues**
   - Clear cache: `npx expo start --clear`
   - Clean install: `rm -rf node_modules && npm install`

## Contributing

1. Follow existing patterns and conventions
2. Update documentation for architectural changes
3. Add tests for new SDK hooks
4. Use TypeScript strict mode
5. Run `npm run lint` before committing

## References

- [Expo Documentation](https://docs.expo.dev)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [React Native Paper](https://reactnativepaper.com)
- [TanStack Query](https://tanstack.com/query/latest)
- [Turborepo](https://turbo.build/repo/docs)
- [Phala dstack SDK](https://docs.phala.network)

## Future Enhancements

- [ ] Add biometric authentication (Face ID/Touch ID)
- [ ] Implement token refresh logic
- [ ] Add offline queue for operations
- [ ] Support multi-chain (Bitcoin, Solana)
- [ ] Add transaction history screen
- [ ] Implement push notifications
- [ ] Add QR code scanner for addresses
- [ ] Support WalletConnect protocol

---

**Version**: 2.0.0
**Last Updated**: 2024-10-12
**Maintained by**: Mobile Team
**Questions?**: See main [README.md](../../README.md)
