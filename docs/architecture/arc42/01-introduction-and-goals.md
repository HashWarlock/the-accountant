# 1. Introduction and Goals

## Overview

**The Accountant** is a TEE-backed key management system that provides secure, deterministic wallet generation and cryptographic operations with verifiable remote attestation.

## Requirements Overview

### Essential Features

1. **Deterministic Wallet Generation**
   - Same user ID always generates the same Ethereum wallet address
   - Keys derived securely within Intel TDX Trusted Execution Environment
   - Support for standard Ethereum operations (signing, address derivation)

2. **Message Signing**
   - Sign arbitrary messages with TEE-protected private keys
   - Standard ECDSA signatures compatible with Ethereum tooling
   - Verifiable signatures using standard cryptographic libraries

3. **Signature Verification**
   - Verify signatures against addresses or user IDs
   - Cryptographic proof of signature authenticity
   - Support for both internal and external verification

4. **Remote Attestation**
   - Generate Intel TDX attestation quotes for all key operations
   - Upload attestations to public blockchain explorer
   - Enable third-party verification of security guarantees

5. **Audit Trail**
   - Comprehensive logging of all key operations
   - Immutable audit logs with attestation data
   - Support for compliance and security audits

## Quality Goals

| Priority | Quality Goal | Scenario |
|----------|-------------|----------|
| 1 | **Security** | Private keys never exposed outside TEE; all operations attestable |
| 2 | **Reliability** | 99.9% uptime; graceful degradation if attestation upload fails |
| 3 | **Performance** | Key operations complete within 500ms; signing within 200ms |
| 4 | **Auditability** | Complete audit trail for all operations; public attestation verification |
| 5 | **Usability** | Simple REST API; clear error messages; comprehensive documentation |

## Stakeholders

| Role | Goal | Constraints |
|------|------|-------------|
| **End Users** | Secure wallet without managing private keys | Easy registration; fast operations |
| **Developers** | Integrate wallet services into applications | Clear API; good documentation; SDKs |
| **Security Auditors** | Verify security properties and attestations | Public audit logs; attestation verification |
| **Compliance Officers** | Ensure regulatory compliance | Audit trails; environment isolation; key rotation |
| **Operations Team** | Deploy and maintain the system | Docker deployment; health monitoring; clear logs |
| **Architecture Team** | Maintain system quality and evolution | Modular design; clear boundaries; testability |

## Business Context

### Use Cases

1. **Web3 Application Onboarding**
   - Provide wallets for users without requiring wallet management
   - Enable Web3 interactions without browser extensions
   - Support social recovery through deterministic keys

2. **Custodial Wallet Service**
   - Offer secure wallet-as-a-service for applications
   - Provide attestation proof of security
   - Enable compliance with custody regulations

3. **Signature Service**
   - Sign transactions and messages on behalf of users
   - Provide cryptographic proof of authenticity
   - Support multi-signature and policy-based signing

4. **Key Recovery**
   - Deterministic keys allow recovery from user ID
   - No seed phrases or private key backups required
   - Namespace isolation prevents production/staging key confusion

## Technical Context

### Technology Stack

- **Runtime**: Node.js 20 + TypeScript
- **Framework**: Next.js 15 (App Router)
- **TEE Integration**: Intel TDX via dstack SDK
- **Cryptography**: viem (Ethereum account operations)
- **Database**: PostgreSQL with Prisma ORM
- **Attestation**: Phala Cloud + t16z blockchain explorer
- **Deployment**: Docker containers on TDX-capable hardware

### Integration Points

1. **Intel TDX TEE** (Unix socket: `/var/run/dstack.sock`)
   - Key derivation
   - Attestation quote generation
   - Hardware root of trust

2. **Phala Cloud API** (`https://cloud-api.phala.network`)
   - Attestation quote verification
   - Public API (no authentication)
   - Automatic t16z integration

3. **PostgreSQL Database**
   - User data storage
   - Audit log persistence
   - Indexed queries for performance

4. **t16z Blockchain Explorer** (`https://proof.t16z.com`)
   - Public attestation viewing
   - Immutable audit trail
   - Third-party verification

## Architecture Constraints

### Technical Constraints

| Constraint | Description | Rationale |
|-----------|-------------|-----------|
| **Intel TDX Required** | Must run on TDX-capable hardware | TEE security guarantees |
| **Linux/amd64 Only** | Docker images must be `linux/amd64` | TDX availability |
| **Unix Socket Access** | Container needs `/var/run/dstack.sock` | TEE communication |
| **Node.js 20+** | Required for dstack SDK compatibility | SDK dependencies |
| **PostgreSQL Database** | Production deployments use PostgreSQL | Scalability and reliability |

### Organizational Constraints

| Constraint | Description | Rationale |
|-----------|-------------|-----------|
| **Open Source** | MIT licensed open source project | Community adoption |
| **Public Audit Trail** | Attestations publicly verifiable | Transparency and trust |
| **No Secrets in Attestations** | Report data hashed before embedding | Privacy protection |
| **Environment Isolation** | Separate namespaces per environment | Security boundaries |

### Conventions

| Convention | Description |
|------------|-------------|
| **API Design** | RESTful API with JSON request/response |
| **Error Handling** | Consistent error structure with HTTP status codes |
| **Logging** | Structured logging with emoji prefixes for readability |
| **Code Style** | TypeScript with strict mode; ESLint + Prettier |
| **Testing** | Unit tests for libraries; integration tests for API routes |
| **Documentation** | Inline comments + README + Architecture docs |

## Success Criteria

The project is successful if:

1. **Security**
   - ✅ Zero private key exposures in production
   - ✅ All operations generate valid attestation quotes
   - ✅ Independent security audit passes

2. **Performance**
   - ✅ P95 latency < 500ms for key operations
   - ✅ P95 latency < 200ms for signing operations
   - ✅ System handles 100+ concurrent users

3. **Reliability**
   - ✅ 99.9% uptime in production
   - ✅ Graceful degradation if attestation upload fails
   - ✅ Database operations never block key operations

4. **Usability**
   - ✅ Clear API documentation with examples
   - ✅ Comprehensive error messages
   - ✅ Easy Docker deployment

5. **Compliance**
   - ✅ Complete audit trail for all operations
   - ✅ Public attestation verification available
   - ✅ Support for compliance reporting (SOC 2, ISO 27001)

## Out of Scope

The following are explicitly out of scope for this version:

1. **Multi-Chain Support**: Only Ethereum-compatible chains (future: Bitcoin, Solana)
2. **Threshold Signatures**: No MPC or multi-signature support (future enhancement)
3. **Hardware Wallet Integration**: Server-side only, no hardware wallet support
4. **Key Rotation**: No per-user key rotation (namespace-level only)
5. **Account Abstraction**: No ERC-4337 or smart contract wallets
6. **Gas Sponsorship**: No transaction relay or gas payment
7. **NFT Operations**: Basic signing only, no NFT-specific features
8. **DeFi Integration**: No built-in DeFi protocol interactions
