# User Signup Flow

```mermaid
sequenceDiagram
    participant User
    participant API as API Server
    participant Wallet as Wallet Factory
    participant dstack as dstack Client
    participant TEE as Intel TDX TEE
    participant Phala as Phala Cloud
    participant DB as PostgreSQL

    User->>API: POST /api/signup<br/>{email, userId}

    API->>DB: Check if user exists
    alt User already exists
        DB-->>API: User found
        API-->>User: 409 Conflict
    else User not found
        API->>Wallet: createWalletWithAttestation(userId, 'signup')

        Wallet->>dstack: getWalletKeyWithAttestation(userId)
        dstack->>dstack: Hash userId (SHA256)
        dstack->>dstack: Build path: wallet/{namespace}/eth/{hash}

        dstack->>TEE: getKey(path, subject)
        TEE->>TEE: Derive private key from path
        TEE-->>dstack: GetKeyResponse<br/>{key, signature_chain}

        dstack->>dstack: Convert key to account
        dstack->>dstack: Create report data<br/>{operation, userId, publicKey, address}
        dstack->>dstack: Hash report data (SHA256)

        dstack->>TEE: getQuote(reportDataHash)
        TEE->>TEE: Generate attestation quote
        TEE-->>dstack: GetQuoteResponse<br/>{quote, event_log}

        dstack->>Phala: uploadAttestationQuote(quote, eventLog, reportData)
        Phala->>Phala: Verify quote
        Phala-->>dstack: {checksum, verificationUrls}

        dstack-->>Wallet: {keyResponse, attestationQuote, checksum, URLs}

        Wallet->>Wallet: Create viem account<br/>from private key
        Wallet-->>API: DstackWallet<br/>{address, publicKey, attestationQuote}

        API->>DB: user.create({<br/>  email,<br/>  userId,<br/>  pubKeyHex,<br/>  address<br/>})
        DB-->>API: User created

        API->>DB: auditLog.create({<br/>  operation: 'signup',<br/>  attestationQuote,<br/>  checksum,<br/>  URLs<br/>})
        DB-->>API: Audit log created

        API-->>User: 201 Created<br/>{<br/>  address,<br/>  publicKey,<br/>  attestationChecksum,<br/>  t16zVerificationUrl<br/>}
    end
```

## Flow Description

### 1. User Registration Request
- User submits email and userId to create a new wallet
- API validates the request and checks for existing user

### 2. Key Derivation in TEE
- userId is hashed using SHA256 for consistent identifier
- Derivation path is constructed: `wallet/{APP_NAMESPACE}/eth/{hash}`
- TEE derives a deterministic private key from this unique path
- Same userId + namespace will always produce the same key

### 3. Attestation Quote Generation
- Report data is created with operation context (userId, publicKey, address)
- Report data is hashed to fit within 64-byte TEE limit
- TEE generates an attestation quote proving the key derivation
- Quote includes the report data hash in application-specific field

### 4. Attestation Upload
- Quote is uploaded to Phala Cloud for verification
- Phala Cloud verifies the quote authenticity
- Returns checksum and public verification URLs (t16z Explorer)
- Upload happens with retry logic (max 3 attempts)

### 5. Database Persistence
- User record created with address and public key
- Audit log entry created with full attestation data
- Includes verification URLs for public audit trail

### 6. Response
- User receives their Ethereum address and public key
- Includes attestation checksum and verification URL
- Attestation can be verified independently on t16z Explorer

## Security Properties

- **Private key never exposed**: Key is derived in TEE and converted directly to wallet
- **Deterministic addresses**: Same userId always gets same address
- **Attestable operations**: Every signup generates verifiable attestation
- **Public auditability**: Attestations viewable on public blockchain explorer
- **Namespace isolation**: APP_NAMESPACE ensures environment separation

## Error Handling

- **User exists**: Returns 409 Conflict with existing address
- **TEE unavailable**: Falls back to dev mode (non-production only)
- **Attestation upload fails**: Non-blocking, continues without attestation
- **Database error**: Returns 500 with error details
