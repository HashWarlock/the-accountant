# ADR-0002: Use Deterministic Key Derivation with Namespace Isolation

**Status**: Accepted
**Date**: 2024-09-09
**Decision Makers**: Architecture Team, Security Team
**Supersedes**: Previous key generation approach without namespace

## Context

After deploying the initial version, we discovered a **critical security issue**: users with the same userId across different environments or applications could receive identical private keys, leading to:
- Key collisions between production and staging
- Cross-application key reuse
- Inability to isolate environments cryptographically

The system needs to:
- Generate deterministic keys (same user = same key in same environment)
- Prevent key collisions across environments
- Support multiple tenants or application instances
- Allow for key rotation by changing namespace
- Maintain backward compatibility where possible

## Decision

We will implement **namespace-based deterministic key derivation** using the following structure:

```
wallet/{APP_NAMESPACE}/eth/{SHA256(userId)}
```

Where:
- `APP_NAMESPACE`: Environment-specific namespace (e.g., `the-accountant-prod`, `the-accountant-staging`)
- `SHA256(userId)`: Cryptographic hash of userId for consistent length and character safety
- Fixed chain indicator: `eth` for Ethereum-compatible derivation

## Rationale

### Why Namespace Isolation?

1. **Environment Separation**
   - Production, staging, and development use different namespaces
   - Keys are cryptographically isolated between environments
   - No risk of staging operations affecting production keys

2. **Multi-Tenancy**
   - Each tenant can have unique namespace
   - Supports SaaS deployment model
   - Tenant data cryptographically separated

3. **Key Rotation**
   - Changing namespace invalidates all keys
   - Enables application-wide key rotation
   - Supports compliance requirements for periodic rotation

4. **Application Isolation**
   - Multiple applications can use same dstack instance
   - No risk of key collisions between apps
   - Clear ownership boundaries

### Why Hash userId?

1. **Consistent Length**
   - SHA256 always produces 64-character hex string
   - Predictable path lengths for TEE
   - No variable-length path handling required

2. **Character Safety**
   - Email addresses may contain special characters
   - Hash produces URL-safe hex characters only
   - No escaping or encoding required

3. **Privacy**
   - userId (email) not directly visible in TEE paths
   - Hash provides pseudo-anonymization
   - Audit logs still contain original userId

4. **Determinism**
   - Same userId always produces same hash
   - Cryptographic consistency guaranteed
   - No risk of hash collisions (SHA256)

### Why Not BIP-32/BIP-44?

While BIP-32 hierarchical deterministic wallets are standard for crypto wallets, we chose our custom path structure because:

1. **TEE Compatibility**
   - dstack SDK uses path-based derivation, not BIP-32
   - BIP-32 requires master seed management
   - Path-based is simpler for TEE integration

2. **Flexibility**
   - Not tied to BIP-44 account structure
   - Easier to add custom metadata in path
   - Simpler namespace isolation

3. **Single-Key Model**
   - Each user has one wallet, not hierarchical tree
   - No need for account/change/index structure
   - Simpler security model

## Implementation

### Configuration

Environment variable `APP_NAMESPACE` (required):
```bash
# Production
export APP_NAMESPACE="the-accountant-prod"

# Staging
export APP_NAMESPACE="the-accountant-staging"

# Development
export APP_NAMESPACE="the-accountant-dev"

# Multi-tenant
export APP_NAMESPACE="the-accountant-tenant-acme"
```

### Code Implementation

In `lib/dstack.ts`:
```typescript
export async function getUserWalletKey(userId: string): Promise<GetKeyResponse> {
  // Hash userId for consistent, safe identifier
  const crypto = await import('crypto')
  const userIdHash = crypto.createHash('sha256').update(userId).digest('hex')

  // Get namespace from environment
  const appNamespace = process.env.APP_NAMESPACE || 'the-accountant-v1'

  // Construct unique derivation path
  const uniquePath = `wallet/${appNamespace}/eth/${userIdHash}`

  // Derive key from TEE using this path
  const keyResponse = await client.getKey(uniquePath, userId)

  return keyResponse
}
```

### Migration Strategy

**Breaking Change**: Changing namespace invalidates all existing keys.

For existing deployments:
1. Keep original namespace for backward compatibility
2. Use versioned namespaces: `app-v1`, `app-v2`
3. Plan gradual migration if namespace change needed
4. Document namespace in deployment configuration

## Consequences

### Positive

1. **Security**
   - Cryptographic isolation between environments
   - No key collisions across applications
   - Clear security boundaries

2. **Compliance**
   - Supports environment separation requirements
   - Enables key rotation for compliance
   - Auditable namespace configuration

3. **Flexibility**
   - Easy to add new environments
   - Supports multi-tenant deployments
   - Version-based namespaces for upgrades

4. **Debugging**
   - Clear indication of environment in logs
   - Namespace visible in error messages
   - Easy to verify correct configuration

### Negative

1. **Breaking Change**
   - Changing namespace invalidates all keys
   - Users get new addresses if namespace changes
   - Must plan migrations carefully

2. **Configuration Complexity**
   - Must set APP_NAMESPACE correctly
   - Risk of misconfiguration
   - Requires documentation and validation

3. **Key Rotation Limitations**
   - Cannot rotate individual user keys
   - All-or-nothing key rotation via namespace
   - May require user notification

4. **Testing Challenges**
   - Different keys in test vs. production
   - Cannot use production keys for testing
   - Requires separate test data

## Mitigation Strategies

### Configuration Validation
```typescript
// Validate APP_NAMESPACE at startup
if (!process.env.APP_NAMESPACE) {
  throw new Error('APP_NAMESPACE environment variable required')
}

// Warn if using default
if (process.env.APP_NAMESPACE === 'the-accountant-v1') {
  console.warn('Using default APP_NAMESPACE - set unique value for production')
}
```

### Documentation
- Comprehensive SECURITY.md with namespace configuration
- Deployment checklists including namespace verification
- Example configurations for each environment type
- Warning messages in code and documentation

### Monitoring
- Health check exposes current namespace (if EXPOSE_INFO=true)
- Audit logs include namespace in report data
- Startup logs show configured namespace

## Verification

Success criteria:
- [x] Users in different environments have different keys
- [x] Same user in same environment has same key
- [x] Namespace visible in audit logs and attestations
- [x] Clear documentation of namespace requirements
- [x] Validation prevents missing namespace

## Security Considerations

### Namespace Secrecy
**Question**: Should namespace be secret?

**Answer**: No, namespace isolation is cryptographic, not obscurity-based.
- TEE key derivation is the security boundary
- Knowing the namespace doesn't help derive keys
- Transparency aids debugging and auditing

### Hash Function Choice
**Why SHA256?**
- Widely trusted cryptographic hash
- 256-bit output provides excellent collision resistance
- Standard library support everywhere
- Consistent with TEE attestation hash usage

## Alternatives Considered

### 1. BIP-32 Hierarchical Deterministic Wallets
**Rejected** because:
- Requires master seed management
- More complex than needed for single-key-per-user model
- Less flexible for namespace isolation

### 2. UUID-based Keys
**Rejected** because:
- Not deterministic (different key each time)
- Requires secure storage of key-to-user mapping
- Loses key recovery property

### 3. Simple userId without Hashing
**Rejected** because:
- Variable path lengths
- Special character handling required
- Privacy concerns (email in path)

### 4. Namespace as Subject Instead of Path
**Rejected** because:
- Subject is for certificate CN, not derivation
- Path parameter is designed for derivation
- Less clear separation of concerns

## Future Considerations

### Multi-Chain Support
Future path structure could support multiple chains:
```
wallet/{APP_NAMESPACE}/{chain}/{SHA256(userId)}
```
Where chain ∈ {eth, btc, sol, ...}

### Hierarchical Namespaces
For enterprise deployments:
```
wallet/{org}/{tenant}/{environment}/{SHA256(userId)}
```

### Key Versioning
Support key rotation per user:
```
wallet/{APP_NAMESPACE}/eth/v{version}/{SHA256(userId)}
```

## References

- [SECURITY.md](../../../SECURITY.md) - Complete security documentation
- [BIP-32: Hierarchical Deterministic Wallets](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki)
- [SHA-256 Specification](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf)
- [dstack SDK Key Derivation](https://github.com/Phala-Network/dstack-sdk/blob/main/docs/key-derivation.md)

## Revision History

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2024-09-09 | 1.0 | Security Team | Initial decision after security audit |
| 2024-09-09 | 1.1 | Architecture Team | Added hash rationale |
| 2024-10-12 | 1.2 | Documentation | Added to architecture docs |
