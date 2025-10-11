# Mobile Platform Guide

Complete guide for The Accountant Mobile native app (iOS & Android) using Expo React Native.

## Table of Contents

- [Overview](#overview)
- [Getting Started](#getting-started)
- [Features](#features)
- [Architecture](#architecture)
- [Development](#development)
- [Building & Deployment](#building--deployment)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## Overview

The Accountant Mobile is a cross-platform mobile application built with Expo React Native, providing TEE-backed deterministic wallet management on iOS and Android devices.

### Key Technologies

- **Expo SDK 52**: Managed workflow for rapid development
- **Expo Router**: File-based navigation
- **React Native Paper**: Material Design 3 UI components
- **React Query**: Server state management
- **Expo SecureStore**: Encrypted local storage
- **WebAuthn/Passkeys**: Biometric authentication

### Platform Support

- **iOS**: 14.0+ (iPhone, iPad)
- **Android**: 8.0+ (API 26+)
- **Web**: PWA fallback (see [PWA Guide](../web/PWA_SETUP.md))

## Getting Started

### Prerequisites

```bash
# Install Node.js 20+
node --version  # v20.x.x

# Install EAS CLI (for builds)
npm install -g eas-cli

# Login to Expo account
eas login
```

### Installation

```bash
cd packages/app
npm install
```

### Environment Configuration

Create `.env` file:

```bash
# Backend API endpoint
EXPO_PUBLIC_API_ENDPOINT=http://localhost:4000

# Optional: Default PC URL
EXPO_PUBLIC_PC_URL=http://localhost:8000
```

### Running Development Server

```bash
# Interactive menu
npm run dev

# iOS Simulator (macOS only)
npm run ios

# Android Emulator
npm run android

# Web browser (limited functionality)
npm run web
```

## Features

### Authentication

#### Password Authentication
- Traditional email/userId/password signup and login
- JWT session management (15-minute expiration)
- Secure token storage in Expo SecureStore

#### Passkey/WebAuthn Authentication
- Platform authenticator support (Face ID, Touch ID)
- FIDO2 compliant
- No passwords to remember
- Synced across devices (iCloud, Google)

**Implementation:**
- Uses `@simplewebauthn/browser` for WebAuthn
- Native biometric prompts via platform APIs
- Fallback to password authentication

### Wallet Operations

#### TEE-Backed Key Management
- Deterministic key derivation from user ID
- Keys generated in Phala Cloud TEE
- Intel TDX attestation for all operations
- Keys never leave TEE environment

#### Supported Operations
- **Sign Message**: Sign arbitrary text with wallet key
- **Verify Signature**: Verify signed messages
- **Multiple Networks**: Ethereum, Sepolia, Base, Base Sepolia
- **Contract Interaction**: Read/write smart contracts
- **Token Operations**: Deploy, transfer ERC20 tokens

### PC Controller

Full-featured remote PC control with AI assistance.

#### Chat Interface
- Natural language queries to AI
- Interprets commands and calls PC tools
- TEE-protected AI API keys (Redpill provider)
- Attestation badges for verified responses
- Code snippet extraction and execution

#### Terminal
- WebView-embedded xterm.js terminal
- WebSocket connection to PC
- Full VT100 emulation
- Quick command toolbar
- Real-time command execution

See [PC Controller Mobile Guide](PC_CONTROLLER_MOBILE.md) for details.

### Network Support

Supported EVM networks:
- Ethereum Mainnet (ChainID 1)
- Sepolia Testnet (ChainID 11155111)
- Base Mainnet (ChainID 8453)
- Base Sepolia (ChainID 84532)

Custom RPC endpoints supported.

### Audit Logging

- Complete operation history
- Attestation data and verification links
- Export functionality
- Searchable and filterable

## Architecture

### Project Structure

```
packages/app/
├── app/                      # Expo Router screens
│   ├── _layout.tsx          # Root layout with providers
│   ├── index.tsx            # Home screen
│   ├── signup.tsx           # Registration
│   ├── sign.tsx             # Message signing
│   ├── verify.tsx           # Signature verification
│   ├── audit.tsx            # Audit log
│   └── pc-controller.tsx    # PC controller screen
├── components/              # Reusable components
│   └── MobileTerminal.tsx   # WebView terminal
├── hooks/                   # Custom React hooks (future)
├── utils/                   # Utilities (future)
├── app.json                 # Expo configuration
├── babel.config.js          # Babel config
├── metro.config.js          # Metro bundler config
├── eas.json                 # EAS Build config
└── package.json             # Dependencies
```

### State Management

#### Server State (React Query)
- API responses cached with TTL
- Automatic refetching on focus
- Optimistic updates
- Retry logic

#### Local State (React Context + SecureStore)
- JWT tokens encrypted in SecureStore
- User info cached locally
- Settings persisted

#### Navigation State (Expo Router)
- File-based routing
- Deep linking support
- Type-safe navigation

### SDK Integration

Uses `@dstack/react-native` SDK for wallet operations:

```typescript
import { DstackProvider, useDstackWallet, useDstackSign } from '@dstack/react-native'

// Provider in _layout.tsx
<DstackProvider
  apiEndpoint={process.env.EXPO_PUBLIC_API_ENDPOINT}
>
  {children}
</DstackProvider>

// Hooks in components
const { signup, connect, disconnect } = useDstackWallet()
const { signMessage, verifySignature } = useDstackSign()
```

### UI Framework

**React Native Paper (Material Design 3)**

Components used:
- Button, TextInput, Card, Chip
- ActivityIndicator, Snackbar, Portal
- Surface, Appbar, FAB

Theme configuration:
```typescript
const theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#cdfa50',
    background: '#0c0a09',
    surface: '#1c1917',
    error: '#ef4444',
  }
}
```

## Development

### Adding a New Screen

1. **Create file** in `app/` directory:
```typescript
// app/my-screen.tsx
import { View, Text } from 'react-native'
import { Button } from 'react-native-paper'
import { router } from 'expo-router'

export default function MyScreen() {
  return (
    <View>
      <Text>My Screen</Text>
      <Button onPress={() => router.back()}>Back</Button>
    </View>
  )
}
```

2. **Navigate** from other screens:
```typescript
import { router } from 'expo-router'

<Button onPress={() => router.push('/my-screen')}>
  Go to My Screen
</Button>
```

3. **Add to navigation** (if needed in bottom tabs):
Edit `app/_layout.tsx` to add tab configuration.

### Adding SDK Hooks

Use hooks from `@dstack/react-native`:

```typescript
import { useDstackWallet, useDstackSign } from '@dstack/react-native'

// Wallet operations
const { signup, connect, disconnect, wallet, isLoading } = useDstackWallet()

await signup({ userId, email, password })

// Signing operations
const { signMessage, verifySignature } = useDstackSign()

const result = await signMessage({ message: 'Hello' })
```

### Platform-Specific Code

Use `Platform.OS` for conditional rendering:

```typescript
import { Platform } from 'react-native'

const keyboardBehavior = Platform.OS === 'ios' ? 'padding' : undefined

<KeyboardAvoidingView behavior={keyboardBehavior}>
  {content}
</KeyboardAvoidingView>
```

### Haptic Feedback

```typescript
import * as Haptics from 'expo-haptics'

// Light impact
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)

// Medium impact
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)

// Success notification
Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)

// Error notification
Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
```

### Secure Storage

```typescript
import * as SecureStore from 'expo-secure-store'

// Save
await SecureStore.setItemAsync('session_token', token)

// Load
const token = await SecureStore.getItemAsync('session_token')

// Delete
await SecureStore.deleteItemAsync('session_token')
```

## Building & Deployment

### Development Builds

```bash
# iOS (requires macOS)
eas build --profile development --platform ios

# Android
eas build --profile development --platform android

# Install on device
eas build:run --profile development --platform ios
```

### Production Builds

```bash
# iOS (App Store)
eas build --profile production --platform ios

# Android (Play Store)
eas build --profile production --platform android

# Both platforms
eas build --profile production --platform all
```

### EAS Configuration

**eas.json:**
```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "ios": {
        "submitProfile": "production"
      },
      "android": {
        "buildType": "apk"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

### Over-the-Air Updates

```bash
# Publish update
eas update --branch production --message "Fix critical bug"

# Rollback
eas update:rollback --branch production
```

### App Store Submission

#### iOS (App Store Connect)

1. Build with `eas build --profile production --platform ios`
2. Download IPA from EAS dashboard
3. Upload to App Store Connect via Transporter
4. Fill out app metadata and screenshots
5. Submit for review

#### Android (Google Play Console)

1. Build with `eas build --profile production --platform android`
2. Download AAB from EAS dashboard
3. Upload to Google Play Console
4. Fill out store listing and screenshots
5. Submit for review

### Environment Variables for Production

```bash
# .env.production
EXPO_PUBLIC_API_ENDPOINT=https://api.theaccountant.app
EXPO_PUBLIC_PC_URL=https://sandbox.theaccountant.app
```

## Testing

### Manual Testing

#### iOS Simulator (macOS)

```bash
npm run ios

# Specific simulator
npm run ios -- --simulator="iPhone 15 Pro"
```

Test checklist:
- [ ] Sign up with password
- [ ] Sign up with passkey (Face ID)
- [ ] Log in with password
- [ ] Log in with passkey
- [ ] Sign message
- [ ] Verify signature
- [ ] PC Controller chat
- [ ] PC Controller terminal
- [ ] Network switching
- [ ] Audit log viewing
- [ ] Keyboard handling (Safe Area)
- [ ] Orientation changes

#### Android Emulator

```bash
npm run android

# Specific emulator
npm run android -- --device="Pixel_7_API_34"
```

Test checklist:
- [ ] Sign up with password
- [ ] Sign up with passkey (Fingerprint)
- [ ] Log in with password
- [ ] Log in with passkey
- [ ] Sign message
- [ ] Verify signature
- [ ] PC Controller chat
- [ ] PC Controller terminal
- [ ] Network switching
- [ ] Audit log viewing
- [ ] Keyboard handling
- [ ] Back button navigation

#### Physical Devices

**iOS (TestFlight)**:
```bash
# Build and submit to TestFlight
eas build --profile preview --platform ios
eas submit -p ios --latest
```

**Android (Internal Testing)**:
```bash
# Build and upload to Play Console
eas build --profile preview --platform android
# Manual upload to Play Console Internal Testing
```

### Automated Testing

#### Unit Tests (Jest)

```bash
npm run test
npm run test:coverage
```

Example test:
```typescript
import { render, fireEvent } from '@testing-library/react-native'
import SignScreen from '../app/sign'

describe('Sign Screen', () => {
  it('should render input field', () => {
    const { getByPlaceholderText } = render(<SignScreen />)
    expect(getByPlaceholderText('Enter message')).toBeTruthy()
  })
})
```

#### E2E Tests (Detox - Future)

```bash
# Setup
npm install --save-dev detox

# Run E2E tests
npm run test:e2e
```

### Performance Testing

#### Flipper Debugging

1. Install Flipper: https://fbflipper.com/
2. Run app in development mode
3. Open Flipper and connect to device
4. Monitor:
   - Network requests
   - Layout inspector
   - React DevTools
   - Hermes debugger

#### React Native Performance Monitor

```bash
# Enable in-app performance monitor
# Shake device → "Show Perf Monitor"
```

Monitor:
- JS FPS (should be 60)
- UI FPS (should be 60)
- Memory usage
- Bridge traffic

## Troubleshooting

### Common Issues

#### Metro Bundler Cache

```bash
npm start -- --clear
```

#### Build Errors

```bash
# Clear build cache
rm -rf node_modules
npm install

# iOS
cd ios && pod install && cd ..

# Android
cd android && ./gradlew clean && cd ..
```

#### Passkey Not Working

- iOS: Ensure device has Face ID/Touch ID configured
- Android: Ensure device has fingerprint configured
- Check `app.json` has correct associated domains (for production)

#### WebView Terminal Not Connecting

- Verify PC URL is accessible from mobile device
- Check CORS settings on PC API
- Ensure WebSocket protocol matches (ws:// vs wss://)
- Test with ngrok or similar tunnel for local development

#### Keyboard Covering Input

- Check `KeyboardAvoidingView` behavior prop
- Adjust `keyboardVerticalOffset` value
- Test on physical device (simulator may behave differently)

#### Bottom Sheet Not Showing

- Ensure `GestureHandlerRootView` wraps screen
- Check `babel.config.js` includes Reanimated plugin
- Clear Metro cache

### Debug Console

```bash
# iOS Simulator
cmd + D → "Debug"

# Android Emulator
cmd + M → "Debug"

# Or shake device
```

### Logs

```bash
# iOS logs
npx react-native log-ios

# Android logs
npx react-native log-android

# EAS build logs
eas build:list
eas build:view <build-id>
```

## Best Practices

### Security

1. **Never commit `.env` files** with production secrets
2. **Use SecureStore** for sensitive data (tokens, keys)
3. **Validate all user input** before sending to API
4. **Implement certificate pinning** for production API
5. **Use HTTPS** for all network requests

### Performance

1. **Optimize images** (use WebP, compress PNGs)
2. **Lazy load screens** with React.lazy()
3. **Memoize expensive computations** with useMemo
4. **Avoid inline functions** in render (use useCallback)
5. **Use FlatList** for long lists (not ScrollView)

### UX

1. **Provide immediate feedback** for all user actions
2. **Show loading states** for async operations
3. **Handle errors gracefully** with user-friendly messages
4. **Support both orientations** (portrait and landscape)
5. **Test on multiple device sizes** (iPhone SE to iPad Pro)

### Accessibility

1. **Add accessibilityLabels** to all interactive elements
2. **Support screen readers** (TalkBack, VoiceOver)
3. **Ensure minimum touch target size** (44pt)
4. **Provide sufficient color contrast** (WCAG AA)
5. **Test with accessibility features enabled**

## Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Native Documentation](https://reactnative.dev/)
- [React Native Paper](https://callstack.github.io/react-native-paper/)
- [Expo Router](https://expo.github.io/router/)
- [EAS Build](https://docs.expo.dev/build/introduction/)
- [React Query](https://tanstack.com/query/latest/docs/react/overview)

## Support

For issues or questions:

1. Check this guide and [PC Controller Mobile docs](PC_CONTROLLER_MOBILE.md)
2. Review [Configuration Guide](../setup/CONFIGURATION.md)
3. Check Expo documentation for platform-specific issues
4. Test on physical device (simulators have limitations)

## Changelog

### v2.0.0 (2025-10-12)

- ✅ Initial mobile app implementation
- ✅ Password and passkey authentication
- ✅ TEE-backed wallet operations
- ✅ PC Controller with AI chat and terminal
- ✅ Multi-network support
- ✅ Audit logging
- ✅ React Native Paper UI
- ✅ Expo Router navigation
- ✅ iOS and Android support

### Future Releases

- [ ] Push notifications
- [ ] Biometric wallet unlock
- [ ] Dark/Light theme toggle
- [ ] Multi-language support
- [ ] Widget support (iOS 14+, Android 12+)
- [ ] Apple Watch companion app
- [ ] Wear OS support
