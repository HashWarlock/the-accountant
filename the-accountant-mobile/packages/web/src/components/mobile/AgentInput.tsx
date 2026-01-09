import { useState, useRef, useEffect } from 'react'
import type { KeyboardEvent, ChangeEvent } from 'react'
import { Send, Loader2, Paperclip, Mic, StopCircle } from 'lucide-react'
import { Button } from '../ui/button'
import { useChatStore, useSessionStore } from '../../stores'
import { socketClient, useSocketConnection } from '../../lib/socket-client'

interface AgentInputProps {
  onSubmit?: (message: string) => void
  placeholder?: string
  disabled?: boolean
  autoFocus?: boolean
}

/**
 * AgentInput - Mobile-optimized chat input with auto-resize
 *
 * Features:
 * - Auto-resizing textarea (1-5 lines)
 * - Send on Enter (Shift+Enter for newline)
 * - Visual feedback for streaming state
 * - Offline queue indicator
 */
export function AgentInput({
  onSubmit,
  placeholder = 'Message...',
  disabled = false,
  autoFocus = false,
}: AgentInputProps) {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const isStreaming = useChatStore((state) => state.isStreaming)
  const queueLength = useChatStore((state) => state.messageQueue.length)
  const { isConnected } = useSocketConnection()

  const isDisabled = disabled || isStreaming

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      const newHeight = Math.min(textareaRef.current.scrollHeight, 120) // Max 5 lines
      textareaRef.current.style.height = `${newHeight}px`
    }
  }, [input])

  // Auto-focus on mount
  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [autoFocus])

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed || isDisabled) return

    if (onSubmit) {
      onSubmit(trimmed)
    } else {
      // Default: send via socket client
      socketClient.sendMessage(trimmed)
    }

    setInput('')

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }

  return (
    <div className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      {/* Queue indicator */}
      {queueLength > 0 && !isConnected && (
        <div className="px-4 py-2 bg-yellow-500/10 border-b border-yellow-500/20">
          <p className="text-[11px] text-yellow-700 dark:text-yellow-400">
            {queueLength} message{queueLength > 1 ? 's' : ''} queued (offline)
          </p>
        </div>
      )}

      {/* Input area */}
      <div className="px-4 py-3 safe-area-inset-bottom">
        <div className="flex items-end gap-2">
          {/* Main input */}
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={isDisabled}
              rows={1}
              className="w-full resize-none min-h-[44px] max-h-[120px] text-sm rounded-2xl border border-border/60 px-4 py-3 pr-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary bg-background shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ lineHeight: '1.5' }}
            />

            {/* Send button */}
            <Button
              onClick={handleSubmit}
              disabled={isDisabled || !input.trim()}
              size="icon"
              className="absolute bottom-1.5 right-1.5 h-8 w-8 rounded-xl"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Hints */}
        <div className="flex items-center justify-between mt-2 px-1">
          <p className="text-[10px] text-muted-foreground/60">
            {isStreaming ? 'AI is responding...' : 'Press Enter to send'}
          </p>
          {!isConnected && (
            <p className="text-[10px] text-yellow-600 dark:text-yellow-400">
              Offline mode
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Compact input for embedded use
 */
export function AgentInputCompact({
  onSubmit,
  placeholder = 'Ask anything...',
}: {
  onSubmit?: (message: string) => void
  placeholder?: string
}) {
  const [input, setInput] = useState('')
  const isStreaming = useChatStore((state) => state.isStreaming)

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed || isStreaming) return

    if (onSubmit) {
      onSubmit(trimmed)
    } else {
      socketClient.sendMessage(trimmed)
    }

    setInput('')
  }

  return (
    <div className="flex items-center gap-2 p-2 border-t bg-background">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
        placeholder={placeholder}
        disabled={isStreaming}
        className="flex-1 h-9 text-sm rounded-lg border border-border/60 px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 bg-background disabled:opacity-50"
      />
      <Button
        onClick={handleSubmit}
        disabled={isStreaming || !input.trim()}
        size="icon"
        className="h-9 w-9 rounded-lg"
      >
        {isStreaming ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
      </Button>
    </div>
  )
}

/**
 * Stop generation button
 */
export function StopButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      onClick={onClick}
      variant="outline"
      size="sm"
      className="gap-2"
    >
      <StopCircle className="h-4 w-4" />
      Stop
    </Button>
  )
}
