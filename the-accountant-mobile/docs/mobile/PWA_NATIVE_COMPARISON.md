# PWA vs Native App: UX Comparison

## Overview

The Accountant Mobile offers two installation options:
1. **Progressive Web App (PWA)** - Install directly from browser
2. **Native App (Expo)** - Install from App Store/Play Store

Both provide similar functionality with platform-appropriate optimizations.

## Feature Parity

### ✅ Identical Features

Both versions support:

- **Authentication**
  - Password-based signup/login
  - Passkey/WebAuthn authentication
  - Secure session management (JWT)

- **Wallet Operations**
  - TEE-backed key generation
  - Deterministic wallet creation
  - Ethereum address derivation
  - Message signing
  - Signature verification

- **PC Controller**
  - AI chat with terminal integration
  - WebSocket terminal connection
  - Settings management (PC URL, credentials)
  - Command execution
  - Session persistence

- **Network Support**
  - Multiple EVM networks
  - Network switching
  - Custom RPC endpoints

- **Audit Logging**
  - Operation history
  - Attestation verification
  - Export functionality

### Platform-Specific Features

#### PWA Only

- **Browser Integration**
  - No app store required
  - Instant updates (no approval)
  - Deep linking via URLs
  - SEO-friendly
  - Desktop install option

- **Web APIs**
  - WebAuthn (platform authenticator)
  - Web Crypto API
  - Service Worker caching
  - Web Share API (future)

#### Native App Only

- **Mobile APIs**
  - Haptic feedback (expo-haptics)
  - Biometric auth (fingerprint/face ID)
  - Secure hardware storage (Keychain/Keystore)
  - Push notifications (native)
  - App icon badging

- **Performance**
  - Native navigation (Expo Router)
  - Native gestures
  - Smoother animations
  - Better memory management

## User Experience Comparison

### Installation

| Aspect | PWA | Native App |
|--------|-----|------------|
| **Install Source** | Browser (any website) | App Store / Play Store |
| **Download Size** | ~500KB | ~10-20MB |
| **Install Time** | 5 seconds | 30-60 seconds |
| **Permissions** | On-demand | Upfront |
| **Trust** | Domain-based | Store verification |
| **Updates** | Automatic, instant | Manual store approval (1-7 days) |

### Launch Experience

| Aspect | PWA | Native App |
|--------|-----|------------|
| **Splash Screen** | Custom (manifest) | Custom (Expo) |
| **Launch Speed** | ~1s | ~0.5s |
| **Full Screen** | Yes (standalone mode) | Yes (native) |
| **Status Bar** | Theme color | Custom style |
| **Icon** | Maskable (adaptive) | Platform-specific |

### UI/UX Patterns

#### PWA (Web Package)

**Styling:** TailwindCSS + shadcn/ui
- Material Design-inspired
- Dark theme with stone/green accent
- Card-based layouts
- Smooth CSS transitions

**Navigation:**
- Button-based view switching
- Back buttons for sub-views
- Persistent header/footer

**Mobile Optimizations:**
- Responsive breakpoints (768px)
- Touch-friendly targets (min 44px)
- Viewport-aware layouts
- CSS media queries

**PC Controller:**
- Desktop: Traditional layout with back button
- Mobile: Full-screen with conditional rendering
- Settings: Collapsible panels
- Terminal: xterm.js in WebView concept

#### Native App (Expo Package)

**Styling:** React Native Paper (Material Design 3)
- Native Material Design components
- Dark theme with matching colors
- Native shadow/elevation
- Native animations (Animated API)

**Navigation:**
- Expo Router (file-based)
- Native gestures (swipe back)
- Tab navigation
- Modal screens

**Mobile Optimizations:**
- Native touch handling
- Haptic feedback on interactions
- Safe area insets (notches)
- Native keyboard avoidance

**PC Controller:**
- Bottom sheet for settings (@gorhom/bottom-sheet)
- Tab navigation (Chat/Terminal)
- WebView for terminal (xterm.js)
- Quick commands toolbar
- Pull-to-refresh

### Performance

| Metric | PWA | Native App |
|--------|-----|------------|
| **Initial Load** | 1-2s | 0.5-1s |
| **Navigation** | 100-200ms | 50-100ms |
| **Animation FPS** | 30-60 | 60 |
| **Memory Usage** | 50-100MB | 80-150MB |
| **Battery Impact** | Medium | Low-Medium |

### Offline Capabilities

#### PWA

**Service Worker Caching:**
- Static assets cached on install
- Dynamic caching for routes
- Network-first strategy
- API calls require network

**Storage:**
- localStorage (10MB)
- IndexedDB (50MB+)
- Cache API (50MB+)

**Limitations:**
- Cannot execute backend operations offline
- Terminal requires network
- AI chat requires network

#### Native App

**React Query Caching:**
- Query result caching
- Optimistic updates
- Retry logic
- Stale-while-revalidate

**Storage:**
- Expo SecureStore (encrypted)
- AsyncStorage (key-value)
- SQLite (structured data)

**Limitations:**
- Same as PWA (backend-dependent)
- Better storage options available

### Authentication

#### PWA (Passkey/WebAuthn)

**Advantages:**
- Platform authenticator support
- No additional libraries in app
- Synced across devices (iCloud/Google)
- FIDO2 compliant

**Flow:**
1. User clicks "Login with Passkey"
2. Browser prompts for platform auth (Face ID/Touch ID)
3. Browser handles credential exchange
4. App receives signed response
5. Backend validates and issues JWT

**Browser Support:**
- Chrome/Edge: Full support
- Safari: iOS 16+, macOS Ventura+
- Firefox: Desktop only (limited mobile)

#### Native App (Expo Passkey/Biometric)

**Advantages:**
- Native biometric UI
- Faster authentication
- Better UX on mobile
- Offline biometric (fallback PIN)

**Flow:**
1. User clicks "Login with Passkey"
2. Native biometric prompt
3. Native credential manager
4. Signed response to backend
5. Backend validates and issues JWT

**Platform Support:**
- iOS: Face ID, Touch ID
- Android: Fingerprint, Face Unlock

### Developer Experience

#### PWA

**Setup:**
```bash
cd packages/web
npm install
npm run dev  # http://localhost:8000
```

**Build:**
```bash
npm run build  # Static files → dist/
```

**Deployment:**
- Vercel, Netlify, or any static host
- Automatic HTTPS
- Custom domain
- Instant updates

**Testing:**
- Chrome DevTools
- Lighthouse PWA audit
- BrowserStack for mobile browsers
- ngrok for mobile device testing

#### Native App

**Setup:**
```bash
cd packages/app
npm install
npm run ios     # iOS simulator
npm run android # Android emulator
```

**Build:**
```bash
eas build --platform all
```

**Deployment:**
- EAS Build (Expo Application Services)
- App Store Connect (iOS)
- Google Play Console (Android)
- 1-7 day review process

**Testing:**
- Expo Go for development
- TestFlight (iOS beta)
- Internal testing track (Android)
- Physical devices

## When to Recommend Which?

### Recommend PWA When:

✅ User wants to try without committing to install
✅ App store download is too much friction
✅ Need instant access (QR code, link share)
✅ Desktop usage is expected
✅ Cross-platform with single URL
✅ Testing new features before native release
✅ SEO and discoverability matter

**Example:** User scans QR code at conference → Opens PWA → Tries features → Installs if they like it

### Recommend Native App When:

✅ User is committed to long-term use
✅ App store presence builds trust
✅ Need full biometric integration
✅ Performance is critical
✅ Push notifications required
✅ Offline-heavy workflows
✅ Platform-specific features needed

**Example:** User searches "wallet app" in App Store → Finds native app → Installs → Uses daily with biometric auth

## Migration Path

### PWA → Native App

**User Flow:**
1. User installs PWA and likes it
2. Banner suggests "Get full experience with native app"
3. Deep link to App Store/Play Store
4. User installs native app
5. Native app detects existing PWA session
6. Auto-imports session token (if possible)
7. User continues seamlessly

**Technical:**
- Share session via deep link parameter
- Detect PWA install via localStorage
- Show migration banner in PWA
- Use Universal Links (iOS) / App Links (Android)

### Native App → PWA

**User Flow:**
1. User shares link from native app
2. Recipient without app opens in browser
3. PWA provides full functionality
4. Banner suggests "Install for better experience"
5. User can install PWA or native app

**Technical:**
- Deep links resolve to PWA URLs
- PWA handles all native app routes
- Share API exports PWA links
- QR codes point to PWA URL

## Best Practices

### For Both Versions

1. **Consistent Branding**
   - Same color scheme (stone + green)
   - Same logo/icons
   - Same terminology
   - Same feature names

2. **Feature Parity**
   - Keep core features identical
   - Document platform-specific features
   - Sync release schedules
   - Share API endpoints

3. **Session Management**
   - Compatible JWT tokens
   - Shared backend
   - Cross-device sync possible
   - Consistent expiration (15 min)

4. **Error Handling**
   - Same error messages
   - Same retry logic
   - Same network failure UX
   - Consistent timeouts

### For PWA

1. **Progressive Enhancement**
   - Work on all browsers
   - Graceful degradation
   - Feature detection (WebAuthn, Service Worker)
   - Polyfills where needed

2. **Performance**
   - Lazy load routes
   - Code splitting
   - Image optimization
   - CDN for static assets

3. **Accessibility**
   - Semantic HTML
   - ARIA labels
   - Keyboard navigation
   - Screen reader support

### For Native App

1. **Platform Guidelines**
   - Follow iOS Human Interface Guidelines
   - Follow Material Design (Android)
   - Native gestures
   - Platform conventions

2. **Performance**
   - Optimize bundle size
   - Use native lists (FlatList)
   - Minimize re-renders
   - Profile with Flipper

3. **Updates**
   - Over-the-air updates (EAS Update)
   - Gradual rollouts
   - Rollback capability
   - Version compatibility

## Metrics to Track

### PWA Analytics

- Install rate (beforeinstallprompt → appinstalled)
- Bounce rate on first visit
- Return visit rate
- Service worker cache hit rate
- Time to interactive (TTI)
- Lighthouse scores

### Native App Analytics

- Download → install conversion
- First session duration
- Retention (Day 1, Day 7, Day 30)
- Crash rate
- Rating/reviews
- Uninstall rate

### Shared Metrics

- Active users (DAU/MAU)
- Feature usage (sign, verify, PC controller)
- Session duration
- Transaction success rate
- API error rate
- Passkey adoption rate

## Support Matrix

### PWA Browser Support

| Browser | Install | Service Worker | WebAuthn | Rating |
|---------|---------|----------------|----------|--------|
| Chrome (Desktop) | ✅ | ✅ | ✅ | Perfect |
| Chrome (Android) | ✅ | ✅ | ✅ | Perfect |
| Edge (Desktop) | ✅ | ✅ | ✅ | Perfect |
| Safari (iOS 16+) | ✅ | ✅ | ✅ | Excellent |
| Safari (macOS) | ✅ | ✅ | ✅ | Excellent |
| Firefox (Desktop) | ⚠️ | ✅ | ✅ | Good |
| Firefox (Android) | ⚠️ | ✅ | ⚠️ | Fair |
| Samsung Internet | ✅ | ✅ | ✅ | Good |

### Native App Platform Support

| Platform | Version | Features | Rating |
|----------|---------|----------|--------|
| iOS | 14+ | Full | Perfect |
| Android | 8+ | Full | Perfect |
| Tablet (iPad) | 14+ | Full | Perfect |
| Tablet (Android) | 8+ | Full | Perfect |

## Conclusion

Both PWA and native app provide excellent user experiences with The Accountant Mobile. The choice depends on:

- **User context** (discovery, commitment level)
- **Distribution strategy** (web-first vs app-store)
- **Feature requirements** (web APIs vs native APIs)
- **Update frequency** (instant vs store approval)
- **Development resources** (single codebase vs platform-specific)

**Recommendation:** Offer both and let users choose. PWA for discovery and quick access, native app for committed users who want the best mobile experience.

**Marketing Strategy:**
1. Default to PWA link sharing (lower friction)
2. Show native app install banner after positive PWA experience
3. Highlight native app features (biometric, performance) in banner
4. Track conversion rate PWA → Native
5. Optimize each funnel independently
