import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Redpill AI Models available in TEE (Nvidia GPU TEE + Intel TDX)
 */
export const REDPILL_MODELS = [
  {
    id: 'openai/gpt-oss-120b',
    name: 'GPT-OSS 120B',
    params: '120B',
    badge: 'Recommended',
    description: 'High capability for complex tasks',
    teeType: 'Nvidia GPU TEE + Intel TDX'
  },
  {
    id: 'phala/deepseek-chat-v3-0324',
    name: 'DeepSeek V3',
    params: '685B',
    badge: 'Powerful',
    description: 'Best for complex reasoning tasks',
    teeType: 'Intel TDX'
  },
  {
    id: 'phala/qwen2.5-vl-72b-instruct',
    name: 'Qwen Vision',
    params: '72B',
    badge: 'Vision',
    description: 'Supports image understanding',
    teeType: 'Intel TDX'
  },
  {
    id: 'phala/qwen-2.5-7b-instruct',
    name: 'Qwen 2.5 7B',
    params: '7B',
    badge: 'Fast',
    description: 'Lightweight, quick responses',
    teeType: 'Intel TDX'
  },
  {
    id: 'phala/gemma-3-27b-it',
    name: 'Gemma 3 27B',
    params: '27B',
    badge: 'Balanced',
    description: 'Google open model in TEE',
    teeType: 'Intel TDX'
  }
] as const

export type RedpillModelId = typeof REDPILL_MODELS[number]['id']

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error'

interface PCCredentials {
  url: string
  username?: string
  password?: string
}

interface SessionState {
  // Session identity
  sessionId: string | null
  walletAddress: string | null
  sessionPubKey: string | null

  // Connection
  connectionStatus: ConnectionStatus
  pcCredentials: PCCredentials | null
  lastError: string | null

  // Preferences
  selectedModel: RedpillModelId
  permissionMode: 'acceptEdits' | 'bypassPermissions' | 'default'

  // Actions
  setSession: (sessionId: string, walletAddress: string, sessionPubKey?: string) => void
  setPcCredentials: (credentials: PCCredentials) => void
  setConnectionStatus: (status: ConnectionStatus, error?: string) => void
  setModel: (modelId: RedpillModelId) => void
  setPermissionMode: (mode: SessionState['permissionMode']) => void
  clearSession: () => void
  clearError: () => void
}

/**
 * Session store with persistence for user preferences.
 *
 * Manages WebSocket session state and Redpill model selection.
 * Session identity (sessionId, walletAddress) is persisted to support
 * reconnection after page refresh.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      // Initial state
      sessionId: null,
      walletAddress: null,
      sessionPubKey: null,
      connectionStatus: 'disconnected',
      pcCredentials: null,
      lastError: null,
      selectedModel: 'openai/gpt-oss-120b',
      permissionMode: 'default',

      // Actions
      setSession: (sessionId, walletAddress, sessionPubKey) =>
        set({
          sessionId,
          walletAddress,
          sessionPubKey: sessionPubKey || null,
          lastError: null
        }),

      setPcCredentials: (pcCredentials) =>
        set({ pcCredentials }),

      setConnectionStatus: (connectionStatus, error) =>
        set({
          connectionStatus,
          lastError: error || null
        }),

      setModel: (selectedModel) =>
        set({ selectedModel }),

      setPermissionMode: (permissionMode) =>
        set({ permissionMode }),

      clearSession: () =>
        set({
          sessionId: null,
          walletAddress: null,
          sessionPubKey: null,
          connectionStatus: 'disconnected',
          pcCredentials: null,
          lastError: null
        }),

      clearError: () =>
        set({ lastError: null }),
    }),
    {
      name: 'accountant-session',
      // Only persist these fields
      partialize: (state) => ({
        sessionId: state.sessionId,
        walletAddress: state.walletAddress,
        selectedModel: state.selectedModel,
        permissionMode: state.permissionMode,
        pcCredentials: state.pcCredentials,
      }),
    }
  )
)

/**
 * Helper hook to get the currently selected model details
 */
export function useSelectedModel() {
  const selectedModel = useSessionStore((state) => state.selectedModel)
  return REDPILL_MODELS.find((m) => m.id === selectedModel) || REDPILL_MODELS[0]
}

/**
 * Helper to check if session is active and connected
 */
export function useIsSessionActive() {
  return useSessionStore((state) =>
    state.sessionId !== null && state.connectionStatus === 'connected'
  )
}
