# Architecture Decision Records (ADRs)

This directory contains Architecture Decision Records for The Accountant project.

## What are ADRs?

Architecture Decision Records document important architectural decisions made during the project lifecycle. Each ADR:
- Captures the context and forces that led to a decision
- Documents alternatives considered
- Explains the rationale for the chosen approach
- Describes consequences (both positive and negative)
- Provides a historical record for future reference

## ADR Format

We use the following template:
- **Title**: Short noun phrase describing the decision
- **Status**: Proposed, Accepted, Deprecated, Superseded
- **Context**: Problem statement and constraints
- **Decision**: What was decided
- **Rationale**: Why this decision was made
- **Consequences**: Implications of the decision
- **Alternatives**: Other options considered

## Current ADRs

### ADR-0001: Use Intel TDX TEE for Key Management
**Status**: Accepted | **Date**: 2024-09-09

Decided to use Intel TDX Trusted Execution Environment via the dstack SDK for all cryptographic key operations.

**Key Points**:
- Hardware-backed key protection
- Remote attestation support
- Deterministic key derivation
- Better than Cloud KMS, HSM, or software-based solutions

**Trade-offs**: Requires TDX-capable hardware but provides superior security and auditability.

[Read full ADR →](./0001-use-intel-tdx-tee-for-key-management.md)

---

### ADR-0002: Use Deterministic Key Derivation with Namespace Isolation
**Status**: Accepted | **Date**: 2024-09-09 | **Supersedes**: Previous non-namespace approach

Implemented namespace-based key derivation to prevent key collisions across environments and support multi-tenancy.

**Key Points**:
- Path structure: `wallet/{APP_NAMESPACE}/eth/{SHA256(userId)}`
- Environment isolation (prod/staging/dev)
- Multi-tenant support
- Key rotation via namespace change

**Trade-offs**: Changing namespace invalidates all keys but provides strong security boundaries.

[Read full ADR →](./0002-use-deterministic-key-derivation-with-namespace.md)

---

### ADR-0003: Use Phala Cloud for Attestation Verification
**Status**: Accepted | **Date**: 2024-10-01

Chose Phala Cloud public API for TEE attestation verification and t16z blockchain for public audit trail.

**Key Points**:
- No API key required (public API)
- Automatic t16z integration
- Public verification for compliance
- Best-effort upload with retry logic

**Trade-offs**: External dependency but avoids complex self-hosted verification infrastructure.

[Read full ADR →](./0003-use-phala-cloud-for-attestation-verification.md)

---

## ADR Lifecycle

### Statuses

- **Proposed**: Under discussion, not yet decided
- **Accepted**: Decision made and implemented
- **Deprecated**: No longer recommended, but still in use
- **Superseded**: Replaced by a newer ADR (specify which one)
- **Rejected**: Considered but explicitly not chosen

### When to Create an ADR

Create an ADR for decisions that are:
- **Significant**: Affects multiple components or future flexibility
- **Irreversible**: Expensive or difficult to change later
- **Controversial**: Multiple valid options with trade-offs
- **Precedent-setting**: Will influence future decisions

### When NOT to Create an ADR

Don't create ADRs for:
- Implementation details that don't affect architecture
- Temporary workarounds or experiments
- Decisions easily reversed without cost
- Standard practices with obvious choices

## Creating a New ADR

### 1. Use the Next Number
```bash
# Find the last ADR number
ls docs/architecture/adr/*.md | tail -1

# Create new ADR with next number
touch docs/architecture/adr/000X-descriptive-title.md
```

### 2. Use the Template

```markdown
# ADR-000X: Decision Title

**Status**: Proposed
**Date**: YYYY-MM-DD
**Decision Makers**: Team members involved
**Consulted**: Stakeholders consulted
**Informed**: Who needs to know
**Supersedes**: ADR-000Y (if applicable)

## Context
Describe the problem, constraints, and forces at play.

## Decision
State the decision clearly and concisely.

## Rationale
Explain WHY this decision was made.

## Consequences

### Positive
- Good outcome 1
- Good outcome 2

### Negative
- Downside 1
- Mitigation strategy for downside 1

## Alternatives Considered
List other options and why they weren't chosen.

## Verification
How will we know this decision was correct?

## References
Links to relevant documentation, discussions, or research.

## Revision History
| Date | Version | Author | Changes |
|------|---------|--------|---------|
| YYYY-MM-DD | 1.0 | Team | Initial version |
```

### 3. Get Review
- Share with architecture team
- Discuss in team meeting or async
- Iterate based on feedback
- Mark as "Accepted" when consensus reached

### 4. Update This Index
Add the new ADR to the "Current ADRs" section above.

## Reviewing and Updating ADRs

### When to Update
- New information makes the rationale obsolete
- Consequences change significantly
- Alternative approaches emerge

### How to Update
1. Don't modify historical ADRs heavily
2. Add a "Revision History" entry
3. If major change, consider creating a new ADR that supersedes the old one

### Superseding an ADR
When a new ADR replaces an old one:
1. Create the new ADR
2. Update old ADR status to "Superseded by ADR-000X"
3. Reference the old ADR in new ADR's "Supersedes" field

## Best Practices

### Writing Style
- **Be concise**: Aim for 1-2 pages, rarely more than 4
- **Be specific**: Include concrete examples and code snippets
- **Be honest**: Document downsides, not just benefits
- **Be clear**: Write for future readers who lack context

### Context Section
- What problem are we solving?
- What constraints do we have?
- What forces are at play?
- What is the business/technical context?

### Decision Section
- State the decision clearly
- One decision per ADR (split if necessary)
- Focus on WHAT was decided, not HOW to implement

### Rationale Section
- Explain WHY this is the best choice
- Compare with alternatives explicitly
- Reference data, research, or expert opinion
- Address counterarguments

### Consequences Section
- Be honest about trade-offs
- Include both positive and negative outcomes
- Describe mitigation strategies for downsides
- Consider long-term implications

## Common ADR Topics

### Technology Choices
- Programming languages
- Frameworks and libraries
- Databases and storage
- External services and APIs

### Architecture Patterns
- Monolith vs. microservices
- Synchronous vs. asynchronous communication
- Event-driven vs. request-response
- Layered vs. hexagonal architecture

### Security Decisions
- Authentication and authorization approaches
- Encryption and key management
- Audit logging strategies
- Compliance requirements

### Operational Decisions
- Deployment strategies
- Monitoring and observability
- Disaster recovery plans
- Scaling approaches

## Tools

### ADR Tools
- [adr-tools](https://github.com/npryce/adr-tools): CLI for managing ADRs
- [log4brains](https://github.com/thomvaill/log4brains): ADR documentation tool
- [adr-viewer](https://github.com/mrwilson/adr-viewer): Web UI for ADRs

### Viewing ADRs
ADRs are markdown files, readable in:
- GitHub/GitLab web interface
- VS Code with Markdown Preview
- Any markdown viewer or editor

## Further Reading

- [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) - Michael Nygard (original ADR concept)
- [ADR GitHub Organization](https://adr.github.io/) - Tools and resources
- [Architectural Decision Records](https://18f.gsa.gov/2021/07/06/architecture_decision_records_helpful_now_invaluable_later/) - 18F Guide
- [When to Write an ADR](https://engineering.atspotify.com/2020/04/when-should-i-write-an-architecture-decision-record/) - Spotify Engineering

## Contributing

To propose a new ADR:
1. Create a draft ADR with status "Proposed"
2. Open a pull request
3. Discuss in PR comments or team meeting
4. Update status to "Accepted" after consensus
5. Merge to main branch

---

*Last updated: 2024-10-12*
