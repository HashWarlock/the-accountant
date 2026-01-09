import { create } from 'zustand'

/**
 * Tool call information from Claude Agent SDK
 */
export interface ToolCall {
  id: string
  tool: string
  input: Record<string, unknown>
  status: 'pending' | 'running' | 'completed' | 'error'
  result?: {
    content: string
    isError?: boolean
  }
  timestamp: Date
}

/**
 * Redpill TEE attestation data
 */
export interface AttestationData {
  type: string
  quote?: string
  checksum?: string
  verificationUrls?: {
    phala?: string
    t16z?: string
  }
  teeType?: string
}

/**
 * ECDSA signature proof from Redpill
 */
export interface SignatureData {
  messageHash: string
  signature: string
  signingAddress: string
  algorithm: string
}

/**
 * Chat message structure
 */
export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  status: 'sending' | 'sent' | 'streaming' | 'complete' | 'error'

  // Tool execution tracking
  toolCalls?: ToolCall[]

  // TEE verification data (assistant messages only)
  attestationData?: AttestationData
  signatureData?: SignatureData

  // Error information
  error?: string
}

/**
 * Queue entry for offline message support
 */
interface QueuedMessage {
  id: string
  content: string
  timestamp: Date
}

interface ChatState {
  // Messages
  messages: Message[]
  isStreaming: boolean

  // Offline queue
  messageQueue: QueuedMessage[]

  // Current streaming message ID
  activeStreamId: string | null

  // Actions - Message management
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => string
  updateMessage: (id: string, updates: Partial<Message>) => void
  appendToMessage: (id: string, content: string) => void
  deleteMessage: (id: string) => void
  clearMessages: () => void

  // Actions - Tool calls
  addToolCall: (messageId: string, toolCall: Omit<ToolCall, 'timestamp'>) => void
  updateToolCall: (messageId: string, toolId: string, updates: Partial<ToolCall>) => void

  // Actions - Streaming
  setStreaming: (isStreaming: boolean, streamId?: string | null) => void
  startAssistantMessage: () => string
  completeAssistantMessage: (id: string, attestation?: AttestationData, signature?: SignatureData) => void

  // Actions - Offline queue
  queueMessage: (content: string) => string
  dequeueMessage: () => QueuedMessage | undefined
  clearQueue: () => void

  // Actions - History for API
  getHistoryForApi: () => Array<{ role: string; content: string }>
}

/**
 * Chat store for real-time message management with streaming support.
 *
 * Handles:
 * - Message CRUD with optimistic updates
 * - Streaming content appending for real-time responses
 * - Tool call tracking from Claude Agent SDK
 * - Attestation and signature data from Redpill TEE
 * - Offline message queue for network resilience
 */
export const useChatStore = create<ChatState>((set, get) => ({
  // Initial state
  messages: [],
  isStreaming: false,
  messageQueue: [],
  activeStreamId: null,

  // Message management
  addMessage: (message) => {
    const id = crypto.randomUUID()
    const newMessage: Message = {
      ...message,
      id,
      timestamp: new Date(),
    }
    set((state) => ({
      messages: [...state.messages, newMessage],
    }))
    return id
  },

  updateMessage: (id, updates) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, ...updates } : m
      ),
    })),

  appendToMessage: (id, content) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, content: m.content + content } : m
      ),
    })),

  deleteMessage: (id) =>
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== id),
    })),

  clearMessages: () =>
    set({ messages: [], activeStreamId: null }),

  // Tool call management
  addToolCall: (messageId, toolCall) =>
    set((state) => ({
      messages: state.messages.map((m) => {
        if (m.id !== messageId) return m
        const newToolCall: ToolCall = {
          ...toolCall,
          timestamp: new Date(),
        }
        return {
          ...m,
          toolCalls: [...(m.toolCalls || []), newToolCall],
        }
      }),
    })),

  updateToolCall: (messageId, toolId, updates) =>
    set((state) => ({
      messages: state.messages.map((m) => {
        if (m.id !== messageId) return m
        return {
          ...m,
          toolCalls: m.toolCalls?.map((tc) =>
            tc.id === toolId ? { ...tc, ...updates } : tc
          ),
        }
      }),
    })),

  // Streaming control
  setStreaming: (isStreaming, streamId = null) =>
    set({ isStreaming, activeStreamId: streamId }),

  startAssistantMessage: () => {
    const id = crypto.randomUUID()
    const message: Message = {
      id,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      status: 'streaming',
    }
    set((state) => ({
      messages: [...state.messages, message],
      isStreaming: true,
      activeStreamId: id,
    }))
    return id
  },

  completeAssistantMessage: (id, attestation, signature) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id
          ? {
              ...m,
              status: 'complete',
              attestationData: attestation,
              signatureData: signature,
            }
          : m
      ),
      isStreaming: false,
      activeStreamId: null,
    })),

  // Offline queue management
  queueMessage: (content) => {
    const id = crypto.randomUUID()
    const queued: QueuedMessage = {
      id,
      content,
      timestamp: new Date(),
    }
    set((state) => ({
      messageQueue: [...state.messageQueue, queued],
    }))
    // Persist to localStorage for recovery
    try {
      const queue = get().messageQueue
      localStorage.setItem('accountant-message-queue', JSON.stringify(queue))
    } catch {
      // Storage full or unavailable
    }
    return id
  },

  dequeueMessage: () => {
    const state = get()
    if (state.messageQueue.length === 0) return undefined

    const [first, ...rest] = state.messageQueue
    set({ messageQueue: rest })

    // Update localStorage
    try {
      localStorage.setItem('accountant-message-queue', JSON.stringify(rest))
    } catch {
      // Storage full or unavailable
    }
    return first
  },

  clearQueue: () => {
    set({ messageQueue: [] })
    try {
      localStorage.removeItem('accountant-message-queue')
    } catch {
      // Ignore
    }
  },

  // History for API calls (Claude Agent SDK format)
  getHistoryForApi: () => {
    const { messages } = get()
    return messages
      .filter((m) => m.status === 'complete' || m.status === 'sent')
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role,
        content: m.content,
      }))
  },
}))

/**
 * Load queued messages from localStorage on init
 */
export function loadQueuedMessages(): void {
  try {
    const stored = localStorage.getItem('accountant-message-queue')
    if (stored) {
      const queue = JSON.parse(stored) as QueuedMessage[]
      // Restore timestamps as Date objects
      const restored = queue.map((q) => ({
        ...q,
        timestamp: new Date(q.timestamp),
      }))
      useChatStore.setState({ messageQueue: restored })
    }
  } catch {
    // Invalid data, ignore
  }
}

/**
 * Helper hook to get the last message
 */
export function useLastMessage() {
  return useChatStore((state) =>
    state.messages.length > 0
      ? state.messages[state.messages.length - 1]
      : null
  )
}

/**
 * Helper hook to get pending tool calls count
 */
export function usePendingToolCalls() {
  return useChatStore((state) =>
    state.messages.reduce((count, m) => {
      const pending = m.toolCalls?.filter(
        (tc) => tc.status === 'pending' || tc.status === 'running'
      ).length || 0
      return count + pending
    }, 0)
  )
}
