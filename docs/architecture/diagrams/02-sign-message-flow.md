# Message Signing Flow

```mermaid
sequenceDiagram
    participant User
    participant API as API Server
    participant Wallet as Wallet Factory
    participant dstack as dstack Client
    participant TEE as Intel TDX TEE
    participant Phala as Phala Cloud
    participant DB as PostgreSQL

    User->>API: POST /api/users/:userId/sign<br/>{message}

    API->>DB: Find user by userId
    alt User not found
        DB-->>API: null
        API-->>User: 404 Not Found
    else User found
        DB-->>API: User {address, publicKey}

        API->>Wallet: createWalletWithAttestation(userId, 'sign', {message})

        Wallet->>dstack: getWalletKeyWithAttestation(userId, 'sign', {message})
        dstack->>dstack: Hash userId (SHA256)
        dstack->>dstack: Build path: wallet/{namespace}/eth/{hash}

        dstack->>TEE: getKey(path, subject)
        TEE-->>dstack: GetKeyResponse {key}

        dstack->>dstack: Create report data:<br/>{operation: 'sign', userId, publicKey,<br/> address, message (truncated)}
        dstack->>dstack: Hash report data (SHA256)

        dstack->>TEE: getQuote(reportDataHash)
        TEE-->>dstack: GetQuoteResponse {quote, event_log}

        opt ENABLE_ATTESTATION_UPLOAD=true
            dstack->>Phala: uploadAttestationQuote(quote, eventLog, reportData)
            Phala-->>dstack: {checksum, verificationUrls}
        end

        dstack-->>Wallet: {keyResponse, attestationQuote, checksum, URLs}

        Wallet->>Wallet: Create viem account
        Wallet-->>API: DstackWallet

        API->>Wallet: wallet.signMessage(message)
        Wallet->>Wallet: account.signMessage({message})
        Wallet-->>API: signature (0x...)

        API->>DB: auditLog.create({<br/>  operation: 'sign',<br/>  message,<br/>  signature,<br/>  attestationQuote,<br/>  checksum,<br/>  URLs<br/>})
        DB-->>API: Audit log created

        API-->>User: 200 OK<br/>{<br/>  signature,<br/>  address,<br/>  message,<br/>  attestationChecksum,<br/>  t16zVerificationUrl<br/>}
    end
```

## Flow Description

### 1. Sign Request
- User provides userId and message to sign
- API validates user exists in database
- Retrieves existing user record for verification

### 2. Wallet Recreation with Attestation
- Wallet is recreated from userId (deterministic)
- TEE derives same private key as during signup
- Attestation quote generated including message context
- Report data includes operation='sign' and message preview

### 3. Message Signing
- viem account created from TEE-derived private key
- Message signed using ECDSA on secp256k1 curve
- Signature format: 0x-prefixed hex string (132 characters)
- Signature includes v, r, s components

### 4. Audit Logging
- Complete signing operation logged to database
- Includes message, signature, and attestation data
- Links to user record via userId
- Stores verification URLs for public audit

### 5. Response
- Returns signature and address
- Includes attestation checksum for verification
- User can verify the signing operation on t16z Explorer

## Signature Verification

The signature can be verified using:
1. **Internal verification**: POST /api/verify with message and signature
2. **External verification**: Using any Ethereum signature verification tool
3. **Attestation verification**: Via t16z Explorer using verification URL

## Security Properties

- **Consistent signatures**: Same userId always produces signatures from same key
- **TEE-backed**: Signing happens with TEE-derived private key
- **Attestable operations**: Every signing operation has verifiable attestation
- **Audit trail**: Complete log of what was signed and when
- **Message integrity**: Message included in attestation report data

## Performance Considerations

- **Attestation upload**: Async with retry, max 30s timeout
- **TEE communication**: Unix socket, typically <100ms
- **Database writes**: Non-blocking audit log
- **Total latency**: Typically 200-500ms for signing + attestation
