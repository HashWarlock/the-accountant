import { useEffect, useState } from 'react'
import { Loader2, Shield, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useSessionStore } from '../../stores'
import { socketClient } from '../../lib/socket-client'
import { SessionView } from './SessionView'
import { Button } from '../ui/button'

interface ConnectParams {
  sessionId: string
  walletAddress: string
  signature?: string
}

interface ConnectHandlerProps {
  sessionToken: string | null
  walletAddress: string | null
  onBack: () => void
}

/**
 * ConnectHandler - Handle URL-based session connection
 *
 * Parses URL parameters from /connect?s={sessionId}&w={walletAddress}
 * and initiates session joining after passkey verification.
 *
 * Flow:
 * 1. Parse URL parameters
 * 2. Verify user is authenticated with matching wallet
 * 3. Join the existing session via WebSocket
 * 4. Show SessionView on success
 */
export function ConnectHandler({ sessionToken, walletAddress, onBack }: ConnectHandlerProps) {
  const [status, setStatus] = useState<'loading' | 'verifying' | 'connecting' | 'connected' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [connectParams, setConnectParams] = useState<ConnectParams | null>(null)

  const setSession = useSessionStore((state) => state.setSession)
  const setConnectionStatus = useSessionStore((state) => state.setConnectionStatus)

  // Parse URL parameters on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('s')
    const urlWalletAddress = params.get('w')

    if (!sessionId || !urlWalletAddress) {
      setStatus('error')
      setError('Invalid connection link. Missing session ID or wallet address.')
      return
    }

    setConnectParams({
      sessionId,
      walletAddress: urlWalletAddress,
    })

    setStatus('verifying')
  }, [])

  // Verify wallet matches and connect
  useEffect(() => {
    if (!connectParams || status !== 'verifying') return

    // Check if user is logged in
    if (!sessionToken || !walletAddress) {
      setStatus('error')
      setError('Please sign in with your passkey first.')
      return
    }

    // Verify wallet address matches
    if (walletAddress.toLowerCase() !== connectParams.walletAddress.toLowerCase()) {
      setStatus('error')
      setError(`Wallet mismatch. This session belongs to ${connectParams.walletAddress.slice(0, 8)}...`)
      return
    }

    // Connect to WebSocket and join session
    setStatus('connecting')

    try {
      // Set session info in store
      setSession(connectParams.sessionId, walletAddress)

      // Connect socket
      socketClient.connect(sessionToken)

      // Join the session
      socketClient.joinSession(connectParams.sessionId)

      // Listen for join confirmation
      const unsubscribe = socketClient.on('session:joined', () => {
        setStatus('connected')
        // Clean URL
        window.history.replaceState({}, '', window.location.pathname)
        unsubscribe()
      })

      socketClient.on('session:error', (data: { error: string }) => {
        setStatus('error')
        setError(data.error)
        unsubscribe()
      })

      // Timeout after 10 seconds
      // Use a flag since status might not be updated in closure
      let isTimedOut = false
      const timeout = setTimeout(() => {
        if (!isTimedOut) {
          isTimedOut = true
          setStatus('error')
          setError('Connection timeout. Please try again.')
          unsubscribe()
        }
      }, 10000)

      return () => {
        clearTimeout(timeout)
        unsubscribe()
      }
    } catch (err) {
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Connection failed')
    }
  }, [connectParams, status, sessionToken, walletAddress, setSession])

  // Show SessionView once connected
  if (status === 'connected' && sessionToken) {
    return (
      <SessionView
        sessionToken={sessionToken}
        walletAddress={walletAddress || undefined}
        onBack={onBack}
      />
    )
  }

  // Loading/verifying/connecting states
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm text-center space-y-6">
        {/* Status Icon */}
        <div className="w-20 h-20 mx-auto rounded-full bg-muted flex items-center justify-center">
          {status === 'loading' && <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />}
          {status === 'verifying' && <Shield className="h-8 w-8 text-primary" />}
          {status === 'connecting' && <Loader2 className="h-8 w-8 animate-spin text-primary" />}
          {status === 'error' && <AlertCircle className="h-8 w-8 text-red-500" />}
        </div>

        {/* Status Text */}
        <div>
          <h2 className="text-xl font-semibold mb-2">
            {status === 'loading' && 'Loading...'}
            {status === 'verifying' && 'Verifying Identity'}
            {status === 'connecting' && 'Connecting to Session'}
            {status === 'error' && 'Connection Failed'}
          </h2>

          <p className="text-sm text-muted-foreground">
            {status === 'loading' && 'Parsing connection link...'}
            {status === 'verifying' && 'Checking your wallet address...'}
            {status === 'connecting' && 'Establishing secure connection...'}
            {status === 'error' && error}
          </p>
        </div>

        {/* Connection Info */}
        {connectParams && status !== 'error' && (
          <div className="bg-muted/50 rounded-lg p-4 text-left space-y-2">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Session</p>
              <p className="text-sm font-mono truncate">{connectParams.sessionId}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Wallet</p>
              <p className="text-sm font-mono">
                {connectParams.walletAddress.slice(0, 10)}...{connectParams.walletAddress.slice(-8)}
              </p>
            </div>
          </div>
        )}

        {/* Error Actions */}
        {status === 'error' && (
          <div className="space-y-3">
            {!sessionToken && (
              <Button onClick={onBack} className="w-full">
                Sign In with Passkey
              </Button>
            )}
            {sessionToken && walletAddress !== connectParams?.walletAddress && (
              <p className="text-xs text-muted-foreground">
                Currently signed in as {walletAddress?.slice(0, 8)}...
              </p>
            )}
            <Button variant="outline" onClick={onBack} className="w-full">
              Go Back
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Check if current URL is a connect link
 */
export function isConnectUrl(): boolean {
  if (typeof window === 'undefined') return false
  return window.location.pathname === '/connect' && !!window.location.search
}

/**
 * Get connect parameters from URL
 */
export function getConnectParams(): ConnectParams | null {
  if (typeof window === 'undefined') return null

  const params = new URLSearchParams(window.location.search)
  const sessionId = params.get('s')
  const walletAddress = params.get('w')

  if (!sessionId || !walletAddress) return null

  return { sessionId, walletAddress }
}
