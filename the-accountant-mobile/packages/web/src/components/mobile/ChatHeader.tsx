import { Wifi, WifiOff, Loader2, AlertCircle, Settings, Share2, ArrowLeft } from 'lucide-react'
import { useSessionStore, useSocketConnection } from '../../stores'
import { ModelSelector, ModelBadge } from './ModelSelector'
import { Button } from '../ui/button'

interface ChatHeaderProps {
  title?: string
  onBack?: () => void
  onSettings?: () => void
  onShare?: () => void
  showModelSelector?: boolean
}

/**
 * ChatHeader - Mobile-optimized header for the chat view
 *
 * Shows:
 * - Connection status indicator (green/yellow/red)
 * - Selected Redpill model with TEE badge
 * - Settings and share buttons
 */
export function ChatHeader({
  title = 'PC Session',
  onBack,
  onSettings,
  onShare,
  showModelSelector = true,
}: ChatHeaderProps) {
  const { status, isConnected, isConnecting, isError, error } = useSocketConnection()
  const pcCredentials = useSessionStore((state) => state.pcCredentials)

  return (
    <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b">
      <div className="flex items-center justify-between px-4 py-3">
        {/* Left section */}
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="h-8 w-8 -ml-2"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div className="flex flex-col">
            <h1 className="text-base font-semibold leading-tight">{title}</h1>
            {pcCredentials?.url && (
              <span className="text-[10px] text-muted-foreground truncate max-w-[150px]">
                {new URL(pcCredentials.url).hostname}
              </span>
            )}
          </div>
        </div>

        {/* Right section */}
        <div className="flex items-center gap-2">
          <ConnectionIndicator
            status={status}
            isConnected={isConnected}
            isConnecting={isConnecting}
            isError={isError}
            error={error}
          />
          {onShare && (
            <Button variant="ghost" size="icon" onClick={onShare} className="h-8 w-8">
              <Share2 className="h-4 w-4" />
            </Button>
          )}
          {onSettings && (
            <Button variant="ghost" size="icon" onClick={onSettings} className="h-8 w-8">
              <Settings className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Model selector row */}
      {showModelSelector && (
        <div className="px-4 pb-3">
          <ModelSelector compact />
        </div>
      )}
    </header>
  )
}

/**
 * Connection status indicator
 */
function ConnectionIndicator({
  status,
  isConnected,
  isConnecting,
  isError,
  error,
}: {
  status: string
  isConnected: boolean
  isConnecting: boolean
  isError: boolean
  error: string | null
}) {
  if (isConnecting) {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 rounded-md">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Connecting</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div
        className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium bg-red-500/10 text-red-700 dark:text-red-400 rounded-md cursor-help"
        title={error || 'Connection error'}
      >
        <AlertCircle className="h-3 w-3" />
        <span>Error</span>
      </div>
    )
  }

  if (isConnected) {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium bg-green-500/10 text-green-700 dark:text-green-400 rounded-md">
        <Wifi className="h-3 w-3" />
        <span>Connected</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium bg-muted text-muted-foreground rounded-md">
      <WifiOff className="h-3 w-3" />
      <span>Offline</span>
    </div>
  )
}

/**
 * Minimal header for embedded use
 */
export function ChatHeaderCompact() {
  const { isConnected, isConnecting, isError } = useSocketConnection()

  return (
    <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/30">
      <ModelBadge />
      <div className="flex items-center gap-1">
        {isConnecting && <Loader2 className="h-3 w-3 animate-spin text-yellow-500" />}
        {isConnected && <Wifi className="h-3 w-3 text-green-500" />}
        {isError && <AlertCircle className="h-3 w-3 text-red-500" />}
        {!isConnected && !isConnecting && !isError && <WifiOff className="h-3 w-3 text-muted-foreground" />}
      </div>
    </div>
  )
}
