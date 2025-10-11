# Security Threat Model

## Executive Summary

This document provides a comprehensive threat model for The Accountant, a TEE-backed key management system. It identifies potential security threats, assesses their impact and likelihood, and documents mitigation strategies.

## System Security Boundaries

```mermaid
graph TB
    subgraph "Trust Boundary: TEE"
        TEE[Intel TDX TEE]
        PrivKey[Private Keys]
        KeyDeriv[Key Derivation]
    end

    subgraph "Trust Boundary: Application"
        API[API Server]
        Wallet[Wallet Library]
        Audit[Audit Logger]
    end

    subgraph "Trust Boundary: Data Store"
        DB[(PostgreSQL)]
        AuditLog[Audit Logs]
        UserData[User Records]
    end

    subgraph "Untrusted: External"
        User[User Requests]
        Phala[Phala Cloud]
        Network[Network]
    end

    User -->|HTTPS| API
    API -->|Unix Socket| TEE
    API --> DB
    TEE --> PrivKey
    TEE --> KeyDeriv
    API -->|Best Effort| Phala

    style TEE fill:#90EE90,stroke:#333,stroke-width:4px
    style PrivKey fill:#90EE90,stroke:#333,stroke-width:4px
    style KeyDeriv fill:#90EE90,stroke:#333,stroke-width:4px
    style API fill:#FFE4B5,stroke:#333,stroke-width:2px
    style DB fill:#FFE4B5,stroke:#333,stroke-width:2px
    style User fill:#FFB6C1,stroke:#333,stroke-width:2px
    style Network fill:#FFB6C1,stroke:#333,stroke-width:2px
```

## Assets and Threat Actors

### Critical Assets

1. **Private Keys** (Highest Value)
   - **Location**: Intel TDX TEE only
   - **Access**: TEE key derivation function only
   - **Impact if compromised**: Complete wallet takeover
   - **Protection**: Hardware isolation, never leaves TEE

2. **User Identifiers** (High Value)
   - **Location**: Database, API memory, TEE paths
   - **Access**: API server, database admin
   - **Impact if compromised**: User enumeration, targeted attacks
   - **Protection**: Database encryption, access controls

3. **Attestation Quotes** (Medium Value)
   - **Location**: Database, Phala Cloud, t16z blockchain
   - **Access**: Public (by design)
   - **Impact if compromised**: None (quotes are meant to be public)
   - **Protection**: Integrity via cryptographic signatures

4. **Audit Logs** (Medium Value)
   - **Location**: PostgreSQL database
   - **Access**: API server, database admin, auditors
   - **Impact if compromised**: Loss of audit trail
   - **Protection**: Database backups, immutable writes

5. **APP_NAMESPACE** (Medium Value)
   - **Location**: Environment variables, configuration
   - **Access**: Operations team, deployment systems
   - **Impact if compromised**: Key derivation knowledge (not keys themselves)
   - **Protection**: Configuration management, documentation

### Threat Actors

| Actor | Motivation | Capability | Likelihood |
|-------|-----------|-----------|------------|
| **External Attacker** | Financial gain (steal keys) | Network attacks, API exploits | Medium |
| **Malicious Insider** | Financial gain, sabotage | Database access, code access | Low |
| **Nation State** | Surveillance, intelligence | Advanced persistent threat | Very Low |
| **Competitor** | Reputation damage | Public attacks, DDoS | Low |
| **Curious User** | Exploration, bug bounty | API fuzzing, enumeration | Medium |

## Threat Analysis (STRIDE Model)

### Spoofing

#### T-S-01: User Identity Spoofing
**Description**: Attacker creates wallet for victim's email/userId before victim signs up.

**Likelihood**: Medium | **Impact**: High | **Risk**: High

**Attack Vector**:
1. Attacker learns victim's email (alice@example.com)
2. Attacker calls `/api/signup` with victim's email before victim
3. Attacker receives victim's deterministic wallet address
4. Attacker can now sign messages as victim

**Mitigation**:
- ✅ **Implemented**: Email/userId uniqueness enforced in database
- ✅ **Implemented**: First-come-first-served registration
- ⚠️ **Recommended**: Add email verification before wallet creation
- ⚠️ **Recommended**: Multi-factor authentication for signup

**Status**: Partially Mitigated

---

#### T-S-02: TEE Attestation Spoofing
**Description**: Attacker generates fake attestation quotes to impersonate TEE.

**Likelihood**: Very Low | **Impact**: High | **Risk**: Low

**Attack Vector**:
1. Attacker generates fake TDX quote
2. Attacker uploads quote to Phala Cloud
3. Quote verification should fail but attacker bypasses

**Mitigation**:
- ✅ **Implemented**: Phala Cloud verifies quote signatures
- ✅ **Implemented**: Intel collateral chain validation
- ✅ **Implemented**: TCB measurements checked
- ✅ **Implemented**: Public verification on t16z

**Status**: Fully Mitigated

---

### Tampering

#### T-T-01: API Request Tampering
**Description**: Attacker modifies API requests in transit (MITM).

**Likelihood**: Low (with HTTPS) | **Impact**: High | **Risk**: Medium

**Attack Vector**:
1. Attacker intercepts API request
2. Attacker modifies payload (e.g., userId, message)
3. Modified request processed by server

**Mitigation**:
- ✅ **Implemented**: HTTPS/TLS for all API communications
- ✅ **Implemented**: Request validation and sanitization
- ⚠️ **Recommended**: Add HSTS headers
- ⚠️ **Recommended**: Certificate pinning for client SDKs

**Status**: Mostly Mitigated

---

#### T-T-02: Database Tampering
**Description**: Attacker modifies audit logs or user records in database.

**Likelihood**: Low | **Impact**: High | **Risk**: Medium

**Attack Vector**:
1. Attacker gains database access (SQL injection, compromised credentials)
2. Attacker modifies audit logs to hide malicious activity
3. Attacker modifies user records to reassign wallets

**Mitigation**:
- ✅ **Implemented**: Prisma ORM prevents SQL injection
- ✅ **Implemented**: Database access controls and authentication
- ⚠️ **Recommended**: Database audit logging
- ⚠️ **Recommended**: Immutable audit log tables
- ⚠️ **Recommended**: Regular database integrity checks

**Status**: Partially Mitigated

---

#### T-T-03: Attestation Quote Tampering
**Description**: Attacker modifies attestation quote before upload.

**Likelihood**: Low | **Impact**: Medium | **Risk**: Low

**Attack Vector**:
1. Attacker intercepts quote between TEE and API
2. Attacker modifies quote contents
3. Modified quote uploaded to Phala Cloud

**Mitigation**:
- ✅ **Implemented**: Quotes are cryptographically signed by TEE
- ✅ **Implemented**: Phala Cloud verifies signatures
- ✅ **Implemented**: Any tampering detected by verification
- ✅ **Implemented**: Unix socket communication (local only)

**Status**: Fully Mitigated

---

### Repudiation

#### T-R-01: User Denies Signing Operation
**Description**: User claims they didn't sign a message that they actually did.

**Likelihood**: Medium | **Impact**: Medium | **Risk**: Medium

**Attack Vector**:
1. User signs message via API
2. User later denies signing it
3. No way to prove user initiated the operation

**Mitigation**:
- ✅ **Implemented**: Complete audit trail with timestamps
- ✅ **Implemented**: Attestation quotes link operations to specific keys
- ⚠️ **Recommended**: Add authentication logs (IP, session token)
- ⚠️ **Recommended**: Two-factor authentication for sensitive operations
- ⚠️ **Recommended**: Email notifications for signing operations

**Status**: Partially Mitigated

---

#### T-R-02: Admin Denies Configuration Change
**Description**: Administrator denies changing APP_NAMESPACE or system config.

**Likelihood**: Low | **Impact**: High | **Risk**: Medium

**Attack Vector**:
1. Admin changes APP_NAMESPACE, invalidating all keys
2. Admin denies making the change
3. No audit trail of configuration changes

**Mitigation**:
- ⚠️ **Recommended**: Configuration management with Git history
- ⚠️ **Recommended**: Deployment audit logs
- ⚠️ **Recommended**: Kubernetes ConfigMap change tracking
- ⚠️ **Recommended**: Alert on namespace changes

**Status**: Not Mitigated

---

### Information Disclosure

#### T-I-01: Private Key Exposure via Logs
**Description**: Private keys accidentally logged to stdout/stderr or files.

**Likelihood**: Low | **Impact**: Critical | **Risk**: High

**Attack Vector**:
1. Developer adds debug logging
2. Private key accidentally logged
3. Logs accessible to attackers (log aggregation, file access)

**Mitigation**:
- ✅ **Implemented**: Private keys never exposed outside TEE
- ✅ **Implemented**: API never has access to raw private keys
- ✅ **Implemented**: viem account only logs addresses, not keys
- ✅ **Implemented**: Code review process
- ⚠️ **Recommended**: Log scrubbing for sensitive patterns
- ⚠️ **Recommended**: Static analysis for secret detection

**Status**: Mostly Mitigated

---

#### T-I-02: User Enumeration
**Description**: Attacker discovers list of registered users.

**Likelihood**: Medium | **Impact**: Low | **Risk**: Low

**Attack Vector**:
1. Attacker calls `/api/signup` with common emails
2. 409 Conflict = user exists
3. 201 Created = user doesn't exist
4. Attacker builds list of registered users

**Mitigation**:
- ⚠️ **Recommended**: Rate limiting on signup endpoint
- ⚠️ **Recommended**: CAPTCHA for signup
- ⚠️ **Recommended**: Same response time for exists/not exists
- ⚠️ **Implemented**: No user list endpoint (admin only with auth)

**Status**: Partially Mitigated

---

#### T-I-03: Report Data Leakage via Attestation
**Description**: Sensitive data included in attestation report exposed publicly.

**Likelihood**: Low | **Impact**: Medium | **Risk**: Low

**Attack Vector**:
1. Developer includes sensitive data in report data
2. Report data embedded in attestation quote
3. Attestation uploaded to public t16z blockchain
4. Sensitive data now publicly visible

**Mitigation**:
- ✅ **Implemented**: Report data hashed before embedding in quote
- ✅ **Implemented**: Messages truncated to 100 characters in report
- ✅ **Implemented**: Signatures truncated to 66 characters
- ✅ **Implemented**: Documentation warns about public attestations
- ⚠️ **Recommended**: Input validation to reject PII in messages

**Status**: Mostly Mitigated

---

### Denial of Service

#### T-D-01: API Rate Limiting Bypass
**Description**: Attacker floods API with requests, causing service degradation.

**Likelihood**: High | **Impact**: Medium | **Risk**: High

**Attack Vector**:
1. Attacker sends thousands of signup/sign requests
2. Server resources exhausted
3. Legitimate users unable to access service

**Mitigation**:
- ⚠️ **Recommended**: Rate limiting per IP address
- ⚠️ **Recommended**: Rate limiting per userId
- ⚠️ **Recommended**: CAPTCHA for public endpoints
- ⚠️ **Recommended**: Connection pooling and queueing
- ⚠️ **Recommended**: Auto-scaling based on load

**Status**: Not Mitigated

---

#### T-D-02: Database Exhaustion
**Description**: Attacker fills database with junk data.

**Likelihood**: Medium | **Impact**: High | **Risk**: High

**Attack Vector**:
1. Attacker creates thousands of user accounts
2. Attacker triggers signing operations to fill audit logs
3. Database runs out of space
4. Service degrades or fails

**Mitigation**:
- ⚠️ **Recommended**: Audit log retention policy (auto-delete old logs)
- ⚠️ **Recommended**: Database size monitoring and alerts
- ⚠️ **Recommended**: Rate limiting on signup
- ⚠️ **Recommended**: User quotas (max operations per day)

**Status**: Not Mitigated

---

#### T-D-03: TEE Socket Exhaustion
**Description**: Attacker floods TEE with key derivation requests.

**Likelihood**: Medium | **Impact**: High | **Risk**: High

**Attack Vector**:
1. Attacker sends many concurrent key derivation requests
2. TEE socket connection pool exhausted
3. Legitimate requests timeout

**Mitigation**:
- ✅ **Implemented**: Singleton dstack client (single socket connection)
- ⚠️ **Recommended**: Request queueing for TEE operations
- ⚠️ **Recommended**: Timeout on TEE operations (currently no timeout)
- ⚠️ **Recommended**: Rate limiting on key derivation

**Status**: Partially Mitigated

---

### Elevation of Privilege

#### T-E-01: SQL Injection via API
**Description**: Attacker injects SQL to gain database access or escalate privileges.

**Likelihood**: Very Low | **Impact**: Critical | **Risk**: Medium

**Attack Vector**:
1. Attacker sends malicious input via API
2. SQL injection bypasses Prisma ORM
3. Attacker executes arbitrary SQL queries
4. Attacker gains access to all user data

**Mitigation**:
- ✅ **Implemented**: Prisma ORM with parameterized queries
- ✅ **Implemented**: Input validation and sanitization
- ✅ **Implemented**: Database user has minimal privileges
- ⚠️ **Recommended**: WAF (Web Application Firewall)
- ⚠️ **Recommended**: Regular security scanning

**Status**: Mostly Mitigated

---

#### T-E-02: Container Escape
**Description**: Attacker escapes Docker container to access host system or TEE socket.

**Likelihood**: Very Low | **Impact**: Critical | **Risk**: Medium

**Attack Vector**:
1. Attacker exploits vulnerability in application
2. Attacker gains container shell access
3. Attacker exploits container escape vulnerability
4. Attacker accesses host TEE socket directly

**Mitigation**:
- ✅ **Implemented**: Non-root container user
- ✅ **Implemented**: Dropped Linux capabilities
- ✅ **Implemented**: Read-only filesystem where possible
- ✅ **Implemented**: Security options (no-new-privileges)
- ⚠️ **Recommended**: Seccomp profile
- ⚠️ **Recommended**: AppArmor/SELinux profile

**Status**: Mostly Mitigated

---

#### T-E-03: Admin API Abuse
**Description**: Attacker gains access to admin endpoints without authentication.

**Likelihood**: Medium (if no auth) | **Impact**: High | **Risk**: High

**Attack Vector**:
1. Attacker discovers admin endpoints (/api/admin/users)
2. No authentication required
3. Attacker lists all users, accesses audit logs

**Mitigation**:
- ⚠️ **CRITICAL**: Implement authentication for admin endpoints
- ⚠️ **Recommended**: Role-based access control (RBAC)
- ⚠️ **Recommended**: API key or JWT authentication
- ⚠️ **Recommended**: Audit logging of admin actions

**Status**: **NOT MITIGATED** - This is a critical security gap!

---

## Risk Summary

### Critical Risks (Immediate Action Required)

1. **[T-E-03] Admin API No Authentication** - HIGH RISK
   - Admin endpoints accessible without authentication
   - Immediate remediation: Add authentication middleware

### High Risks (Short-term Priority)

2. **[T-S-01] User Identity Spoofing** - HIGH RISK
   - Mitigation: Add email verification and 2FA

3. **[T-D-01] API Rate Limiting** - HIGH RISK
   - Mitigation: Implement rate limiting per IP and userId

4. **[T-D-02] Database Exhaustion** - HIGH RISK
   - Mitigation: Audit log retention and monitoring

### Medium Risks (Medium-term Priority)

5. **[T-T-02] Database Tampering** - MEDIUM RISK
6. **[T-R-01] User Denies Signing** - MEDIUM RISK
7. **[T-R-02] Admin Denies Config Change** - MEDIUM RISK

### Low Risks (Monitor)

8. **[T-I-02] User Enumeration** - LOW RISK
9. **[T-I-03] Report Data Leakage** - LOW RISK

## Mitigation Roadmap

### Phase 1: Critical (Immediate)
- [ ] Implement authentication for admin endpoints
- [ ] Add rate limiting middleware
- [ ] Deploy database monitoring

### Phase 2: High Priority (1-2 months)
- [ ] Email verification for signup
- [ ] Two-factor authentication
- [ ] Audit log retention policy
- [ ] Database integrity monitoring

### Phase 3: Medium Priority (3-6 months)
- [ ] Immutable audit logs
- [ ] Configuration change tracking
- [ ] Enhanced session management
- [ ] IP-based anomaly detection

### Phase 4: Low Priority (6-12 months)
- [ ] User enumeration protection
- [ ] Advanced input validation
- [ ] Threat intelligence integration

## Security Testing Recommendations

### Penetration Testing
- [ ] External pen test by third-party firm
- [ ] Focus on API security and authentication
- [ ] Test TEE boundary isolation

### Automated Security Scanning
- [ ] SAST (Static Application Security Testing)
- [ ] DAST (Dynamic Application Security Testing)
- [ ] Dependency vulnerability scanning

### Red Team Exercises
- [ ] Simulated attacks on production-like environment
- [ ] Test incident response procedures
- [ ] Validate monitoring and alerting

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [STRIDE Threat Modeling](https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats)
- [CWE Top 25](https://cwe.mitre.org/top25/)
- [Intel TDX Security](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-trust-domain-extensions.html)

---

*Last Updated: 2024-10-12*
*Next Review: 2025-01-12*
