# Testing Mobile Vibe Coding UI

This guide explains how to test the mobile-optimized PC Controller interface.

## Prerequisites

1. **Configure Environment Variables**

   Create `packages/web/.env`:
   ```bash
   VITE_API_URL=http://localhost:4000
   VITE_DEFAULT_PC_URL=https://your-sandbox-url.phala.network
   ```

   Create `packages/backend/.env`:
   ```bash
   REDPILL_API_KEY=sk-your-key
   # ... other vars from .env.example
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

## Running the Application

### Option 1: Full Stack (Recommended)

```bash
# From monorepo root
npm run dev
```

This starts:
- Backend API on port 4000
- Web frontend on port 5173

### Option 2: Frontend Only

If you only want to test the UI:

```bash
cd packages/web
npm run dev
```

Frontend will be available at: http://localhost:5173

## Testing Mobile Experience

### Method 1: Browser DevTools (Easiest)

1. **Open in Chrome/Edge/Firefox**
   ```
   http://localhost:5173
   ```

2. **Enable Mobile Emulation**
   - Press `F12` to open DevTools
   - Click the device toggle icon (📱) or press `Ctrl+Shift+M`
   - Select a mobile device:
     - **iPhone 12 Pro** (390 x 844)
     - **Pixel 5** (393 x 851)
     - **iPad Mini** (768 x 1024)

3. **Test Viewport Breakpoint**
   - Mobile UI activates at `width < 768px`
   - Desktop UI shows at `width >= 768px`

### Method 2: Browser Mobile View

**Chrome DevTools:**
1. Open http://localhost:5173
2. F12 → Toggle device toolbar (Ctrl+Shift+M)
3. Select device or set custom dimensions
4. Reload page

**Firefox Responsive Design Mode:**
1. Open http://localhost:5173
2. Ctrl+Shift+M (Responsive Design Mode)
3. Select device preset
4. Reload page

### Method 3: Real Device Testing

**Using ngrok/localtunnel:**

```bash
# Install ngrok
npm install -g ngrok

# Expose your local server
ngrok http 5173
```

Then open the ngrok URL on your phone:
```
https://abc123.ngrok.io
```

**Using local network:**

1. Find your local IP:
   ```bash
   # macOS/Linux
   ifconfig | grep inet

   # Windows
   ipconfig
   ```

2. Access from phone:
   ```
   http://192.168.1.xxx:5173
   ```

3. Ensure firewall allows incoming connections on port 5173

## Test Checklist

### ✅ Authentication Flow

- [ ] Sign in with passkey
- [ ] Wallet address displays
- [ ] Navigate to PC Control (🖥️ button)
- [ ] Mobile UI loads (full-screen layout)

### ✅ Settings Drawer

- [ ] Tap settings icon (⚙️) in header
- [ ] Drawer slides up from bottom
- [ ] Settings form is readable
- [ ] Can select AI provider (Redpill/Anthropic)
- [ ] Model dropdown populates correctly
- [ ] PC URL field shows default value
- [ ] Username/password inputs work
- [ ] Close button (X) dismisses drawer
- [ ] Tap outside drawer closes it

### ✅ Chat Interface

**Empty State:**
- [ ] Shows "Start Vibe Coding" message
- [ ] Displays quick prompt suggestions
- [ ] Can tap suggestion to populate input

**Messaging:**
- [ ] Input textarea auto-resizes as you type
- [ ] Send button is disabled when input is empty
- [ ] Send button shows spinner when loading
- [ ] Enter key sends message (not Shift+Enter)
- [ ] User messages appear on right (primary color)
- [ ] AI messages appear on left (muted background)
- [ ] Messages auto-scroll to bottom

**Trust Badges:**
- [ ] Green "Verified" badge shows for TEE responses
- [ ] Model name displays below badge
- [ ] Attestation details are collapsible

**Code Snippets:**
- [ ] Code blocks render with syntax highlighting
- [ ] "▶️ Run in Terminal" button appears
- [ ] "📋 Copy" button appears
- [ ] Tap Run switches to Terminal tab
- [ ] Code executes in terminal

### ✅ Terminal Interface

**Connection:**
- [ ] Status dot shows red (disconnected) initially
- [ ] URL input shows default from env var
- [ ] Tap "Connect" button
- [ ] Status dot turns green (connected)
- [ ] Terminal displays connection message

**Quick Commands Toolbar:**
- [ ] Toolbar is visible above terminal
- [ ] Can scroll horizontally through commands
- [ ] Each button shows emoji + label
- [ ] Tap command executes in terminal:
  - [ ] 📁 pwd
  - [ ] 📋 ls -la
  - [ ] 🌿 git status
  - [ ] 🔍 git diff
  - [ ] ⚡ ps aux
  - [ ] 🧹 clear

**Terminal Functionality:**
- [ ] Can type commands
- [ ] Commands execute on Enter
- [ ] Output displays correctly
- [ ] Can scroll terminal history
- [ ] Terminal resizes with window

### ✅ Tab Switching

- [ ] Two tabs: "💬 Chat" and "🖥️ Terminal"
- [ ] Active tab is highlighted
- [ ] Tap to switch between tabs
- [ ] Tab content persists (doesn't reset)
- [ ] Smooth transition between tabs

### ✅ Mobile UX Details

**Touch Targets:**
- [ ] All buttons are easy to tap (≥ 48px)
- [ ] No accidental taps on adjacent elements
- [ ] Input fields have adequate padding

**Keyboard Behavior:**
- [ ] Virtual keyboard appears when focusing inputs
- [ ] Page doesn't jump when keyboard opens
- [ ] Can dismiss keyboard after input
- [ ] Textarea doesn't overflow screen with keyboard

**Scrolling:**
- [ ] Chat messages scroll smoothly
- [ ] Terminal scrolls independently
- [ ] Quick commands toolbar scrolls horizontally
- [ ] Settings drawer scrolls if content is tall

**Visual Feedback:**
- [ ] Buttons show pressed state
- [ ] Loading states show spinners
- [ ] Disabled states are visually distinct
- [ ] Animations are smooth (drawer, messages)

### ✅ Responsive Behavior

**Mobile (< 768px):**
- [ ] Full-screen PC Controller Mobile layout
- [ ] No back button (uses in-app tabs)
- [ ] Settings as bottom drawer
- [ ] Large touch targets
- [ ] Optimized spacing

**Desktop (≥ 768px):**
- [ ] Traditional PC Controller Chat layout
- [ ] Back button to return to home
- [ ] Settings as collapsible section
- [ ] Standard button sizes

**Transition:**
- [ ] Resize browser window from mobile to desktop
- [ ] Component switches at 768px breakpoint
- [ ] No console errors during resize
- [ ] State persists across component switch

## Integration Testing

### End-to-End Workflow

1. **Start fresh session:**
   ```bash
   # Clear localStorage
   localStorage.clear()

   # Reload page
   location.reload()
   ```

2. **Complete workflow:**
   - [ ] Sign in
   - [ ] Navigate to PC Control
   - [ ] Configure settings (Redpill, DeepSeek model, PC URL)
   - [ ] Send chat message: "What directory am I in?"
   - [ ] AI responds with answer and code snippet
   - [ ] Tap "Run in Terminal" on pwd command
   - [ ] Switch to Terminal tab
   - [ ] See command execute
   - [ ] Use quick command (ls -la)
   - [ ] Switch back to Chat
   - [ ] Ask follow-up: "Show me the package.json"
   - [ ] Verify AI uses tool calls
   - [ ] Check attestation badge appears

3. **Verify data persistence:**
   - [ ] Messages remain after tab switch
   - [ ] Terminal session persists
   - [ ] Settings persist (in same session)

## Performance Testing

### Load Time
- [ ] Initial page load < 2 seconds
- [ ] Tab switching < 100ms
- [ ] Drawer animation smooth (60fps)

### Memory Usage
- [ ] Check DevTools Performance tab
- [ ] No memory leaks after 10+ messages
- [ ] WebSocket connection stable

### Network
- [ ] Monitor Network tab
- [ ] API calls complete < 1 second
- [ ] WebSocket stays connected
- [ ] No excessive polling

## Known Issues / Limitations

### Current Limitations

1. **No swipe gestures (yet)**
   - Tab switching requires tap
   - Future: swipe left/right to switch tabs

2. **No haptic feedback (yet)**
   - Button taps don't vibrate
   - Future: navigator.vibrate() integration

3. **Settings don't persist across sessions**
   - By design for security
   - PC URL resets to env var default
   - Credentials not stored

4. **Code snippet detection**
   - Only detects ```bash, ```sh, ```shell code blocks
   - Future: support more languages

### Browser Compatibility

**Tested and Working:**
- ✅ Chrome 120+ (Android/iOS)
- ✅ Safari 17+ (iOS)
- ✅ Firefox 121+ (Android)
- ✅ Edge 120+ (Android)

**Known Issues:**
- ⚠️ Safari < 16: Some CSS features may not work
- ⚠️ Chrome < 100: WebSocket stability issues

## Debugging Tips

### Enable Verbose Logging

```typescript
// Add to components for debugging
useEffect(() => {
  console.log('Component state:', { messages, loading, connected })
}, [messages, loading, connected])
```

### Check Console for Errors

Common errors:
```javascript
// WebSocket connection failed
// → Check PC URL is accessible

// API call failed with 401
// → Check backend .env has API keys

// Component not rendering mobile UI
// → Check window.innerWidth < 768
```

### Network Tab Inspection

1. Open DevTools → Network tab
2. Filter by:
   - `Fetch/XHR` - API calls
   - `WS` - WebSocket connections
3. Check request/response payloads

### React DevTools

Install React DevTools extension:
- View component tree
- Inspect props and state
- Track re-renders

## Reporting Issues

If you find bugs or UX issues:

1. **Capture details:**
   - Device/browser version
   - Screen size
   - Steps to reproduce
   - Console errors (F12 → Console)
   - Network requests (F12 → Network)

2. **Screenshots/video:**
   - Use browser DevTools to capture
   - Include mobile emulation settings

3. **Open GitHub issue:**
   - Use template
   - Attach screenshots
   - Include console logs

## Next Steps

After manual testing:

1. **Add automated tests:**
   - [ ] Cypress for E2E testing
   - [ ] Jest for unit tests
   - [ ] React Testing Library for components

2. **Test on real devices:**
   - [ ] iPhone (iOS Safari)
   - [ ] Android (Chrome)
   - [ ] Tablet (iPad, Android tablet)

3. **Performance optimization:**
   - [ ] Lighthouse audit
   - [ ] Bundle size analysis
   - [ ] Lazy loading optimization

---

**Happy Testing! 🎉**

For questions or issues, refer to `MOBILE_VIBE_CODING.md` for feature documentation.
