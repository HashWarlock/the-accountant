# ADR-0003: Use Phala Cloud for Attestation Verification

**Status**: Accepted
**Date**: 2024-10-01
**Decision Makers**: Architecture Team
**Related**: ADR-0001 (TEE Selection)

## Context

Intel TDX TEE generates attestation quotes that prove key operations occurred within a trusted environment. These quotes need to be:
- Verified for authenticity (signature validation, measurement checks)
- Stored for audit purposes
- Made publicly accessible for third-party verification
- Integrated with blockchain explorers for transparency

Options for attestation verification:
1. Self-hosted verification service
2. Intel Attestation Service (IAS)
3. Azure Attestation Service
4. Phala Cloud attestation infrastructure
5. t16z blockchain explorer

## Decision

We will use **Phala Cloud public API** for attestation quote verification and storage, integrated with the **t16z blockchain explorer** for public verification.

## Rationale

### Why Phala Cloud?

1. **No API Key Required**
   - Public API with no authentication
   - Free tier suitable for production use
   - No account creation or management
   - Immediate integration

2. **TDX Specialization**
   - Built specifically for Intel TDX quotes
   - Handles complex quote parsing and verification
   - Understands TDX-specific measurements
   - Regular updates for TDX spec changes

3. **Public Verification**
   - Automatic integration with t16z explorer
   - Anyone can verify attestations independently
   - Supports compliance and audit requirements
   - Blockchain-based permanent record

4. **Developer Experience**
   - Simple REST API
   - Clear documentation
   - JSON request/response
   - Comprehensive error messages

5. **Infrastructure**
   - High availability
   - Global CDN
   - No operational burden
   - Maintained by Phala Network team

### Why Not Self-Hosted?

**Considered** but rejected due to:
- Complex TDX quote verification logic
- Requires Intel collateral management
- TCB (Trusted Computing Base) updates needed
- Operational complexity and maintenance burden
- Not cost-effective for our scale

### Why Not Intel IAS?

**Considered** but rejected due to:
- Primarily for SGX, not TDX (though TDX support exists)
- Requires registration and API keys
- More complex integration
- Less transparent than blockchain-based verification

### Why Not Azure Attestation?

**Considered** but rejected due to:
- Azure account required
- Cloud provider lock-in
- Not publicly verifiable without Azure access
- Additional costs

## Implementation

### Upload Flow

```typescript
export async function uploadQuoteToPhalaCloud(
  quote: string,
  eventLog?: string,
  metadata?: object
): Promise<PhalaCloudUploadResponse> {
  // POST to public API - no auth required
  const response = await fetch(
    'https://cloud-api.phala.network/api/v1/attestations/verify',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hex: quote })
    }
  )

  const result = await response.json()

  return {
    checksum: result.checksum,
    uploadedAt: result.uploaded_at,
    verificationUrl: `https://proof.t16z.com/reports/${result.checksum}`,
    status: result.quote?.verified ? 'verified' : 'uploaded'
  }
}
```

### Retry Logic

To handle transient network failures:
```typescript
const MAX_RETRY_ATTEMPTS = 3
const INITIAL_RETRY_DELAY = 1000 // 1 second

// Exponential backoff: 1s, 2s, 4s
for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
  try {
    return await uploadQuoteToPhalaCloud(quote, eventLog, metadata)
  } catch (error) {
    if (attempt < MAX_RETRY_ATTEMPTS) {
      const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt - 1)
      await sleep(delay)
    } else {
      throw error
    }
  }
}
```

### Best-Effort Upload

Attestation upload is non-blocking:
```typescript
// Key operation continues even if attestation upload fails
try {
  const attestationData = await uploadAttestationQuote(quote, eventLog, metadata)
  return { ...keyResponse, attestationData }
} catch (uploadError) {
  console.error('Attestation upload failed (non-critical):', uploadError)
  return { ...keyResponse } // Continue without attestation
}
```

### Configuration

```bash
# Enable/disable attestation upload
ENABLE_ATTESTATION_UPLOAD=true

# Optional: custom Phala Cloud API URL (default works)
PHALA_CLOUD_API_URL=https://cloud-api.phala.network/api/v1

# Optional: upload timeout (default 30s)
ATTESTATION_UPLOAD_TIMEOUT=30000
```

## Consequences

### Positive

1. **Simplicity**
   - No account or API key management
   - Simple HTTP integration
   - Clear documentation

2. **Public Auditability**
   - Anyone can verify attestations
   - Blockchain-based permanent record
   - Supports compliance requirements

3. **Reliability**
   - Managed by Phala Network
   - High availability infrastructure
   - No operational burden

4. **Cost**
   - Free public API
   - No per-operation fees
   - No infrastructure costs

5. **Integration**
   - Works with t16z explorer
   - Compatible with other TEE systems
   - Standard API format

### Negative

1. **External Dependency**
   - Relies on Phala Cloud availability
   - Network latency for uploads
   - Cannot verify offline

2. **Limited Control**
   - Cannot customize verification logic
   - Dependent on Phala Cloud updates
   - No SLA guarantees (free tier)

3. **Privacy**
   - Attestations are public by design
   - Report data visible on t16z
   - Cannot hide operation metadata

4. **Vendor Dependency**
   - Tied to Phala Cloud API
   - Migration requires code changes
   - API changes require updates

## Mitigation Strategies

### External Dependency
- **Best-effort upload**: Operations continue if upload fails
- **Retry logic**: 3 attempts with exponential backoff
- **Graceful degradation**: System works without attestation
- **Configuration toggle**: `ENABLE_ATTESTATION_UPLOAD` flag

### Privacy Considerations
- **Hash report data**: Only SHA256 hash in quote (64 bytes)
- **Truncate sensitive fields**: Messages and signatures truncated
- **Minimal metadata**: Only essential fields in report data
- **User awareness**: Document that attestations are public

### Migration Path
- **Abstract interface**: Isolate Phala Cloud logic to single module
- **Plugin architecture**: Support multiple verification backends
- **Configuration-driven**: Easy to switch providers via env vars

## Alternatives Considered

### 1. Self-Hosted Verification Service
**Pros**: Full control, no external dependencies
**Cons**: Complex implementation, operational burden, TCB management
**Verdict**: Not cost-effective for our scale

### 2. Azure Attestation
**Pros**: Enterprise SLA, Microsoft support
**Cons**: Requires Azure account, not public, vendor lock-in
**Verdict**: Too heavyweight, less transparent

### 3. No Attestation Verification
**Pros**: Simplest implementation
**Cons**: No cryptographic proof, reduced trust
**Verdict**: Doesn't meet security requirements

### 4. Intel Provisioning Certification Service (PCS)
**Pros**: Official Intel service
**Cons**: Complex setup, not user-friendly, requires registration
**Verdict**: Better suited for enterprise deployments

## Verification

Success criteria:
- [x] Attestations uploaded successfully to Phala Cloud
- [x] Public verification URLs generated
- [x] Attestations viewable on t16z Explorer
- [x] Operations continue if upload fails
- [x] Retry logic handles transient failures
- [x] No API keys or authentication required

## Security Considerations

### Quote Integrity
- Phala Cloud verifies quote signatures
- TCB measurements validated
- Collateral chain checked
- Only valid quotes accepted

### Report Data Privacy
- Report data hashed before embedding in quote
- Original report data stored in audit log (private)
- Public quote only contains hash
- Users should not include secrets in report data

### Trust Model
- Trust Phala Cloud for verification logic
- Trust t16z blockchain for immutability
- Trust Intel for TCB collateral
- Do NOT trust Phala Cloud with private keys (keys never sent)

## Performance Impact

| Operation | Without Attestation | With Attestation | Delta |
|-----------|-------------------|------------------|-------|
| Signup | ~150ms | ~1.2s | +1050ms |
| Sign | ~100ms | ~1.1s | +1000ms |
| Verify | ~50ms | ~1.0s | +950ms |

Upload adds ~1 second per operation but is async and non-blocking.

## Future Enhancements

### Multiple Verification Backends
```typescript
interface AttestationVerifier {
  upload(quote: string): Promise<VerificationResult>
  verify(checksum: string): Promise<VerificationStatus>
}

class PhalaCloudVerifier implements AttestationVerifier { ... }
class AzureAttestationVerifier implements AttestationVerifier { ... }
class SelfHostedVerifier implements AttestationVerifier { ... }
```

### Batch Upload
For high-throughput scenarios, batch multiple attestations:
```typescript
await uploadAttestationBatch([quote1, quote2, quote3])
```

### Caching
Cache verification results to reduce API calls:
```typescript
const verificationCache = new Map<string, VerificationStatus>()
```

## References

- [Phala Cloud API Documentation](https://docs.phala.network/api/remote-attestation/)
- [t16z Explorer](https://proof.t16z.com)
- [Intel TDX Attestation](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-trust-domain-extensions.html)
- [Confidential Computing Attestation](https://confidentialcomputing.io/wp-content/uploads/sites/10/2023/03/CCC_Attestation_White_Paper_V1.0.pdf)

## Revision History

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2024-10-01 | 1.0 | Architecture Team | Initial decision |
| 2024-10-12 | 1.1 | Documentation | Added to architecture docs |
