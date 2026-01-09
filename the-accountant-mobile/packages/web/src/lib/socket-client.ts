import { io, Socket } from 'socket.io-client'
import { useSessionStore, useChatStore, loadQueuedMessages } from '../stores'
import type { AttestationData, SignatureData, ToolCall } from '../stores/chat-store'

/**
 * Socket event types from backend
 */
interface ChatDeltaEvent {
  type: 'text'
  content: string
}

interface ChatToolCallEvent {
  tool: string
  input: Record<string, unknown>
  id: string
}

interface ChatToolResultEvent {
  tool: string
  result: {
    content: string
    isError?: boolean
  }
  isError?: boolean
}

interface ChatCompleteEvent {
  success: boolean
  result?: string
}

interface ChatErrorEvent {
  error: string
}

interface ChatAttestationEvent {
  type: string
  data: Record<string, unknown>
  teeType?: string
}

interface SessionCreatedEvent {
  sessionId: string
  expiresAt: string
}

interface SessionErrorEvent {
  error: string
}

/**
 * SocketClient - Singleton WebSocket client with reconnection and state management
 *
 * Handles:
 * - Authentication with JWT + wallet signature
 * - Connection state synchronized with Zustand store
 * - Chat message streaming and tool call tracking
 * - Session management events
 * - Offline message queue flush on reconnect
 */
class SocketClient {
  private socket: Socket | null = null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 10
  private currentAssistantMessageId: string | null = null

  /**
   * Connect to WebSocket server
   *
   * @param token - JWT authentication token
   * @param signature - Optional wallet signature for double-auth
   * @param challenge - Challenge message that was signed
   */
  connect(token: string, signature?: string, challenge?: string): Socket {
    const baseUrl = import.meta.env.VITE_API_URL || ''

    // Disconnect existing socket
    if (this.socket?.connected) {
      this.socket.disconnect()
    }

    useSessionStore.getState().setConnectionStatus('connecting')

    this.socket = io(baseUrl, {
      path: '/v1/socket',
      auth: {
        token,
        signature,
        challenge,
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
      reconnectionAttempts: this.maxReconnectAttempts,
      timeout: 20000,
    })

    this.setupEventHandlers()

    return this.socket
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    useSessionStore.getState().setConnectionStatus('disconnected')
    this.reconnectAttempts = 0
    this.currentAssistantMessageId = null
  }

  /**
   * Check if socket is connected
   */
  get isConnected(): boolean {
    return this.socket?.connected ?? false
  }

  /**
   * Get the underlying socket instance
   */
  get instance(): Socket | null {
    return this.socket
  }

  /**
   * Setup all socket event handlers
   */
  private setupEventHandlers(): void {
    if (!this.socket) return

    const socket = this.socket
    const sessionStore = useSessionStore.getState()
    const chatStore = useChatStore.getState()

    // Connection events
    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket.id)
      sessionStore.setConnectionStatus('connected')
      this.reconnectAttempts = 0

      // Flush offline message queue
      this.flushQueue()
    })

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason)
      sessionStore.setConnectionStatus('disconnected')
    })

    socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error.message)
      sessionStore.setConnectionStatus('error', error.message)
    })

    socket.on('reconnect_attempt', (attempt) => {
      console.log('[Socket] Reconnect attempt:', attempt)
      sessionStore.setConnectionStatus('connecting')
      this.reconnectAttempts = attempt
    })

    socket.on('reconnect', () => {
      console.log('[Socket] Reconnected')
      sessionStore.setConnectionStatus('connected')
      this.reconnectAttempts = 0
      this.flushQueue()
    })

    socket.on('reconnect_failed', () => {
      console.error('[Socket] Reconnection failed after max attempts')
      sessionStore.setConnectionStatus('error', 'Failed to reconnect')
    })

    // Chat events - Streaming responses
    socket.on('chat:delta', (data: ChatDeltaEvent) => {
      if (!this.currentAssistantMessageId) {
        // Start a new assistant message
        this.currentAssistantMessageId = chatStore.startAssistantMessage()
      }
      chatStore.appendToMessage(this.currentAssistantMessageId, data.content)
    })

    // Tool call initiated
    socket.on('chat:tool_call', (data: ChatToolCallEvent) => {
      if (this.currentAssistantMessageId) {
        const toolCall: Omit<ToolCall, 'timestamp'> = {
          id: data.id,
          tool: data.tool,
          input: data.input,
          status: 'running',
        }
        chatStore.addToolCall(this.currentAssistantMessageId, toolCall)
      }
    })

    // Tool execution result
    socket.on('chat:tool_result', (data: ChatToolResultEvent) => {
      if (this.currentAssistantMessageId) {
        // Find the tool call by name (last one with that name)
        const messages = useChatStore.getState().messages
        const currentMsg = messages.find(
          (m) => m.id === this.currentAssistantMessageId
        )
        const toolCall = currentMsg?.toolCalls?.find(
          (tc) => tc.tool === data.tool && tc.status === 'running'
        )
        if (toolCall) {
          chatStore.updateToolCall(this.currentAssistantMessageId, toolCall.id, {
            status: data.isError ? 'error' : 'completed',
            result: {
              content: data.result?.content || '',
              isError: data.isError,
            },
          })
        }
      }
    })

    // Chat completion
    socket.on('chat:complete', (_data: ChatCompleteEvent) => {
      if (this.currentAssistantMessageId) {
        chatStore.completeAssistantMessage(this.currentAssistantMessageId)
        this.currentAssistantMessageId = null
      }
    })

    // Chat error
    socket.on('chat:error', (data: ChatErrorEvent) => {
      console.error('[Socket] Chat error:', data.error)
      if (this.currentAssistantMessageId) {
        chatStore.updateMessage(this.currentAssistantMessageId, {
          status: 'error',
          error: data.error,
        })
        chatStore.setStreaming(false)
        this.currentAssistantMessageId = null
      }
    })

    // Attestation data from Redpill
    socket.on('chat:attestation', (data: ChatAttestationEvent) => {
      if (this.currentAssistantMessageId) {
        const attestation: AttestationData = {
          type: data.type,
          teeType: data.teeType,
          ...data.data,
        }
        chatStore.updateMessage(this.currentAssistantMessageId, {
          attestationData: attestation,
        })
      }
    })

    // System messages
    socket.on('chat:system', (data: { subtype: string; data: unknown }) => {
      console.log('[Socket] System message:', data.subtype, data.data)
    })

    // Session events
    socket.on('session:created', (data: SessionCreatedEvent) => {
      console.log('[Socket] Session created:', data.sessionId)
      const walletAddress = sessionStore.walletAddress
      if (walletAddress) {
        sessionStore.setSession(data.sessionId, walletAddress)
      }
    })

    socket.on('session:joined', (data: { sessionId: string }) => {
      console.log('[Socket] Joined session:', data.sessionId)
    })

    socket.on('session:error', (data: SessionErrorEvent) => {
      console.error('[Socket] Session error:', data.error)
      sessionStore.setConnectionStatus('error', data.error)
    })
  }

  /**
   * Send a chat message
   *
   * @param message - User message content
   * @param options - Additional options
   */
  sendMessage(
    message: string,
    options?: {
      pcUrl?: string
      username?: string
      password?: string
      model?: string
      workingDirectory?: string
      permissionMode?: 'acceptEdits' | 'bypassPermissions' | 'default'
    }
  ): void {
    const sessionStore = useSessionStore.getState()
    const chatStore = useChatStore.getState()

    // Add user message to store
    chatStore.addMessage({
      role: 'user',
      content: message,
      status: 'sent',
    })

    if (!this.socket?.connected) {
      // Queue for later if offline
      chatStore.queueMessage(message)
      console.warn('[Socket] Not connected, message queued')
      return
    }

    // Get history for context
    const history = chatStore.getHistoryForApi()

    // Send message event
    this.socket.emit('chat:message', {
      message,
      pcUrl: options?.pcUrl || sessionStore.pcCredentials?.url,
      username: options?.username || sessionStore.pcCredentials?.username,
      password: options?.password || sessionStore.pcCredentials?.password,
      model: options?.model || sessionStore.selectedModel,
      workingDirectory: options?.workingDirectory,
      permissionMode: options?.permissionMode || sessionStore.permissionMode,
      history: history.slice(-20), // Last 20 messages for context
    })
  }

  /**
   * Create a new session
   *
   * @param pcUrl - PC sandbox URL
   * @param deviceInfo - Device identifier
   */
  createSession(pcUrl?: string, deviceInfo?: string): void {
    if (!this.socket?.connected) {
      console.error('[Socket] Cannot create session - not connected')
      return
    }

    this.socket.emit('session:create', {
      pcUrl,
      deviceInfo: deviceInfo || navigator.userAgent,
    })
  }

  /**
   * Join an existing session
   *
   * @param sessionId - Session ID to join
   */
  joinSession(sessionId: string): void {
    if (!this.socket?.connected) {
      console.error('[Socket] Cannot join session - not connected')
      return
    }

    this.socket.emit('session:join', { sessionId })
  }

  /**
   * Flush offline message queue
   */
  private flushQueue(): void {
    const chatStore = useChatStore.getState()
    loadQueuedMessages()

    let queued = chatStore.dequeueMessage()
    while (queued) {
      console.log('[Socket] Flushing queued message:', queued.id)
      this.sendMessage(queued.content)
      queued = chatStore.dequeueMessage()
    }
  }

  /**
   * Subscribe to a specific event
   *
   * @param event - Event name
   * @param handler - Event handler
   * @returns Unsubscribe function
   */
  on<T = unknown>(event: string, handler: (data: T) => void): () => void {
    this.socket?.on(event, handler)
    return () => {
      this.socket?.off(event, handler)
    }
  }

  /**
   * Emit an event to the server
   *
   * @param event - Event name
   * @param data - Event data
   */
  emit(event: string, data?: unknown): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data)
    } else {
      console.warn('[Socket] Cannot emit - not connected')
    }
  }
}

// Singleton instance
export const socketClient = new SocketClient()

/**
 * Hook to get socket client connection state
 * Use this for simple connection status checks
 */
export function useSocketConnection() {
  const status = useSessionStore((state) => state.connectionStatus)
  const error = useSessionStore((state) => state.lastError)

  return {
    status,
    error,
    isConnected: status === 'connected',
    isConnecting: status === 'connecting',
    isDisconnected: status === 'disconnected',
    isError: status === 'error',
  }
}
