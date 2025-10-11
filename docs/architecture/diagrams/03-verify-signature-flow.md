# Signature Verification Flow

```mermaid
sequenceDiagram
    participant User
    participant API as API Server
    participant Wallet as Wallet Factory
    participant dstack as dstack Client
    participant TEE as Intel TDX TEE
    participant viem as viem Library
    participant DB as PostgreSQL

    User->>API: POST /api/verify<br/>{message, signature, userId?, address?}

    alt Verification by userId
        API->>DB: Find user by userId
        DB-->>API: User {address, publicKey}

        API->>Wallet: createWalletWithAttestation(userId, 'verify', {message, signature})
        Wallet->>dstack: getWalletKeyWithAttestation(userId, 'verify', {...})
        dstack->>TEE: getKey(path, subject)
        TEE-->>dstack: GetKeyResponse {key}

        dstack->>dstack: Create report data:<br/>{operation: 'verify', userId, message, signature}
        dstack->>TEE: getQuote(reportDataHash)
        TEE-->>dstack: GetQuoteResponse

        dstack-->>Wallet: {keyResponse, attestationQuote}
        Wallet->>Wallet: Create viem account
        Wallet-->>API: DstackWallet {address}

        API->>API: expectedAddress = wallet.address

    else Verification by address
        API->>API: expectedAddress = address (from request)
    end

    API->>viem: verifyMessage({<br/>  address: expectedAddress,<br/>  message,<br/>  signature<br/>})

    viem->>viem: Recover signer address<br/>from signature
    viem->>viem: Compare with<br/>expectedAddress

    alt Signature valid
        viem-->>API: true
        API->>DB: auditLog.create({<br/>  operation: 'verify',<br/>  verificationStatus: 'verified'<br/>})
        API-->>User: 200 OK<br/>{<br/>  valid: true,<br/>  address: expectedAddress,<br/>  message,<br/>  signature<br/>}
    else Signature invalid
        viem-->>API: false
        API->>DB: auditLog.create({<br/>  operation: 'verify',<br/>  verificationStatus: 'failed'<br/>})
        API-->>User: 200 OK<br/>{<br/>  valid: false,<br/>  error: 'Signature invalid'<br/>}
    end
```

## Flow Description

### 1. Verification Request
User submits verification request with:
- **message**: Original message that was signed
- **signature**: 0x-prefixed signature to verify
- **userId** OR **address**: Identifier of expected signer

### 2. Address Resolution

#### Option A: Verification by userId
- Look up user in database to get their address
- Recreate wallet from userId to confirm address
- Generate attestation for verification operation
- Use wallet's derived address as expected signer

#### Option B: Verification by address
- Use provided address directly
- No database lookup required
- No TEE interaction needed
- Faster verification path

### 3. Cryptographic Verification
- Use viem's `verifyMessage` function
- Recovers signer's address from signature using ECDSA
- Compares recovered address with expected address
- Returns boolean result

### 4. Audit Logging
- Log verification attempt with result
- Includes message, signature, and verification status
- Stores attestation if userId-based verification
- Non-blocking database write

### 5. Response
- Returns verification result (valid/invalid)
- Includes address, message, and signature
- If invalid, includes error description

## Verification Methods

### Method 1: User ID Verification
```bash
curl -X POST http://localhost:3000/api/verify \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hello, world!",
    "signature": "0x...",
    "userId": "alice"
  }'
```

**Advantages**:
- Validates user exists in system
- Links verification to specific user
- Generates attestation for audit trail
- Most secure option

**Use cases**:
- Internal application verification
- User-specific operations
- Compliance and audit requirements

### Method 2: Address Verification
```bash
curl -X POST http://localhost:3000/api/verify \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hello, world!",
    "signature": "0x...",
    "address": "0x..."
  }'
```

**Advantages**:
- Faster (no database or TEE interaction)
- Works with any Ethereum address
- No user registration required

**Use cases**:
- Public signature verification
- Third-party signature validation
- External wallet signatures

## Security Properties

- **Cryptographic soundness**: Uses standard ECDSA signature recovery
- **No private key exposure**: Verification requires only public data
- **Address authenticity**: TEE-derived addresses are attestable
- **Audit trail**: All verifications logged with status
- **Replay protection**: Message + signature must match exactly

## Verification Guarantees

When verification succeeds:
1. Signature was created by the private key for the given address
2. Message was not tampered with
3. If userId-based: User exists and address matches their wallet

When verification fails:
1. Signature invalid for given message
2. Signer address doesn't match expected address
3. Message may have been modified
4. Or wrong signature/address combination

## Performance

- **Address-based verification**: ~10ms (signature recovery only)
- **UserId-based verification**: ~200ms (includes TEE + database)
- **With attestation**: +30-100ms (attestation upload)
- **Audit logging**: Async, non-blocking
