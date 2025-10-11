# System Data Flow Architecture

## Overview Data Flow

```mermaid
graph TB
    User[User Request] --> API[API Layer]
    API --> Validation[Request Validation]

    Validation --> WalletOps[Wallet Operations]
    WalletOps --> TEE[TEE Key Derivation]
    WalletOps --> Crypto[Cryptographic Operations]

    TEE --> Attestation[Attestation Generation]
    Attestation --> Upload[Cloud Upload]

    API --> DB[(PostgreSQL)]
    Upload --> PhalaCLoud[Phala Cloud]
    Upload --> T16z[t16z Explorer]

    Crypto --> Response[API Response]
    DB --> Response
    Upload -.-> AuditLog[Audit Log]
    AuditLog --> DB

    Response --> User

    style TEE fill:#f9f,stroke:#333,stroke-width:4px
    style Attestation fill:#bbf,stroke:#333,stroke-width:2px
    style DB fill:#bfb,stroke:#333,stroke-width:2px
```

## Key Derivation Data Flow

```mermaid
graph LR
    A[User ID] --> B[SHA256 Hash]
    B --> C[Derivation Path]
    D[APP_NAMESPACE] --> C
    C --> E{TEE Socket<br/>/var/run/dstack.sock}

    E --> F[Intel TDX TEE]
    F --> G[Derived Private Key<br/>32 bytes]

    G --> H[secp256k1 Public Key]
    H --> I[Keccak256 Hash]
    I --> J[Ethereum Address<br/>last 20 bytes]

    G -.-> K[Never Exposed]
    J --> L[Stored in DB]
    H --> L

    style F fill:#f9f,stroke:#333,stroke-width:4px
    style K fill:#faa,stroke:#333,stroke-width:2px,stroke-dasharray: 5 5
    style L fill:#bfb,stroke:#333,stroke-width:2px
```

## Attestation Data Flow

```mermaid
sequenceDiagram
    participant App as Application
    participant TEE as Intel TDX TEE
    participant Hash as SHA256
    participant Phala as Phala Cloud
    participant T16z as t16z Explorer
    participant DB as Database

    App->>App: Create report data<br/>{operation, userId, publicKey, address, message}
    App->>Hash: Hash report data
    Hash-->>App: 32-byte hash

    App->>TEE: getQuote(reportDataHash)
    Note over TEE: Report data hash embedded<br/>in quote application field
    TEE->>TEE: Generate TDX Quote<br/>(~8KB)
    TEE-->>App: {quote, event_log}

    App->>Phala: POST /attestations/verify<br/>{hex: quote}
    Phala->>Phala: Verify quote authenticity
    Phala->>Phala: Calculate checksum
    Phala-->>App: {checksum, verified, uploaded_at}

    App->>App: Generate verification URLs<br/>using checksum

    Note over T16z: Automatically available<br/>via Phala Cloud integration

    App->>DB: Store attestation data<br/>{quote, checksum, URLs}
    DB-->>App: Audit log created

    App-->>App: Return to user<br/>{checksum, t16zVerificationUrl}
```

## Database Data Model

```mermaid
erDiagram
    USER ||--o{ AUDIT_LOG : "has many"

    USER {
        string id PK "cuid"
        string email UK "Unique email"
        string userId UK "Unique user identifier"
        string pubKeyHex "Uncompressed public key"
        string address "Ethereum address"
        datetime createdAt "Registration timestamp"
    }

    AUDIT_LOG {
        string id PK "cuid"
        string userId FK "References User.userId"
        string operation "signup|sign|verify"
        string attestationQuote "Hex-encoded TEE quote"
        string eventLog "Hex-encoded event log"
        string applicationData "JSON report data"
        string address "Address at operation time"
        string publicKey "Public key at operation time"
        string message "Message (for sign ops)"
        string signature "Signature (for sign ops)"
        string attestationChecksum "SHA256 of quote"
        string phalaVerificationUrl "Phala Cloud URL"
        string t16zVerificationUrl "t16z Explorer URL"
        string verificationStatus "pending|verified|failed"
        datetime quoteUploadedAt "Quote upload timestamp"
        datetime createdAt "Operation timestamp"
    }
```

## Data Transformation Pipeline

```mermaid
graph TB
    subgraph Input
        A[User ID<br/>alice@example.com]
        B[APP_NAMESPACE<br/>the-accountant-prod]
    end

    subgraph "Key Derivation"
        C[SHA256<br/>a665a45920422f9d...]
        D[Path<br/>wallet/the-accountant-prod/eth/a665a45...]
    end

    subgraph "TEE Processing"
        E[Derive Private Key<br/>0x... 32 bytes]
        F[Generate Public Key<br/>secp256k1 point]
        G[Calculate Address<br/>Keccak256 last 20 bytes]
    end

    subgraph Output
        H[Address<br/>0x742d35Cc6634C0532925...]
        I[Public Key<br/>0x04... 65 bytes]
    end

    subgraph Storage
        J[(User Table<br/>email, userId, address, pubKeyHex)]
    end

    A --> C
    B --> D
    C --> D
    D --> E
    E --> F
    F --> I
    F --> G
    G --> H

    H --> J
    I --> J
    A --> J

    style E fill:#f9f,stroke:#333,stroke-width:4px
    style J fill:#bfb,stroke:#333,stroke-width:2px
```

## Attestation Report Data Structure

```mermaid
graph TB
    subgraph "Report Data (Pre-Hash)"
        RD[JSON Object]
        RD --> Op[operation: 'sign']
        RD --> UID[userId: 'alice']
        RD --> PK[publicKey: '0x04...']
        RD --> Addr[address: '0x742d...']
        RD --> Ts[timestamp: ISO8601]
        RD --> NS[appNamespace: 'prod']
        RD --> Msg[message?: truncated]
        RD --> Sig[signature?: truncated]
    end

    subgraph "Hashing for TEE"
        Hash[SHA256 Hash<br/>32 bytes]
    end

    subgraph "TEE Quote"
        Quote[TDX Attestation Quote<br/>~8KB binary]
        Quote --> Header[Header: TEE type, version]
        Quote --> Body[Body: measurements, RTMR]
        Quote --> AppData[Report Data Field<br/>64 bytes max<br/>Contains: SHA256 hash]
        Quote --> Sig[Signature Chain]
    end

    subgraph Storage
        DB[(AuditLog Table)]
        DB --> FullReport[applicationData: Full JSON]
        DB --> QuoteHex[attestationQuote: Hex string]
        DB --> Checksum[attestationChecksum: SHA256 of quote]
    end

    RD --> Hash
    Hash --> AppData
    Quote --> QuoteHex
    RD --> FullReport
    Hash --> Checksum

    style AppData fill:#bbf,stroke:#333,stroke-width:2px
    style FullReport fill:#bfb,stroke:#333,stroke-width:2px
```

## API Data Flow Patterns

### Pattern 1: Synchronous Response
```mermaid
graph LR
    A[Client Request] --> B[API Validation]
    B --> C[TEE Operation]
    C --> D[Generate Response]
    D --> E[Return to Client]
    C -.-> F[Async Audit Log]
    F -.-> G[(Database)]
```

### Pattern 2: Attestation Upload (Best Effort)
```mermaid
graph TB
    A[TEE Quote Generated] --> B{Upload Enabled?}
    B -->|Yes| C[Upload to Phala Cloud]
    B -->|No| D[Skip Upload]

    C --> E{Success?}
    E -->|Yes| F[Store Checksum & URLs]
    E -->|No| G[Retry with Backoff]

    G --> H{Max Retries?}
    H -->|No| C
    H -->|Yes| I[Log Error, Continue]

    F --> J[Continue Operation]
    D --> J
    I --> J

    style I fill:#faa,stroke:#333,stroke-width:2px
    style J fill:#bfb,stroke:#333,stroke-width:2px
```

## Data Security Properties

### Data Classification
```mermaid
graph TB
    subgraph "Public Data"
        A[Ethereum Address]
        B[Public Key]
        C[Attestation Quote]
        D[Verification URLs]
    end

    subgraph "Sensitive Data"
        E[User Email]
        F[User ID]
    end

    subgraph "Secret Data"
        G[Private Key]
    end

    subgraph "TEE Only"
        H[Key Derivation Path]
    end

    G -.-> I[Never Leaves TEE]
    H -.-> I

    A --> J[(Database)]
    B --> J
    C --> J
    E --> J
    F --> J

    D --> K[Public Blockchain]

    style G fill:#f99,stroke:#333,stroke-width:4px
    style H fill:#f99,stroke:#333,stroke-width:4px
    style I fill:#faa,stroke:#333,stroke-width:2px,stroke-dasharray: 5 5
```

## Data Retention and Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Created: User Signup
    Created --> Active: Wallet Created
    Active --> Signing: Sign Operations
    Signing --> Active: Operation Complete
    Active --> AuditLog: All Operations Logged
    AuditLog --> Retention: 7 years (configurable)
    Active --> Archived: User Request
    Archived --> Deleted: Retention Period End
    Deleted --> [*]

    note right of AuditLog
        Audit logs include:
        - Attestation quotes
        - Operation timestamps
        - Verification URLs
        - Immutable audit trail
    end note

    note right of Archived
        Private keys remain
        derivable from userId
        if namespace unchanged
    end note
```

## Performance Characteristics

| Operation | Typical Latency | Data Size | Bottleneck |
|-----------|----------------|-----------|------------|
| Key Derivation | 50-100ms | 32 bytes | TEE socket |
| Quote Generation | 100-200ms | ~8KB | TEE processing |
| Attestation Upload | 500-1000ms | ~8KB | Network |
| Database Write | 10-50ms | ~500 bytes | Disk I/O |
| Signature Creation | 5-10ms | 132 bytes | CPU |
| **Total (with attestation)** | **~1-2 seconds** | **~8.5KB** | **Network** |
| **Total (without attestation)** | **~200-300ms** | **~500 bytes** | **TEE** |
