/**
 * Zustand stores for real-time state management
 *
 * These stores handle client-side state that changes frequently:
 * - WebSocket connection status
 * - Chat messages with streaming
 * - Tool call tracking
 * - TEE attestation data
 *
 * Server state (user profile, audit logs) should continue
 * using React Query for caching and synchronization.
 */

export {
  useSessionStore,
  useSelectedModel,
  useIsSessionActive,
  REDPILL_MODELS,
  type RedpillModelId,
  type ConnectionStatus,
} from './session-store'

export {
  useChatStore,
  loadQueuedMessages,
  useLastMessage,
  usePendingToolCalls,
  type Message,
  type ToolCall,
  type AttestationData,
  type SignatureData,
} from './chat-store'

// Re-export socket connection hook for convenience
// (actual implementation in lib/socket-client.ts)
export { useSocketConnection } from '../lib/socket-client'
