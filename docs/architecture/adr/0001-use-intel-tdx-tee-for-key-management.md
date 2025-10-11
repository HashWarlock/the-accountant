# ADR-0001: Use Intel TDX TEE for Key Management

**Status**: Accepted
**Date**: 2024-09-09
**Decision Makers**: Architecture Team
**Consulted**: Security Team, Phala Network

## Context

The Accountant requires a secure method for generating and managing cryptographic keys for user wallets. The system needs to:
- Generate deterministic keys that are consistent per user
- Protect private keys from exposure to the application layer
- Provide cryptographic proof of key operations (attestation)
- Scale to handle multiple users without key collisions
- Support standard Ethereum wallet operations (signing, address derivation)

### Options Considered

1. **Software-based key generation** (HSM simulation)
2. **Cloud KMS** (AWS KMS, Google Cloud KMS, Azure Key Vault)
3. **Hardware Security Module (HSM)**
4. **Trusted Execution Environment (TEE)** - Intel TDX, AMD SEV, ARM TrustZone

## Decision

We will use **Intel TDX (Trust Domain Extensions)** Trusted Execution Environment via the dstack SDK for all key management operations.

## Rationale

### Why TEE over other options?

#### vs. Software-based
- **Attestation**: TEE provides hardware-backed remote attestation
- **Isolation**: Keys never leave secure enclave
- **Trust model**: Hardware-backed root of trust
- **Compliance**: Meets regulatory requirements for key security

#### vs. Cloud KMS
- **Control**: No dependency on cloud provider key material
- **Cost**: No per-operation fees
- **Latency**: Local Unix socket vs. network API calls
- **Portability**: Can run anywhere (cloud, on-prem, edge)
- **Auditability**: Full control over attestation and audit trails

#### vs. Traditional HSM
- **Cost**: TEE is commodity hardware vs. specialized HSM devices
- **Scalability**: Horizontal scaling with standard servers
- **Development**: Standard programming model vs. HSM APIs
- **Attestation**: Built-in remote attestation support

### Why Intel TDX specifically?

1. **Industry Standard**: Intel TDX is widely supported across cloud providers
2. **Mature Technology**: Based on Intel SGX with improved security model
3. **Phala Network Integration**: Excellent SDK and tooling support
4. **Attestation Infrastructure**: Public verification via Phala Cloud and t16z
5. **Memory Encryption**: Full memory encryption for confidential computing

## Implementation Details

### dstack SDK Integration
- **Library**: `@phala/dstack-sdk v0.5.5`
- **Socket**: Unix socket at `/var/run/dstack.sock`
- **Key Derivation**: Deterministic path-based derivation
- **Attestation**: Automatic TDX quote generation

### Key Derivation Path Structure
```
wallet/{APP_NAMESPACE}/eth/{SHA256(userId)}
```

This ensures:
- Namespace isolation between environments
- Consistent keys per user
- No collisions across applications
- Auditable derivation paths

### Fallback Strategy
- **Production**: TEE required, fail if unavailable
- **Development**: Mock keys for local testing only
- **Staging**: Real TEE environment for pre-production testing

## Consequences

### Positive

1. **Security**
   - Hardware-backed key protection
   - Keys never exposed to application layer
   - Remote attestation for all operations
   - Cryptographic proof of security guarantees

2. **Compliance**
   - Meets FIPS requirements for key management
   - Auditable key operations with attestation
   - Supports regulatory compliance (SOC 2, ISO 27001)

3. **Performance**
   - Low latency: 50-200ms for key operations
   - No network dependency for key derivation
   - Scalable with standard x86 servers

4. **Cost**
   - No per-operation fees
   - Commodity hardware
   - No specialized HSM equipment

5. **Developer Experience**
   - Simple TypeScript SDK
   - Standard Unix socket communication
   - Clear error handling

### Negative

1. **Hardware Dependency**
   - Requires Intel TDX capable processors
   - Not available on all cloud providers (yet)
   - ARM/AMD require different TEE technologies

2. **Deployment Complexity**
   - Docker requires specific configuration
   - Socket mounting required
   - Platform must be `linux/amd64`

3. **Development Environment**
   - TEE not available on local dev machines
   - Requires fallback mock implementation
   - Testing attestation requires real TEE environment

4. **Vendor Lock-in**
   - Tied to Intel TDX architecture
   - Migration to other TEE platforms requires refactoring
   - Phala Network dependency for attestation services

5. **Debugging Challenges**
   - Limited observability inside TEE
   - Cannot inspect private keys even for debugging
   - Requires special tooling for TEE diagnostics

## Mitigation Strategies

### Hardware Dependency
- Cloud deployment on TDX-capable providers (Phala, Azure DCsv3)
- Development fallback mode for local testing
- Abstract TEE interface for future multi-TEE support

### Deployment Complexity
- Comprehensive Docker documentation
- Health checks for TEE availability
- Automated deployment scripts
- Infrastructure as Code (Terraform, Kubernetes)

### Development Environment
- Mock TEE client for local development
- Staging environment with real TEE
- Clear documentation on environment differences

### Vendor Lock-in
- Abstract key derivation interface
- Isolate dstack SDK to single module (`lib/dstack.ts`)
- Document migration path to other TEE platforms

## Alternatives Considered

### 1. AWS KMS
**Rejected** due to:
- Cloud provider lock-in
- Per-operation costs
- Network latency for all operations
- Limited attestation support

### 2. Threshold Signatures (MPC)
**Deferred** to future version:
- More complex implementation
- Higher latency for signing
- Good for additional security layer

### 3. Hardware Wallet Integration
**Rejected** for:
- Not suitable for server-side operations
- Requires user interaction
- Limited scalability

## Verification

The decision will be considered successful if:
- [x] All key operations complete within 500ms (excluding network)
- [x] Attestation quotes generated for all operations
- [x] Zero private key exposures in logs or errors
- [x] Successful deployment on production TEE hardware
- [x] Audit trail with verifiable attestations

## References

- [Intel TDX Architecture](https://www.intel.com/content/www/us/en/developer/tools/trust-domain-extensions/overview.html)
- [Phala dstack SDK](https://github.com/Phala-Network/dstack-sdk)
- [Confidential Computing Consortium](https://confidentialcomputing.io/)
- [TEE Security Analysis](https://arxiv.org/abs/2106.11170)

## Revision History

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2024-09-09 | 1.0 | Architecture Team | Initial decision |
| 2024-10-12 | 1.1 | Documentation | Added to architecture docs |
