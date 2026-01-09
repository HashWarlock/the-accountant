import { useState } from 'react'
import { Drawer } from 'vaul'
import { X, Copy, Check, Link2, QrCode, Share2 } from 'lucide-react'
import { useSessionStore } from '../../stores'
import { Button } from '../ui/button'

interface SessionShareSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * SessionShareSheet - Share session connection link
 *
 * Generates a URL that allows connecting to the current session
 * from another device. Uses wallet address for identity verification.
 *
 * Format: https://app.theaccountant.xyz/connect?s={sessionId}&w={walletAddress}
 */
export function SessionShareSheet({ open, onOpenChange }: SessionShareSheetProps) {
  const [copied, setCopied] = useState(false)
  const sessionId = useSessionStore((state) => state.sessionId)
  const walletAddress = useSessionStore((state) => state.walletAddress)

  // Generate connection URL
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const connectionUrl = sessionId && walletAddress
    ? `${baseUrl}/connect?s=${sessionId}&w=${walletAddress}`
    : null

  const handleCopy = async () => {
    if (!connectionUrl) return

    try {
      await navigator.clipboard.writeText(connectionUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  const handleNativeShare = async () => {
    if (!connectionUrl || !navigator.share) return

    try {
      await navigator.share({
        title: 'The Accountant - Session Link',
        text: 'Connect to my PC session',
        url: connectionUrl,
      })
    } catch (error) {
      // User cancelled or share failed
      if ((error as Error).name !== 'AbortError') {
        console.error('Share failed:', error)
      }
    }
  }

  const canShare = typeof navigator !== 'undefined' && 'share' in navigator

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 bg-black/40 z-50" />
        <Drawer.Content className="bg-background flex flex-col rounded-t-2xl h-fit fixed bottom-0 left-0 right-0 z-50 outline-none">
          {/* Handle */}
          <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-muted my-4" />

          {/* Header */}
          <div className="flex items-center justify-between px-4 pb-4 border-b">
            <Drawer.Title className="text-lg font-semibold">Share Session</Drawer.Title>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="px-4 py-6 space-y-6">
            {connectionUrl ? (
              <>
                {/* Description */}
                <div className="text-center">
                  <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Link2 className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-medium mb-2">Connection Link</h3>
                  <p className="text-sm text-muted-foreground">
                    Share this link to connect from another device.
                    You'll need to authenticate with your passkey.
                  </p>
                </div>

                {/* URL Display */}
                <div className="bg-muted/50 rounded-lg p-3">
                  <p className="text-xs font-mono text-muted-foreground break-all">
                    {connectionUrl}
                  </p>
                </div>

                {/* Session Info */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                      Session ID
                    </p>
                    <p className="font-mono text-xs truncate">{sessionId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                      Wallet
                    </p>
                    <p className="font-mono text-xs truncate">
                      {walletAddress?.slice(0, 6)}...{walletAddress?.slice(-4)}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-3">
                  <Button onClick={handleCopy} className="w-full h-11 gap-2">
                    {copied ? (
                      <>
                        <Check className="h-4 w-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy Link
                      </>
                    )}
                  </Button>

                  {canShare && (
                    <Button
                      variant="outline"
                      onClick={handleNativeShare}
                      className="w-full h-11 gap-2"
                    >
                      <Share2 className="h-4 w-4" />
                      Share via...
                    </Button>
                  )}
                </div>

                {/* Security Note */}
                <p className="text-[11px] text-muted-foreground text-center">
                  This link requires passkey authentication.
                  Only you can access this session.
                </p>
              </>
            ) : (
              <NoSessionState />
            )}
          </div>

          {/* Safe area padding */}
          <div className="safe-area-inset-bottom" />
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

/**
 * State when no session is active
 */
function NoSessionState() {
  return (
    <div className="text-center py-8">
      <div className="w-14 h-14 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
        <Link2 className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="font-medium mb-2">No Active Session</h3>
      <p className="text-sm text-muted-foreground">
        Connect to a PC to generate a shareable session link.
      </p>
    </div>
  )
}
