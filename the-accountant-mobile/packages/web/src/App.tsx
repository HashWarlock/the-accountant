import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { AuthPage } from './components/auth-page'
import { ProfileCard } from './components/profile-card'
import { type NetworkConfig, NETWORKS } from './components/network-switcher'
import { SignMessageCard } from './components/sign-message-card'
import { VerifySignatureCard } from './components/verify-signature-card'
import { PCControllerChat } from './components/pc-controller-chat'
import { PCControllerMobile } from './components/pc-controller-mobile'
import { ContractInteraction } from './components/contract-interaction'
import { AuditLog } from './components/audit-log'
import { PWAInstallPrompt } from './components/pwa-install-prompt'
import { BottomNavigation, type TabId } from './components/bottom-navigation'
import { SessionView, ConnectHandler, isConnectUrl } from './components/mobile'
import { loadQueuedMessages } from './stores'

// Use relative URLs so Vite proxy handles routing
const API_BASE_URL = ''

function App() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [sessionToken, setSessionToken] = useState<string | null>(null)
  const [currentNetwork, setCurrentNetwork] = useState<NetworkConfig>(NETWORKS[0])
  const [currentView, setCurrentView] = useState<TabId>('home')
  const [useWebSocket, setUseWebSocket] = useState(false) // New: Use WebSocket-based chat

  // Initialize from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('session_token')
    const storedUserId = localStorage.getItem('user_id')
    const storedWalletAddress = localStorage.getItem('wallet_address')

    if (storedToken && storedUserId && storedWalletAddress) {
      setSessionToken(storedToken)
      setUserId(storedUserId)
      setWalletAddress(storedWalletAddress)
    }

    // Load any queued offline messages
    loadQueuedMessages()

    // Check if we're on a /connect URL
    if (isConnectUrl()) {
      setCurrentView('connect')
    }
  }, [])

  const handleDisconnect = () => {
    setWalletAddress(null)
    setUserId(null)
    setSessionToken(null)
    setCurrentView('home')
    // Clear localStorage
    localStorage.removeItem('session_token')
    localStorage.removeItem('user_id')
    localStorage.removeItem('email')
    localStorage.removeItem('wallet_address')
  }

  const handleSignMessage = async (message: string): Promise<{ signature: string; address: string }> => {
    if (!userId) throw new Error('No user ID')

    const response = await fetch(`${API_BASE_URL}/api/wallet/sign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(sessionToken && { 'Authorization': `Bearer ${sessionToken}` }),
      },
      body: JSON.stringify({ userId, message }),
    })

    if (!response.ok) {
      throw new Error('Failed to sign message')
    }

    const data = await response.json()
    return {
      signature: data.signature,
      address: walletAddress!,
    }
  }

  const handleVerifySignature = async (
    message: string,
    signature: string,
    address: string
  ): Promise<{
    valid: boolean
    recoveredAddress: string
    user?: { userId: string; email: string; address: string }
  }> => {
    const response = await fetch(`${API_BASE_URL}/api/wallet/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        signature,
        userId: address ? undefined : userId, // Only pass userId if no address provided
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to verify signature')
    }

    const data = await response.json()
    return {
      valid: data.valid,
      recoveredAddress: data.recoveredAddress,
      user: data.user,
    }
  }

  const handleExecuteContract = async (
    contractAddress: string,
    functionName: string,
    args: any[]
  ): Promise<{ hash?: string; result?: any }> => {
    if (!userId) throw new Error('No user ID')

    // For read functions, use viem public client
    if (['balanceOf', 'totalSupply', 'decimals', 'symbol', 'name', 'allowance', 'getAmountsOut'].includes(functionName)) {
      try {
        // Import viem dynamically
        const { createPublicClient, http } = await import('viem')
        const { mainnet, sepolia, base, baseSepolia } = await import('viem/chains')

        // Map network IDs to chains
        const chainMap: Record<number, any> = {
          1: mainnet,
          11155111: sepolia,
          8453: base,
          84532: baseSepolia,
        }

        const chain = chainMap[currentNetwork.chainId] || sepolia

        // Create public client for read operations
        const publicClient = createPublicClient({
          chain,
          transport: http()
        })

        // Minimal ERC20 ABI for read functions
        const erc20ReadAbi = [
          {
            name: 'balanceOf',
            type: 'function',
            stateMutability: 'view',
            inputs: [{ name: 'account', type: 'address' }],
            outputs: [{ name: 'balance', type: 'uint256' }]
          },
          {
            name: 'totalSupply',
            type: 'function',
            stateMutability: 'view',
            inputs: [],
            outputs: [{ name: 'supply', type: 'uint256' }]
          },
          {
            name: 'decimals',
            type: 'function',
            stateMutability: 'view',
            inputs: [],
            outputs: [{ name: 'decimals', type: 'uint8' }]
          },
          {
            name: 'symbol',
            type: 'function',
            stateMutability: 'view',
            inputs: [],
            outputs: [{ name: 'symbol', type: 'string' }]
          },
          {
            name: 'name',
            type: 'function',
            stateMutability: 'view',
            inputs: [],
            outputs: [{ name: 'name', type: 'string' }]
          },
          {
            name: 'allowance',
            type: 'function',
            stateMutability: 'view',
            inputs: [
              { name: 'owner', type: 'address' },
              { name: 'spender', type: 'address' }
            ],
            outputs: [{ name: 'remaining', type: 'uint256' }]
          },
        ]

        // Call the contract read function
        const result = await publicClient.readContract({
          address: contractAddress as `0x${string}`,
          abi: erc20ReadAbi,
          functionName,
          args,
        })

        return { result: result?.toString() || '0' }
      } catch (error) {
        console.error('Read contract error:', error)
        throw new Error(`Failed to read contract: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    // For write functions, call backend
    const response = await fetch(`${API_BASE_URL}/api/wallet/contract/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(sessionToken && { 'Authorization': `Bearer ${sessionToken}` }),
      },
      body: JSON.stringify({
        contractAddress,
        functionName,
        args,
        network: currentNetwork.chainId,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Failed to execute contract function' }))
      throw new Error(errorData.error || 'Failed to execute contract function')
    }

    const data = await response.json()
    return { hash: data.hash }
  }

  const ActionView = () => {
    // Handle /connect URL
    if (currentView === 'connect') {
      return (
        <ConnectHandler
          sessionToken={sessionToken}
          walletAddress={walletAddress}
          onBack={() => {
            setCurrentView('home')
            // Clear URL parameters
            window.history.replaceState({}, '', '/')
          }}
        />
      )
    }

    if (currentView === 'sign' && walletAddress) {
      return (
        <div className="space-y-4">
          <SignMessageCard onSign={handleSignMessage} walletAddress={walletAddress} />
        </div>
      )
    }

    if (currentView === 'verify' && walletAddress) {
      return (
        <div className="space-y-4">
          <VerifySignatureCard onVerify={handleVerifySignature} />
        </div>
      )
    }

    if (currentView === 'contract' && walletAddress) {
      return (
        <div className="space-y-4">
          <ContractInteraction
            walletAddress={walletAddress}
            network={currentNetwork}
            onExecute={handleExecuteContract}
          />
        </div>
      )
    }

    if (currentView === 'audit' && walletAddress) {
      return (
        <div className="space-y-4">
          <AuditLog sessionToken={sessionToken} />
        </div>
      )
    }

    if (currentView === 'pc' && walletAddress) {
      // Check if mobile viewport
      const isMobile = window.innerWidth < 768

      // Use new WebSocket-based SessionView when enabled
      if (useWebSocket && sessionToken) {
        return (
          <SessionView
            sessionToken={sessionToken}
            walletAddress={walletAddress}
            onBack={() => setCurrentView('home')}
          />
        )
      }

      if (isMobile) {
        // Mobile: Full-screen experience (legacy REST-based)
        return <PCControllerMobile sessionToken={sessionToken || undefined} />
      }

      // Desktop: Traditional layout (legacy REST-based)
      return (
        <div className="space-y-4">
          <PCControllerChat sessionToken={sessionToken || undefined} />
        </div>
      )
    }

    // Home view - show welcome and quick actions
    return (
      <div className="space-y-6">
        <div className="text-center py-8">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">
            Welcome to The Accountant
          </h2>
          <p className="text-muted-foreground text-sm md:text-base max-w-2xl mx-auto">
            TEE-powered deterministic key management with hardware-backed security.
            Use the navigation below to sign messages, verify signatures, and more.
          </p>
        </div>

        {/* Quick Actions Grid - Optional home screen cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <button
            onClick={() => setCurrentView('sign')}
            className="flex flex-col items-center justify-center p-6 rounded-xl bg-card/50 border border-border hover:border-primary/50 hover:bg-card transition-all"
          >
            <div className="text-3xl mb-2">📝</div>
            <div className="font-semibold text-sm">Sign Message</div>
          </button>

          <button
            onClick={() => setCurrentView('verify')}
            className="flex flex-col items-center justify-center p-6 rounded-xl bg-card/50 border border-border hover:border-primary/50 hover:bg-card transition-all"
          >
            <div className="text-3xl mb-2">✅</div>
            <div className="font-semibold text-sm">Verify</div>
          </button>

          <button
            onClick={() => setCurrentView('contract')}
            className="flex flex-col items-center justify-center p-6 rounded-xl bg-card/50 border border-border hover:border-primary/50 hover:bg-card transition-all"
          >
            <div className="text-3xl mb-2">📋</div>
            <div className="font-semibold text-sm">Contract</div>
          </button>

          <button
            onClick={() => setCurrentView('pc')}
            className="flex flex-col items-center justify-center p-6 rounded-xl bg-card/50 border border-border hover:border-primary/50 hover:bg-card transition-all"
          >
            <div className="text-3xl mb-2">🖥️</div>
            <div className="font-semibold text-sm">PC Control</div>
          </button>

          <button
            onClick={() => setCurrentView('audit')}
            className="flex flex-col items-center justify-center p-6 rounded-xl bg-card/50 border border-border hover:border-primary/50 hover:bg-card transition-all"
          >
            <div className="text-3xl mb-2">🔒</div>
            <div className="font-semibold text-sm">Audit Log</div>
          </button>

          <div className="flex flex-col items-center justify-center p-6 rounded-xl bg-card/50 border border-border opacity-50">
            <div className="text-3xl mb-2">🚀</div>
            <div className="font-semibold text-sm text-muted-foreground">More Soon</div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-4 md:py-8 pb-24">
        <div className="space-y-4 md:space-y-6">
          {/* Top Profile Card */}
          {walletAddress ? (
            <ProfileCard
              walletAddress={walletAddress}
              userId={userId}
              currentNetwork={currentNetwork}
              networks={NETWORKS}
              onNetworkChange={setCurrentNetwork}
              onDisconnect={handleDisconnect}
            />
          ) : (
            <AuthPage />
          )}

          {/* Main Actions */}
          {walletAddress && (
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              <ActionView />
            </motion.div>
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      {walletAddress && (
        <BottomNavigation
          activeTab={currentView}
          onTabChange={setCurrentView}
        />
      )}

      {/* PWA Install Prompt */}
      <PWAInstallPrompt />
    </div>
  )
}

export default App
