import { useEffect, useRef, useCallback, useState } from 'react'
import { useChatStore, useSessionStore, loadQueuedMessages } from '../../stores'
import { socketClient, useSocketConnection } from '../../lib/socket-client'
import { ChatHeader } from './ChatHeader'
import { MessageView } from './MessageView'
import { AgentInput } from './AgentInput'
import { SettingsSheet } from './SettingsSheet'
import { SessionShareSheet } from './SessionShareSheet'
import { Loader2 } from 'lucide-react'

interface SessionViewProps {
  sessionToken: string
  walletAddress?: string
  onBack?: () => void
  challenge?: string
  signature?: string
}

/**
 * SessionView - Root component for the mobile chat interface
 *
 * Orchestrates:
 * - WebSocket connection lifecycle
 * - Message list rendering with auto-scroll
 * - Chat input handling
 * - Settings and share sheets
 *
 * Connects to the backend Socket.io server using JWT token
 * and optional wallet signature for double-auth.
 */
export function SessionView({
  sessionToken,
  walletAddress,
  onBack,
  challenge,
  signature,
}: SessionViewProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)

  const messages = useChatStore((state) => state.messages)
  const isStreaming = useChatStore((state) => state.isStreaming)
  const { isConnected, isConnecting, status } = useSocketConnection()

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  // Initialize socket connection
  useEffect(() => {
    // Load any queued messages from previous offline session
    loadQueuedMessages()

    // Connect to WebSocket
    socketClient.connect(sessionToken, signature, challenge)

    // Cleanup on unmount
    return () => {
      // Don't disconnect on unmount - let the connection persist
      // socketClient.disconnect()
    }
  }, [sessionToken, signature, challenge])

  // Store wallet address in session store
  useEffect(() => {
    if (walletAddress) {
      const sessionStore = useSessionStore.getState()
      if (!sessionStore.walletAddress) {
        sessionStore.setSession('', walletAddress)
      }
    }
  }, [walletAddress])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const scrollToBottom = () => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
      }
    }

    // Small delay to ensure content has rendered
    const timer = setTimeout(scrollToBottom, 100)
    return () => clearTimeout(timer)
  }, [messages, isStreaming])

  // Handle message submission
  const handleSubmit = useCallback((message: string) => {
    socketClient.sendMessage(message)
  }, [])

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <ChatHeader
        onBack={onBack}
        onSettings={() => setSettingsOpen(true)}
        onShare={() => setShareOpen(true)}
      />

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
      >
        {/* Connection status */}
        {!isConnected && !isConnecting && messages.length === 0 && (
          <EmptyState status={status} />
        )}

        {/* Connecting indicator */}
        {isConnecting && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-sm text-muted-foreground">Connecting to server...</p>
          </div>
        )}

        {/* Welcome message */}
        {isConnected && messages.length === 0 && (
          <WelcomeMessage />
        )}

        {/* Message list */}
        {messages.map((message) => (
          <MessageView key={message.id} message={message} />
        ))}

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <AgentInput onSubmit={handleSubmit} autoFocus />

      {/* Settings Sheet */}
      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />

      {/* Share Sheet */}
      <SessionShareSheet
        open={shareOpen}
        onOpenChange={setShareOpen}
      />
    </div>
  )
}

/**
 * Empty state when disconnected
 */
function EmptyState({ status }: { status: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
        <svg
          className="w-8 h-8 text-muted-foreground"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.14 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"
          />
        </svg>
      </div>
      <h3 className="text-lg font-semibold mb-2">Not Connected</h3>
      <p className="text-sm text-muted-foreground mb-4">
        {status === 'error'
          ? 'Connection failed. Check your network and try again.'
          : 'Waiting for connection to server...'}
      </p>
    </div>
  )
}

/**
 * Welcome message when connected but no messages
 */
function WelcomeMessage() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-16 h-16 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center mb-4">
        <svg
          className="w-8 h-8 text-primary"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-semibold mb-2">Ready to Control Your PC</h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">
        Ask anything about your development environment. The AI can execute commands,
        read files, and help you code.
      </p>

      <div className="space-y-2 text-left w-full max-w-xs">
        <SuggestionChip text="What files are in this project?" />
        <SuggestionChip text="Run the tests" />
        <SuggestionChip text="Show git status" />
      </div>
    </div>
  )
}

/**
 * Suggestion chip for quick actions
 */
function SuggestionChip({ text }: { text: string }) {
  const handleClick = () => {
    socketClient.sendMessage(text)
  }

  return (
    <button
      onClick={handleClick}
      className="w-full text-left px-4 py-2.5 text-sm bg-muted/50 hover:bg-muted rounded-xl border border-border/50 transition-colors"
    >
      {text}
    </button>
  )
}

/**
 * Minimal session view for embedding
 */
export function SessionViewCompact({
  sessionToken,
  signature,
  challenge,
}: {
  sessionToken: string
  signature?: string
  challenge?: string
}) {
  const messages = useChatStore((state) => state.messages)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadQueuedMessages()
    socketClient.connect(sessionToken, signature, challenge)
  }, [sessionToken, signature, challenge])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((message) => (
          <MessageView key={message.id} message={message} />
        ))}
        <div ref={messagesEndRef} />
      </div>
      <AgentInput placeholder="Ask anything..." />
    </div>
  )
}
