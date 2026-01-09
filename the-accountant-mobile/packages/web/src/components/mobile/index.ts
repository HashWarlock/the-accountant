/**
 * Mobile-optimized UI components for The Accountant
 *
 * These components provide a mobile-first experience for:
 * - Real-time chat with Redpill AI models
 * - Tool execution visualization
 * - TEE attestation verification
 * - Session management and sharing
 */

// Main view orchestrator
export { SessionView, SessionViewCompact } from './SessionView'

// Header components
export { ChatHeader, ChatHeaderCompact } from './ChatHeader'

// Model selection
export { ModelSelector, ModelBadge } from './ModelSelector'

// Message display
export { MessageView } from './MessageView'

// Input components
export { AgentInput, AgentInputCompact, StopButton } from './AgentInput'

// Settings and configuration
export { SettingsSheet } from './SettingsSheet'

// Session sharing
export { SessionShareSheet } from './SessionShareSheet'

// URL-based session connection
export { ConnectHandler, isConnectUrl, getConnectParams } from './ConnectHandler'
