# The Accountant Mobile - Documentation

Complete documentation for The Accountant Mobile, a cross-platform mobile application with TEE-backed deterministic wallet management.

## 📚 Documentation Structure

### Setup & Configuration

- **[Configuration Guide](setup/CONFIGURATION.md)** - Environment variables, API keys, security setup
- **[Migration Guide](setup/MIGRATION.md)** - Migrating from previous versions

### Testing

- **[Mobile UI Testing](testing/TESTING_MOBILE_UI.md)** - Comprehensive testing checklist and procedures
- **[Test Results](testing/TEST_RESULTS.md)** - Latest test results and findings

### Architecture

- **[Project Structure](architecture/PROJECT_STRUCTURE.md)** - Monorepo structure and organization

### Web (PWA)

- **[PWA Setup](web/PWA_SETUP.md)** - Progressive Web App configuration and deployment
- **[PWA Implementation Summary](web/PWA_IMPLEMENTATION_SUMMARY.md)** - Implementation details and status

### Mobile (Native App)

- **[PC Controller Mobile](mobile/PC_CONTROLLER_MOBILE.md)** - Mobile PC controller feature documentation
- **[PWA vs Native Comparison](mobile/PWA_NATIVE_COMPARISON.md)** - Detailed comparison of web and native experiences

## 🚀 Quick Start

### Web (PWA)

```bash
cd packages/web
npm install
npm run dev  # http://localhost:8000
```

See [PWA Setup Guide](web/PWA_SETUP.md) for detailed instructions.

### Mobile (Native)

```bash
cd packages/app
npm install
npm run ios      # iOS simulator
npm run android  # Android emulator
```

See [Mobile Documentation](mobile/) for detailed instructions.

### Backend

```bash
cd packages/backend
npm install
npm run dev  # http://localhost:4000
```

See [Configuration Guide](setup/CONFIGURATION.md) for environment setup.

## 📖 Documentation Overview

### For Users

- **Installation**: See [PWA Setup](web/PWA_SETUP.md) for web installation or app stores for native
- **Features**: Both PWA and native app support:
  - Password and passkey authentication
  - TEE-backed wallet creation
  - Message signing and verification
  - PC Controller with AI chat and terminal
  - Multiple EVM network support
  - Audit logging with attestation verification

### For Developers

- **Architecture**: See [Project Structure](architecture/PROJECT_STRUCTURE.md)
- **Setup**: See [Configuration Guide](setup/CONFIGURATION.md)
- **Testing**: See [Mobile UI Testing](testing/TESTING_MOBILE_UI.md)
- **Web Development**: See [PWA Setup](web/PWA_SETUP.md)
- **Mobile Development**: See [Mobile Documentation](mobile/)

### For DevOps

- **Environment**: See [Configuration Guide](setup/CONFIGURATION.md)
- **Deployment**: See [PWA Setup](web/PWA_SETUP.md#deployment)
- **Security**: See [Configuration Guide](setup/CONFIGURATION.md#security)
- **Testing**: See [Test Results](testing/TEST_RESULTS.md)

## 🔑 Key Concepts

### TEE (Trusted Execution Environment)

The Accountant uses Phala Cloud's dstack TEE for secure key generation:
- Keys derived deterministically from user ID
- Keys never leave the TEE
- Intel TDX attestation for all operations
- Unique namespace per environment

### Passkey/WebAuthn

Both PWA and native app support passkey authentication:
- FIDO2 compliant
- Platform authenticator (Face ID, Touch ID)
- No passwords to manage
- Synced across devices

### PC Controller

Remote PC control with AI assistance:
- AI chat for natural language commands
- WebSocket-based terminal
- Secure credential management
- TEE-protected AI API keys

## 📊 Project Status

- ✅ **Backend**: Complete with TEE integration
- ✅ **Web PWA**: Complete with offline support
- ✅ **Native App**: Complete with mobile optimizations
- ✅ **Passkey Auth**: Complete for both platforms
- ✅ **PC Controller**: Complete for both platforms
- ⏳ **Testing**: Pending mobile device testing

## 🔗 Related Documentation

- **Root**: [CLAUDE.md](../CLAUDE.md) - Claude Code development guide
- **Root**: [README.md](../README.md) - Project README
- **Root**: [SUMMARY.md](../SUMMARY.md) - Project summary

## 🆘 Support

For issues or questions:

1. Check relevant documentation section above
2. Review [Configuration Guide](setup/CONFIGURATION.md) for setup issues
3. See [Test Results](testing/TEST_RESULTS.md) for known issues
4. Check browser/app console for errors

## 📝 Contributing

When adding new documentation:

1. Place in appropriate directory:
   - `setup/` - Configuration and installation
   - `testing/` - Testing procedures and results
   - `architecture/` - System design and structure
   - `web/` - PWA-specific documentation
   - `mobile/` - Native app-specific documentation

2. Update this README.md with link

3. Use clear, descriptive filenames

4. Include code examples where applicable

5. Keep documentation up to date with code changes

## 📅 Last Updated

- **Date**: 2025-10-12
- **Version**: v2.0.0
- **Status**: Production Ready (pending mobile testing)
