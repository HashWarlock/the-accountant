import { useState, useEffect } from 'react'
import { isPWA, isIOS } from '../utils/pwa'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showPrompt, setShowPrompt] = useState(false)
  const [showIOSInstructions, setShowIOSInstructions] = useState(false)

  useEffect(() => {
    // Don't show if already installed
    if (isPWA()) {
      return
    }

    // Check if iOS
    if (isIOS()) {
      // Show iOS instructions after 10 seconds
      const timer = setTimeout(() => {
        setShowIOSInstructions(true)
      }, 10000)
      return () => clearTimeout(timer)
    }

    // Listen for install prompt (Chrome/Edge/Android)
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShowPrompt(true)
    }

    window.addEventListener('beforeinstallprompt', handler)

    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return

    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice

    console.log(`[PWA] User ${outcome} the install prompt`)

    setDeferredPrompt(null)
    setShowPrompt(false)
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    setShowIOSInstructions(false)
  }

  // iOS Instructions
  if (showIOSInstructions) {
    return (
      <div className="fixed bottom-4 left-4 right-4 bg-stone-900 border border-stone-700 rounded-2xl p-4 shadow-2xl z-50 max-w-md mx-auto">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 bg-[#cdfa50] p-2 rounded-xl">
            <svg className="w-6 h-6 text-stone-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-white font-semibold mb-1">Install The Accountant</h3>
            <p className="text-stone-400 text-sm mb-3">
              Add to your home screen for a better experience:
            </p>
            <ol className="text-stone-400 text-xs space-y-1 mb-3">
              <li>1. Tap the <strong className="text-white">Share</strong> button in Safari</li>
              <li>2. Scroll down and tap <strong className="text-white">Add to Home Screen</strong></li>
              <li>3. Tap <strong className="text-white">Add</strong> to confirm</li>
            </ol>
            <button
              onClick={handleDismiss}
              className="text-[#cdfa50] text-sm font-medium hover:text-[#b8e540]"
            >
              Got it
            </button>
          </div>
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 text-stone-500 hover:text-stone-300"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    )
  }

  // Android/Chrome Install Prompt
  if (!showPrompt || !deferredPrompt) {
    return null
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 bg-stone-900 border border-stone-700 rounded-2xl p-4 shadow-2xl z-50 max-w-md mx-auto">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 bg-gradient-to-br from-[#cdfa50] to-[#a8d840] p-2 rounded-xl">
          <svg className="w-6 h-6 text-stone-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="text-white font-semibold mb-1">Install The Accountant</h3>
          <p className="text-stone-400 text-sm mb-3">
            Install this app on your device for quick and easy access.
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleInstall}
              className="flex-1 bg-gradient-to-r from-[#cdfa50] to-[#a8d840] hover:from-[#b8e540] hover:to-[#98c830] text-stone-950 font-semibold py-2 px-4 rounded-xl transition-all"
            >
              Install
            </button>
            <button
              onClick={handleDismiss}
              className="px-4 py-2 text-stone-400 hover:text-stone-200 font-medium rounded-xl transition-all"
            >
              Not now
            </button>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 text-stone-500 hover:text-stone-300"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
