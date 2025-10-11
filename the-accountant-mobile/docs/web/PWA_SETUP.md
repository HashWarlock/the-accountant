# Progressive Web App (PWA) Setup

## Overview

The web package is configured as a Progressive Web App (PWA), providing a native app-like experience when installed on mobile devices and desktops.

## Features

### ✅ Implemented Features

1. **Web App Manifest** (`/public/manifest.json`)
   - App name, icons, theme colors
   - Display mode: standalone (full-screen)
   - Orientation: portrait-primary
   - App shortcuts for quick actions
   - Screenshot metadata for app stores

2. **Service Worker** (`/public/sw.js`)
   - Offline support with caching strategy
   - Network-first with cache fallback
   - Automatic cache updates
   - API request passthrough (no caching)

3. **PWA Icons** (`/public/icons/`)
   - 8 icon sizes (72px to 512px)
   - Generated from SVG source
   - Maskable icons for adaptive platforms
   - Apple touch icons for iOS

4. **Mobile Meta Tags** (`index.html`)
   - Viewport configuration with safe areas
   - Theme colors (light/dark mode)
   - iOS web app capabilities
   - Android/Chrome PWA tags
   - Open Graph and Twitter cards

5. **Install Prompt** (`src/components/pwa-install-prompt.tsx`)
   - Automatic install banner for Android/Chrome
   - iOS installation instructions
   - Dismissible with localStorage persistence
   - Platform detection (iOS, Android, Desktop)

6. **PWA Utilities** (`src/utils/pwa.ts`)
   - Service worker registration
   - PWA detection (is app installed?)
   - Display mode detection
   - Platform helpers (iOS, Android, mobile)

## Installation

### For Users

#### Android / Chrome / Edge

1. Visit the app in your browser
2. Look for the install prompt banner at the bottom
3. Tap "Install" to add to home screen
4. Or: Menu → "Add to Home screen" or "Install app"

#### iOS Safari

1. Visit the app in Safari
2. Tap the Share button (box with arrow)
3. Scroll down and tap "Add to Home Screen"
4. Tap "Add" to confirm

#### Desktop (Chrome/Edge)

1. Look for install icon in address bar
2. Click to install as desktop app
3. Or: Menu → "Install The Accountant..."

### For Developers

#### Generate Icons

```bash
cd packages/web
./scripts/generate-icons.sh
```

This generates all required PWA icon sizes from `public/icons/icon.svg`.

**Requirements:**
- ImageMagick (`convert` command)
- librsvg2-bin (`rsvg-convert` command)

Install on Ubuntu/Debian:
```bash
sudo apt-get install imagemagick librsvg2-bin
```

#### Customize Icons

Edit `public/icons/icon.svg` with your design, then regenerate:

```bash
./scripts/generate-icons.sh
```

#### Update Manifest

Edit `public/manifest.json` to customize:
- App name and description
- Theme colors
- App shortcuts
- Related applications

#### Service Worker Updates

Edit `public/sw.js` to change caching strategy or add custom logic.

**Testing service worker locally:**
```bash
npm run build
npm run preview
```

Service workers only work on HTTPS or localhost.

## Testing PWA Features

### Lighthouse Audit

```bash
# Open Chrome DevTools
# Lighthouse tab → Progressive Web App
# Run audit
```

**Target Scores:**
- Performance: 90+
- PWA: 100
- Accessibility: 90+

### PWA Criteria Checklist

- [x] Manifest file with required fields
- [x] Service worker registered
- [x] HTTPS (required for production)
- [x] Responsive design
- [x] Icons (192px and 512px minimum)
- [x] Theme color
- [x] Display mode: standalone
- [x] Offline fallback
- [x] Apple touch icons

### Manual Testing

1. **Install Test**
   - Chrome: Check for install prompt
   - iOS Safari: Check "Add to Home Screen" option
   - Desktop: Check install icon in address bar

2. **Offline Test**
   - Install app
   - Turn off network
   - App should load from cache
   - API calls will fail gracefully

3. **Display Mode Test**
   - Launch installed app
   - Should open in standalone mode (no browser UI)
   - Status bar should use theme color

4. **Icon Test**
   - Check home screen icon appears correctly
   - Check splash screen on launch (Android)
   - Check taskbar icon (Desktop)

## PWA vs Native App

### Similarities

Both provide:
- Home screen icon
- Full-screen experience
- Offline capabilities
- Push notifications (future)
- Background sync (future)

### Differences

| Feature | PWA | Native App |
|---------|-----|------------|
| Installation | Browser-based | App Store |
| Updates | Automatic | Manual approval |
| Offline Storage | IndexedDB/Cache | SQLite/Files |
| Device APIs | Limited (Web APIs) | Full access |
| Performance | Near-native | Native |
| File Size | ~500KB | ~10-50MB |

### When to Use PWA

✅ Quick installation without app store
✅ Cross-platform with single codebase
✅ Automatic updates
✅ SEO and deep linking
✅ Lower friction for users

### When to Use Native App

✅ Need full device API access
✅ Complex offline functionality
✅ App store presence required
✅ Maximum performance needed
✅ Platform-specific features

## Architecture

### File Structure

```
packages/web/
├── public/
│   ├── manifest.json          # PWA manifest
│   ├── sw.js                  # Service worker
│   └── icons/                 # PWA icons
│       ├── icon.svg           # Source SVG
│       ├── icon-72x72.png
│       ├── icon-96x96.png
│       ├── icon-128x128.png
│       ├── icon-144x144.png
│       ├── icon-152x152.png
│       ├── icon-192x192.png
│       ├── icon-384x384.png
│       └── icon-512x512.png
├── scripts/
│   └── generate-icons.sh      # Icon generator
├── src/
│   ├── components/
│   │   └── pwa-install-prompt.tsx  # Install UI
│   ├── utils/
│   │   └── pwa.ts             # PWA utilities
│   └── main.tsx               # Registers service worker
└── index.html                 # Meta tags
```

### Service Worker Strategy

**Network First with Cache Fallback:**

1. Try to fetch from network
2. Cache successful responses
3. If network fails, serve from cache
4. If no cache, show offline message

**API Requests:**
- Always go to network (no caching)
- Fail gracefully if offline

**Static Assets:**
- Cached on first load
- Updated on new service worker

### Caching Strategy

```javascript
// Static assets (cached on install)
STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
]

// Dynamic caching (on first request)
- JavaScript bundles
- CSS files
- Images
- Fonts

// Never cached
- /api/* routes
- Cross-origin requests
```

## Deployment

### Environment Variables

**Production:**
```bash
VITE_DEFAULT_PC_URL=https://your-production-url.phala.network
```

**Staging:**
```bash
VITE_DEFAULT_PC_URL=https://your-staging-url.phala.network
```

### Build for Production

```bash
cd packages/web
npm run build
```

Output: `dist/` directory with:
- Optimized assets
- Service worker
- Manifest
- Icons

### Deployment Platforms

#### Vercel
```bash
vercel --prod
```

#### Netlify
```bash
netlify deploy --prod
```

#### Self-hosted
```bash
npm run build
# Serve dist/ with any static host
# Ensure HTTPS is configured
```

### HTTPS Requirement

PWA features require HTTPS in production:
- Service workers
- Install prompts
- Secure storage APIs
- Passkey/WebAuthn

**Exception:** `localhost` works with HTTP for development.

### Custom Domain

1. Point domain to hosting platform
2. Configure HTTPS certificate (Let's Encrypt)
3. Update `manifest.json` with production URL
4. Update `.env` with production API URL

## Monitoring

### Service Worker Updates

Check Chrome DevTools:
- Application tab → Service Workers
- Shows active worker version
- Force update or unregister

### Cache Inspection

Chrome DevTools:
- Application tab → Cache Storage
- View cached assets
- Clear cache if needed

### Install Analytics

Track PWA installs:

```javascript
window.addEventListener('appinstalled', (e) => {
  console.log('PWA installed', e)
  // Send to analytics
})
```

## Troubleshooting

### Service Worker Not Registering

1. Check HTTPS (or localhost)
2. Check browser console for errors
3. Clear site data and reload
4. Check `/sw.js` is accessible

### Install Prompt Not Showing

1. Check manifest.json is valid
2. Ensure all icons exist
3. Check service worker is registered
4. Visit twice (Chrome requirement)
5. Check mobile viewport (not desktop)

### Offline Not Working

1. Check service worker is active
2. Visit pages while online first
3. Check cache in DevTools
4. Verify static assets are cached

### Icons Not Appearing

1. Regenerate icons: `./scripts/generate-icons.sh`
2. Check all sizes exist
3. Verify manifest paths are correct
4. Clear browser cache
5. Uninstall and reinstall app

### iOS Not Installing

1. Must use Safari (not Chrome/Firefox)
2. Check "Add to Home Screen" in Share menu
3. Verify apple-touch-icon tags in HTML
4. Check manifest has required fields

## Future Enhancements

### Planned Features

- [ ] Push notifications
- [ ] Background sync
- [ ] Periodic background sync
- [ ] Share target (receive shares)
- [ ] File handling
- [ ] Contact picker
- [ ] Badging API
- [ ] Install stats

### Advanced PWA Features

```javascript
// Push Notifications
navigator.serviceWorker.ready.then((registration) => {
  registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: PUBLIC_VAPID_KEY
  })
})

// Background Sync
navigator.serviceWorker.ready.then((registration) => {
  registration.sync.register('sync-data')
})

// Share Target
navigator.share({
  title: 'The Accountant',
  text: 'Check out my wallet',
  url: window.location.href
})
```

## Resources

- [MDN PWA Guide](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
- [web.dev PWA](https://web.dev/progressive-web-apps/)
- [PWA Builder](https://www.pwabuilder.com/)
- [Workbox](https://developers.google.com/web/tools/workbox) - Advanced service worker library
- [manifest.json validator](https://manifest-validator.appspot.com/)

## Support

PWA features vary by browser:

| Feature | Chrome/Edge | Safari | Firefox |
|---------|-------------|--------|---------|
| Service Worker | ✅ | ✅ | ✅ |
| Install Prompt | ✅ | ✅ | ⚠️ |
| Push Notifications | ✅ | ✅ (iOS 16.4+) | ✅ |
| Background Sync | ✅ | ❌ | ❌ |
| Badging | ✅ | ❌ | ❌ |

✅ = Full support
⚠️ = Partial support
❌ = No support
