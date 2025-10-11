# The Accountant - Architecture Documentation

> Comprehensive architecture documentation for The Accountant TEE-backed key management system

## Documentation Overview

This directory contains complete architecture documentation following industry-standard practices:
- **C4 Model**: Hierarchical architecture diagrams (System → Container → Component → Code)
- **Arc42**: Comprehensive architecture documentation template
- **ADRs**: Architecture Decision Records for key technical choices
- **Security**: Threat models and security architecture
- **Data Flow**: Detailed data transformation and flow diagrams
- **Deployment**: Production deployment guides

## Quick Links

### For New Team Members
1. Start with [Introduction & Goals](./arc42/01-introduction-and-goals.md)
2. Review [System Context Diagram](./c4-model/01-system-context.puml)
3. Understand [Key Architecture Decisions](./adr/README.md)

### For Developers
1. [Component Diagram](./c4-model/03-component-diagram.puml) - System structure
2. [Data Flow Diagrams](./diagrams/) - Operation flows
3. [Code Level Diagram](./c4-model/04-code-level.puml) - Class structure

### For Security Auditors
1. [Threat Model](./security/threat-model.md) - Security analysis
2. [ADR-0001: TEE Selection](./adr/0001-use-intel-tdx-tee-for-key-management.md)
3. [ADR-0002: Key Derivation](./adr/0002-use-deterministic-key-derivation-with-namespace.md)
4. [Security Documentation](../../SECURITY.md)

### For Operations
1. [Production Deployment Guide](./deployment/production-deployment.md)
2. [Container Diagram](./c4-model/02-container-diagram.puml)
3. Health monitoring and troubleshooting sections

## Documentation Structure

```
docs/architecture/
├── README.md                           # This file
├── c4-model/                           # C4 architecture diagrams
│   ├── README.md                       # C4 model guide
│   ├── 01-system-context.puml          # Level 1: System context
│   ├── 02-container-diagram.puml       # Level 2: Containers
│   ├── 03-component-diagram.puml       # Level 3: Components
│   └── 04-code-level.puml              # Level 4: Code structure
├── arc42/                              # Arc42 documentation
│   ├── 01-introduction-and-goals.md    # Requirements & stakeholders
│   ├── 02-constraints.md               # Technical & org constraints
│   ├── 03-context-and-scope.md         # System boundaries
│   ├── 04-solution-strategy.md         # High-level approach
│   ├── 05-building-blocks.md           # Component descriptions
│   ├── 06-runtime-view.md              # Sequence diagrams
│   ├── 07-deployment-view.md           # Infrastructure
│   ├── 08-crosscutting-concepts.md     # Patterns & principles
│   ├── 09-decisions.md                 # Links to ADRs
│   ├── 10-quality-requirements.md      # Non-functional requirements
│   ├── 11-risks-and-technical-debt.md  # Known issues
│   └── 12-glossary.md                  # Term definitions
├── adr/                                # Architecture Decision Records
│   ├── README.md                       # ADR index & guide
│   ├── 0001-use-intel-tdx-tee-for-key-management.md
│   ├── 0002-use-deterministic-key-derivation-with-namespace.md
│   └── 0003-use-phala-cloud-for-attestation-verification.md
├── diagrams/                           # Mermaid sequence diagrams
│   ├── 01-signup-flow.md               # User signup sequence
│   ├── 02-sign-message-flow.md         # Message signing sequence
│   ├── 03-verify-signature-flow.md     # Signature verification
│   └── 04-data-flow.md                 # Data transformation flows
├── data-flow/                          # Data architecture
│   └── (included in diagrams/)         # See diagrams/04-data-flow.md
├── security/                           # Security documentation
│   └── threat-model.md                 # STRIDE threat analysis
└── deployment/                         # Deployment guides
    ├── production-deployment.md        # Production setup
    ├── staging-deployment.md           # [TODO]
    └── local-development.md            # [TODO]
```

## Documentation Standards

### C4 Model Diagrams

The [C4 model](https://c4model.com/) provides a hierarchical view of the system:

1. **Level 1: System Context**
   - Shows The Accountant in context with users and external systems
   - Highest level of abstraction
   - Useful for: Stakeholders, management, new team members

2. **Level 2: Containers**
   - Shows major technology choices (Next.js, PostgreSQL, TEE)
   - Deployment units and their relationships
   - Useful for: Architects, operations, developers

3. **Level 3: Components**
   - Zooms into containers to show internal components
   - API routes, libraries, and their interactions
   - Useful for: Developers, tech leads

4. **Level 4: Code**
   - Shows classes, interfaces, and modules
   - Implementation-level detail
   - Useful for: Developers working on specific features

**Viewing**: See [c4-model/README.md](./c4-model/README.md) for rendering instructions.

### Arc42 Template

[Arc42](https://arc42.org/) is a comprehensive architecture documentation template with 12 sections:

| Section | Purpose | When to Read |
|---------|---------|--------------|
| 1. Introduction & Goals | System overview, requirements | Starting on project |
| 2. Constraints | Technical & organizational limits | Planning changes |
| 3. Context & Scope | System boundaries | Understanding integration points |
| 4. Solution Strategy | High-level approach | Architectural decisions |
| 5. Building Blocks | Component breakdown | Development work |
| 6. Runtime View | Dynamic behavior | Debugging, optimization |
| 7. Deployment View | Infrastructure | Operations, deployment |
| 8. Crosscutting Concepts | Patterns, principles | Consistency, best practices |
| 9. Decisions | Links to ADRs | Understanding trade-offs |
| 10. Quality Requirements | Performance, security | Testing, SLAs |
| 11. Risks & Tech Debt | Known issues | Planning improvements |
| 12. Glossary | Term definitions | Understanding terminology |

**Current Status**: Section 1 complete, others in progress.

### Architecture Decision Records (ADRs)

ADRs document important architectural decisions with:
- **Context**: Why the decision was needed
- **Decision**: What was decided
- **Rationale**: Why this option was chosen
- **Consequences**: Positive and negative outcomes
- **Alternatives**: Other options considered

**See**: [adr/README.md](./adr/README.md) for full ADR index and guidelines.

### Mermaid Diagrams

Sequence diagrams and data flows use [Mermaid](https://mermaid.js.org/) for:
- **Renderability**: GitHub, GitLab, VS Code native support
- **Version Control**: Text-based, easy to diff
- **Maintainability**: Simple syntax, quick updates

**Viewing**:
- GitHub/GitLab: Auto-rendered
- VS Code: Install "Markdown Preview Mermaid Support" extension
- Command line: `mmdc -i diagram.md -o diagram.png`

## Key Architecture Decisions

### 1. Intel TDX TEE for Key Management
**Decision**: Use Intel TDX Trusted Execution Environment for all key operations.

**Why**: Hardware-backed security, remote attestation, deterministic keys without exposing private keys to application.

**Trade-offs**: Requires TDX-capable hardware, but provides superior security guarantees.

📄 [Read full ADR →](./adr/0001-use-intel-tdx-tee-for-key-management.md)

---

### 2. Namespace-based Key Derivation
**Decision**: Use `wallet/{APP_NAMESPACE}/eth/{SHA256(userId)}` for key paths.

**Why**: Prevents key collisions across environments, supports multi-tenancy, enables key rotation.

**Trade-offs**: Changing namespace invalidates all keys, but provides strong security boundaries.

📄 [Read full ADR →](./adr/0002-use-deterministic-key-derivation-with-namespace.md)

---

### 3. Phala Cloud for Attestation
**Decision**: Use Phala Cloud public API for attestation verification.

**Why**: No API key required, automatic t16z integration, public verification for compliance.

**Trade-offs**: External dependency, but avoids complex self-hosted verification.

📄 [Read full ADR →](./adr/0003-use-phala-cloud-for-attestation-verification.md)

---

## System Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Users / Apps                         │
└─────────────────┬───────────────────────────────────────────┘
                  │ HTTPS REST API
                  ▼
┌─────────────────────────────────────────────────────────────┐
│              The Accountant (Next.js App)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │  API Routes  │  │Wallet Library│  │  Audit Logger   │  │
│  │ (signup,sign,│  │   (viem)     │  │ (non-blocking)  │  │
│  │   verify)    │  └──────────────┘  └─────────────────┘  │
│  └──────┬───────┘                                           │
│         │                                                    │
│         ▼                                                    │
│  ┌──────────────────────────────────────────────┐          │
│  │         dstack Client (Singleton)            │          │
│  │    - Key Derivation   - Attestation Quotes   │          │
│  └─────────────────────┬────────────────────────┘          │
└────────────────────────┼───────────────────────────────────┘
                         │ Unix Socket
                         ▼
              ┌─────────────────────────┐
              │   Intel TDX TEE         │
              │  - Private Keys (never  │
              │    leave TEE)           │
              │  - Hardware attestation │
              └─────────────────────────┘

        ┌────────────────────┐        ┌──────────────────┐
        │   PostgreSQL       │        │  Phala Cloud     │
        │ - User records     │        │  - Attestation   │
        │ - Audit logs       │        │    verification  │
        │ - Public keys      │        │  - t16z Explorer │
        └────────────────────┘        └──────────────────┘
```

### Core Workflows

1. **Signup**: User creates wallet → TEE derives key → Attestation uploaded → User gets address
2. **Sign**: User signs message → TEE recreates wallet → Sign with viem → Attestation logged
3. **Verify**: Signature verified cryptographically → Optional attestation verification

### Security Boundaries

- **Most Trusted**: Intel TDX TEE (private keys never leave)
- **Trusted**: Application code (Next.js, TypeScript)
- **Less Trusted**: Database (public data, encrypted at rest)
- **Untrusted**: Network, External APIs (HTTPS only, best-effort uploads)

## Getting Started

### For New Developers

1. **Understand the System**:
   ```bash
   # Read these in order:
   1. docs/architecture/arc42/01-introduction-and-goals.md
   2. docs/architecture/c4-model/README.md
   3. docs/architecture/diagrams/01-signup-flow.md
   ```

2. **Setup Local Environment**:
   ```bash
   # Follow main README
   cd /home/gem/the-accountant
   cat README.md
   ```

3. **Explore the Code**:
   ```bash
   # Key files to start with:
   lib/dstack.ts    # TEE integration
   lib/wallet.ts    # Wallet operations
   lib/audit.ts     # Audit logging
   app/api/signup/route.ts  # Example API route
   ```

### For Architects

1. **Review Architecture Decisions**:
   - [ADR Index](./adr/README.md)
   - [Threat Model](./security/threat-model.md)
   - [C4 Model Diagrams](./c4-model/)

2. **Understand Trade-offs**:
   - Each ADR documents alternatives and consequences
   - Threat model identifies risks and mitigations

3. **Plan Changes**:
   - Create new ADRs for significant decisions
   - Update C4 diagrams if containers/components change
   - Update threat model if security boundaries change

### For Security Auditors

1. **Security Analysis**:
   ```bash
   # Read in this order:
   1. SECURITY.md                               # High-level security
   2. docs/architecture/security/threat-model.md # Detailed threats
   3. docs/architecture/adr/0001-*.md           # TEE decision
   4. docs/architecture/adr/0002-*.md           # Key derivation
   ```

2. **Verify Security Claims**:
   - Private keys: Check TEE boundary in code
   - Attestation: Test quote upload to Phala Cloud
   - Audit logs: Verify completeness and immutability
   - Environment isolation: Verify APP_NAMESPACE usage

3. **Review Threat Mitigations**:
   - [T-E-03] Admin API authentication (CRITICAL - not implemented!)
   - [T-D-01] Rate limiting (HIGH - not implemented)
   - [T-S-01] User identity spoofing (MEDIUM - partial mitigation)

## Maintenance

### Updating Documentation

#### When to Update

- **C4 Diagrams**: When adding/removing containers or components
- **Arc42**: When requirements or constraints change significantly
- **ADRs**: When making new architectural decisions
- **Diagrams**: When flow or data model changes
- **Threat Model**: When adding features or changing security boundaries

#### How to Update

1. **C4 Diagrams**:
   ```bash
   # Edit .puml file
   vim docs/architecture/c4-model/02-container-diagram.puml

   # Regenerate (if using PlantUML CLI)
   plantuml docs/architecture/c4-model/*.puml
   ```

2. **ADRs**:
   ```bash
   # Create new ADR
   touch docs/architecture/adr/0004-new-decision.md

   # Follow template in adr/README.md
   # Add to adr/README.md index
   ```

3. **Mermaid Diagrams**:
   ```bash
   # Edit markdown file with Mermaid blocks
   vim docs/architecture/diagrams/01-signup-flow.md

   # No regeneration needed (renders in GitHub/VS Code)
   ```

4. **Threat Model**:
   ```bash
   # Add new threats or update mitigations
   vim docs/architecture/security/threat-model.md

   # Follow STRIDE categories
   # Update risk summary
   ```

### Documentation Review Cadence

| Document Type | Review Frequency | Owner |
|---------------|------------------|-------|
| C4 Diagrams | Quarterly or on major changes | Architecture Team |
| Arc42 | Semi-annually | Architecture Team |
| ADRs | As needed (when decisions made) | Tech Lead |
| Threat Model | Quarterly | Security Team |
| Deployment Docs | After each release | Operations Team |

### Documentation Quality Checklist

- [ ] Diagrams are up-to-date with code
- [ ] ADRs reference each other correctly
- [ ] No broken links between documents
- [ ] All technical terms defined in glossary
- [ ] Examples are tested and working
- [ ] Version/date stamps updated

## Tools and Resources

### Diagram Rendering

- **PlantUML**: [Official site](https://plantuml.com/), [VS Code Extension](https://marketplace.visualstudio.com/items?itemName=jebbs.plantuml)
- **Mermaid**: [Official site](https://mermaid.js.org/), [Live Editor](https://mermaid.live/)
- **C4-PlantUML**: [GitHub](https://github.com/plantuml-stdlib/C4-PlantUML)

### Architecture Frameworks

- **C4 Model**: [c4model.com](https://c4model.com/)
- **Arc42**: [arc42.org](https://arc42.org/)
- **ADR**: [adr.github.io](https://adr.github.io/)

### Security

- **STRIDE**: [Microsoft Guide](https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats)
- **OWASP**: [Top 10](https://owasp.org/www-project-top-ten/)

## Contributing

### Adding New Documentation

1. Create the document in the appropriate subdirectory
2. Follow existing naming conventions
3. Update relevant README indexes
4. Add links from related documents
5. Submit PR with documentation changes

### Documentation Standards

- **Markdown**: Use GitHub-flavored Markdown
- **Diagrams**: PlantUML for C4, Mermaid for sequences
- **Code Examples**: Include language hints for syntax highlighting
- **Links**: Use relative paths for internal docs
- **Dates**: Use ISO 8601 format (YYYY-MM-DD)
- **Tables**: Use for structured information

## Questions?

- **Architecture**: Open an issue with `architecture` label
- **Security**: See [SECURITY.md](../../SECURITY.md) for reporting
- **General**: Check main [README.md](../../README.md) first

---

**Document Version**: 1.0
**Last Updated**: 2024-10-12
**Maintained by**: Architecture Team
**Next Review**: 2025-01-12
