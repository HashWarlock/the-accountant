# C4 Model Architecture Documentation

This directory contains C4 model diagrams for The Accountant system, following the [C4 Model](https://c4model.com/) methodology for visualizing software architecture.

## Diagram Overview

### Level 1: System Context Diagram
**File**: `01-system-context.puml`

Shows The Accountant system in context with its users and external systems:
- **Users**: End users, developers, and security auditors
- **External Systems**: Intel TDX TEE, Phala Cloud API, t16z Explorer, PostgreSQL
- **Key Relationships**: API interactions, attestation flows, audit log access

### Level 2: Container Diagram
**File**: `02-container-diagram.puml`

Shows the high-level technology choices and containers within The Accountant:
- **Web Application**: Next.js 15 frontend
- **API Server**: Next.js App Router REST API
- **dstack Client**: TEE socket connection manager
- **Wallet Library**: viem-based wallet operations
- **Audit Library**: Non-blocking audit logging
- **Phala Cloud Integration**: Attestation upload and verification

### Level 3: Component Diagram
**File**: `03-component-diagram.puml`

Zooms into the API Server container showing internal components:
- **API Routes**: Signup, Sign, Verify, Keys, Audit, Attestation, Admin
- **Core Components**: dstack Client, Wallet Factory, Audit Logger, Phala Uploader
- **Database Client**: Prisma ORM singleton

### Level 4: Code Level Diagram
**File**: `04-code-level.puml`

Shows the class/module structure of key subsystems:
- **lib/dstack.ts**: DstackClient, KeyDerivation
- **lib/wallet.ts**: DstackWallet interface, WalletFactory
- **lib/audit.ts**: AuditLogger
- **lib/phala-cloud.ts**: PhalaCloudClient, RetryLogic
- **lib/db.ts**: PrismaClient

## Viewing the Diagrams

### Using PlantUML

#### Online
1. Copy the contents of any `.puml` file
2. Visit [PlantUML Online Server](http://www.plantuml.com/plantuml/uml/)
3. Paste and view the diagram

#### VS Code Extension
1. Install the "PlantUML" extension
2. Open any `.puml` file
3. Press `Alt+D` to preview

#### Command Line
```bash
# Install PlantUML
brew install plantuml

# Generate PNG from a diagram
plantuml 01-system-context.puml

# Generate SVG (recommended for docs)
plantuml -tsvg 01-system-context.puml

# Generate all diagrams
plantuml *.puml
```

### Using Structurizr

These diagrams can be converted to Structurizr DSL format for interactive visualization:

```bash
# Install Structurizr CLI
npm install -g structurizr-cli

# View in Structurizr Lite
docker run -it --rm -p 8080:8080 -v $PWD:/usr/local/structurizr structurizr/lite
```

## C4 Model Principles

### Abstractions
1. **System**: Highest level of abstraction
2. **Container**: Separately deployable/executable units
3. **Component**: Groupings of related functionality
4. **Code**: Classes, interfaces, modules

### Diagram Guidelines
- **Context**: Focus on the big picture
- **Container**: Show major technology decisions
- **Component**: Show internal structure
- **Code**: Only when necessary for understanding

## Maintenance

### When to Update
- Adding new external system integrations
- Introducing new containers or services
- Major component refactoring
- Changing deployment architecture

### Update Process
1. Identify the impacted diagram level(s)
2. Update the corresponding `.puml` file(s)
3. Regenerate diagrams: `plantuml *.puml`
4. Commit both source and generated images
5. Update this README if new diagrams are added

## Related Documentation

- **Arc42 Documentation**: `../arc42/` - Comprehensive architecture documentation
- **ADRs**: `../adr/` - Architecture decision records
- **Data Flow Diagrams**: `../diagrams/` - Mermaid data flow diagrams
- **Security Architecture**: `../security/` - Threat models and security design

## Further Reading

- [C4 Model Official Site](https://c4model.com/)
- [PlantUML C4 Library](https://github.com/plantuml-stdlib/C4-PlantUML)
- [The Art of Visualising Software Architecture](https://leanpub.com/visualising-software-architecture)
