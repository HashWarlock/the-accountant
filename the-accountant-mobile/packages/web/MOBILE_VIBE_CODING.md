# Mobile Vibe Coding 🎵💻

Welcome to the mobile-optimized vibe coding experience! This document explains the seamless AI + Terminal interface designed specifically for coding from your phone.

## Overview

The PC Controller Mobile interface transforms your phone into a powerful development environment by combining:
- **AI Chat**: Natural language interface to your codebase
- **Terminal**: Direct shell access to your development machine
- **Quick Actions**: One-tap common commands
- **Code Execution**: Run code snippets from chat directly in terminal

## Features

### 🎯 Mobile-First Design

- **Full-screen experience**: No distractions, just your code and AI
- **Large touch targets**: Easy to tap buttons and controls (48px minimum)
- **Optimized keyboard handling**: Smart textarea auto-resize and proper mobile keyboard support
- **Gesture-friendly**: Swipe between Chat and Terminal tabs seamlessly

### 💬 AI Chat Interface

#### Message Bubbles
- **User messages**: Right-aligned, primary color background
- **AI responses**: Left-aligned, muted background with markdown rendering
- **Trust badges**: Verified TEE attestation displayed prominently

#### Code Snippet Actions
Every code block in AI responses includes:
- **▶️ Run in Terminal** - Instantly execute code in your terminal tab
- **📋 Copy** - Copy to clipboard with one tap

#### Smart Prompts
When chat is empty, quick prompt suggestions appear:
- "What's in the current directory?"
- "Show me recent git commits"

### 🖥️ Terminal Interface

#### Connection Bar
- **Visual status indicator**: Green dot = connected, Red dot = disconnected
- **URL input**: Connect to your sandbox/dev environment
- **One-tap connect/disconnect**: Simple connection management

#### Quick Commands Toolbar
Horizontal scrolling toolbar with one-tap commands:
- 📁 `pwd` - Print working directory
- 📋 `ls -la` - List files
- 🌿 `git status` - Git status
- 🔍 `git diff` - See changes
- ⚡ `ps aux` - Process list
- 🧹 `clear` - Clear terminal

### ⚙️ Settings Drawer

Instead of collapsible sections, mobile uses a **bottom sheet drawer**:
- Swipe up from bottom or tap settings icon
- **AI Provider**: Choose between Redpill (TEE-protected) or Anthropic
- **Model Selection**: Dynamic model list based on provider
- **PC URL**: Your development environment endpoint
- **Credentials**: Username and password for secure connection

### 🎨 Visual Enhancements

- **Smooth animations**: Fade-in, slide-in effects for drawer and messages
- **Backdrop blur**: Modern glassmorphism effects
- **Dark mode optimized**: Comfortable for night coding sessions
- **Responsive spacing**: Adapts to different screen sizes

## Usage Guide

### Getting Started

1. **Authenticate**: Sign in with your wallet/passkey
2. **Navigate to PC Control**: Tap the 🖥️ PC Control button
3. **Configure Settings**:
   - Tap settings icon (⚙️) in top right
   - Enter your PC URL (e.g., `https://sandbox-url.phala.network`)
   - Set credentials if required
   - Choose AI provider and model

### Vibe Coding Workflow

#### 1. Chat-First Development
```
You: "What project are we in?"
AI: "You're in the-accountant-mobile monorepo..."
[Code snippet shown]
[Run in Terminal button]
```

#### 2. Execute from Chat
- AI suggests a command
- Tap "▶️ Run in Terminal"
- Automatically switches to Terminal tab
- Command executes immediately

#### 3. Quick Terminal Actions
- Switch to Terminal tab
- Use quick command toolbar for common tasks
- Type custom commands as needed

#### 4. Context-Aware AI
- AI sees terminal output via tool calls
- Ask follow-up questions based on results
- Iterate quickly without context switching

### Example Session

```
Chat: "Show me the package.json"
AI: [Displays file contents]
[Run: cat package.json]

Terminal: [Tap Run button → switches to terminal]
$ cat package.json
{
  "name": "@the-accountant/mobile",
  ...
}

Chat: "What scripts are available?"
AI: "Based on package.json, you have these scripts:
- npm run dev
- npm run build
..."
[Run: npm run dev]
```

## Technical Implementation

### Components

- **`pc-controller-mobile.tsx`**: Main mobile interface
- **`terminal.tsx`**: Enhanced terminal with command injection
- **`pc-controller-chat.tsx`**: Original desktop chat (fallback)

### Key Features

#### Programmatic Command Execution
```typescript
// Terminal component exposes ref methods
const terminalRef = useRef<any>(null)

// Send commands from chat
terminalRef.current?.sendCommand('ls -la')
```

#### Code Block Extraction
```typescript
const extractCodeBlocks = (content: string) => {
  const codeBlockRegex = /```(?:bash|sh|shell)?\n([\s\S]*?)```/g
  // Extract and return executable code
}
```

#### Responsive Layout
```typescript
// Detect mobile viewport
const isMobile = window.innerWidth < 768

if (isMobile) {
  return <PCControllerMobile />
} else {
  return <PCControllerChat />
}
```

### State Management

- **Local state**: React useState for UI interactions
- **Message history**: Persisted for conversation context
- **WebSocket**: Real-time terminal connection
- **Session tokens**: Secure API authentication

## Mobile Optimization Techniques

### 1. Touch Target Sizing
All interactive elements ≥48px for comfortable tapping:
```css
.h-12 .w-12 /* 48px */
.h-11 /* 44px for inputs */
```

### 2. Keyboard Handling
```typescript
// Auto-resize textarea
const handleInputChange = (e) => {
  e.target.style.height = 'auto'
  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
}

// Submit on Enter (not Shift+Enter)
const handleKeyDown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSendMessage()
  }
}
```

### 3. Scrolling Optimization
```typescript
// Auto-scroll to latest message
const messagesEndRef = useRef<HTMLDivElement>(null)

useEffect(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
}, [messages])
```

### 4. Drawer Animation
```css
/* Bottom sheet animation */
.animate-in.slide-in-from-bottom.duration-300
.fixed.inset-x-0.bottom-0
.max-h-[80vh].overflow-y-auto
```

## AI Provider Configuration

### Redpill (TEE-Protected)
- **DeepSeek Chat v3** (685B) - Most capable
- **GPT-OSS 120B** - Fast and efficient
- **Qwen2.5 VL 72B** - Vision + language

All models run in Trusted Execution Environment (TEE) with:
- ✅ Verified attestations
- 🔒 Hardware-level security
- 🛡️ Tamper-proof execution

### Anthropic (Direct)
- **Claude 3.5 Sonnet** - Balanced performance
- **Claude 3.7 Sonnet** - Latest model
- **Claude 3 Opus** - Highest capability
- **Claude 3 Haiku** - Fastest responses

## Performance Considerations

### Mobile Network
- Optimized payload sizes
- Efficient WebSocket usage
- Progressive message loading

### Battery Life
- No unnecessary polling
- WebSocket reconnection logic
- Efficient rendering with React memoization

### Storage
- Session tokens in localStorage
- Message history (limited to recent)
- No excessive caching

## Accessibility

- **Semantic HTML**: Proper heading hierarchy
- **ARIA labels**: Screen reader support
- **Keyboard navigation**: Tab through interface
- **Color contrast**: WCAG AA compliant
- **Focus indicators**: Visible focus states

## Future Enhancements

### Haptic Feedback
```typescript
// iOS/Android vibration API
navigator.vibrate(10) // Short tap
navigator.vibrate([10, 50, 10]) // Pattern
```

### Gesture Navigation
- Swipe left/right to switch tabs
- Pull-to-refresh for message history
- Pinch-to-zoom for code blocks

### Offline Mode
- Cache recent conversations
- Queue commands when offline
- Sync when reconnected

### Voice Input
- Speech-to-text for commands
- Hands-free coding
- Voice-activated quick commands

## Troubleshooting

### Terminal Not Connecting
1. Check PC URL format (http:// or https://)
2. Verify WebSocket endpoint is accessible
3. Check network connectivity
4. Try manual connection in settings

### AI Not Responding
1. Verify API keys in backend
2. Check provider status (Redpill/Anthropic)
3. Review browser console for errors
4. Try different model

### Code Snippets Not Running
1. Ensure terminal is connected
2. Check command syntax
3. Verify terminal session is active
4. Reconnect if needed

## Best Practices

### For Users
- **Keep terminal connected**: Faster command execution
- **Use quick commands**: Save typing on mobile
- **Ask specific questions**: Better AI responses
- **Review code before running**: Verify commands are safe

### For Developers
- **Mobile-first CSS**: Use responsive units (rem, %)
- **Touch event handling**: preventDefault() appropriately
- **Loading states**: Show spinners for async operations
- **Error boundaries**: Graceful failure handling

## Contributing

Found a bug or have an enhancement idea?

1. Open an issue on GitHub
2. Submit a PR with improvements
3. Join our Discord for discussions

## License

MIT License - see LICENSE file for details

---

**Built with ❤️ for mobile developers who vibe with code**

*Powered by Phala Cloud TEE Infrastructure*
