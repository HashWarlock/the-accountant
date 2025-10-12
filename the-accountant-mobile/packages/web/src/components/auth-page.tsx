import { useState } from 'react'
import { usePasskey } from '../hooks/usePasskey'

const API_BASE_URL = ''

type AuthMode = 'login' | 'signup'
type AuthMethod = 'password' | 'passkey'

interface AuthFormData {
  email: string
  userId: string
  password: string
}

export function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login')
  const [method, setMethod] = useState<AuthMethod>('password')
  const [formData, setFormData] = useState<AuthFormData>({
    email: '',
    userId: '',
    password: '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Passkey hook
  const {
    registerPasskey,
    authenticatePasskey,
    isRegistering,
    isAuthenticating,
    isPasskeySupported,
    isPlatformAuthenticatorAvailable,
  } = usePasskey()

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      if (method === 'password') {
        // Password authentication
        const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login'
        const body = mode === 'signup'
          ? { email: formData.email, userId: formData.userId, password: formData.password }
          : { userId: formData.userId, password: formData.password }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || data.message || 'Authentication failed')
        }

        // Store session token
        localStorage.setItem('session_token', data.sessionToken)
        localStorage.setItem('user_id', data.user.userId)
        localStorage.setItem('wallet_address', data.user.address)

        setSuccess(`Successfully ${mode === 'signup' ? 'signed up' : 'logged in'}! Wallet: ${data.user.address.slice(0, 10)}...`)

        // Reset form
        setFormData({ email: '', userId: '', password: '' })

        // Reload page to update App state
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      } else {
        // Passkey authentication
        if (!isPasskeySupported) {
          setError('Passkeys are not supported on this device/browser')
          return
        }

        if (mode === 'signup') {
          // Register passkey
          if (!formData.email || !formData.userId) {
            setError('Email and User ID are required for passkey registration')
            return
          }

          const result = await registerPasskey({
            userId: formData.userId,
            email: formData.email,
          })

          setSuccess(`Passkey registered! Wallet: ${result.walletAddress.slice(0, 10)}...`)

          // Reload page to update App state
          setTimeout(() => {
            window.location.reload()
          }, 1500)
        } else {
          // Authenticate with passkey
          if (!formData.email) {
            setError('Email is required for passkey login')
            return
          }

          const result = await authenticatePasskey({
            email: formData.email,
          })

          setSuccess(`Logged in! Wallet: ${result.walletAddress.slice(0, 10)}...`)

          // Reload page to update App state
          setTimeout(() => {
            window.location.reload()
          }, 1500)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-4 sm:mb-6">
          <div className="inline-block bg-gradient-to-br from-[#cdfa50] to-[#a8d840] p-4 sm:p-5 rounded-2xl mb-3 sm:mb-4">
            <svg className="w-10 h-10 sm:w-12 sm:h-12 text-stone-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">The Accountant</h1>
          <p className="text-stone-400 text-sm sm:text-base">TEE-backed deterministic wallet</p>
        </div>

        {/* Auth Card */}
        <div className="bg-card rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden border border-border">
          {/* Mode Toggle */}
          <div className="flex border-b border-stone-800">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-4 sm:py-5 text-center text-base sm:text-lg font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-stone-900 text-[#cdfa50] border-b-2 border-[#cdfa50]'
                  : 'bg-stone-950 text-stone-400 hover:text-stone-200'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setMode('signup')}
              className={`flex-1 py-4 sm:py-5 text-center text-base sm:text-lg font-semibold transition-all ${
                mode === 'signup'
                  ? 'bg-stone-900 text-[#cdfa50] border-b-2 border-[#cdfa50]'
                  : 'bg-stone-950 text-stone-400 hover:text-stone-200'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Method Toggle */}
          <div className="p-4 sm:p-6">
            <div className="flex gap-2 sm:gap-3 mb-4 sm:mb-6">
              <button
                onClick={() => setMethod('password')}
                className={`flex-1 py-4 sm:py-3 px-3 sm:px-4 rounded-xl text-base sm:text-base font-medium transition-all ${
                  method === 'password'
                    ? 'bg-[#cdfa50] text-stone-950 shadow-lg'
                    : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                }`}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-5 h-5 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  <span className="text-sm sm:text-base">Password</span>
                </span>
              </button>
              <button
                onClick={() => setMethod('passkey')}
                className={`flex-1 py-4 sm:py-3 px-3 sm:px-4 rounded-xl text-base sm:text-base font-medium transition-all ${
                  method === 'passkey'
                    ? 'bg-[#cdfa50] text-stone-950 shadow-lg'
                    : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                }`}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-5 h-5 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
                  </svg>
                  <span className="text-sm sm:text-base">Passkey</span>
                </span>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
              {/* Email field - required for passkey, optional for password */}
              {(method === 'passkey' || mode === 'signup') && (
                <div>
                  <label htmlFor="email" className="block text-sm sm:text-base font-medium text-stone-300 mb-2">
                    Email {method === 'passkey' && <span className="text-red-400">*</span>}
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required={method === 'passkey' || mode === 'signup'}
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-4 py-4 sm:py-3 text-base bg-stone-800 border border-stone-700 rounded-xl text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-[#cdfa50] focus:border-transparent transition-all"
                    placeholder="your@email.com"
                  />
                  {method === 'passkey' && (
                    <p className="mt-2 text-xs sm:text-sm text-stone-500">
                      Used to identify your passkey
                    </p>
                  )}
                </div>
              )}

              {/* User ID - only for signup with passkey */}
              {(method === 'password' || (method === 'passkey' && mode === 'signup')) && (
                <div>
                  <label htmlFor="userId" className="block text-sm sm:text-base font-medium text-stone-300 mb-2">
                    User ID
                  </label>
                  <input
                    id="userId"
                    name="userId"
                    type="text"
                    required
                    value={formData.userId}
                    onChange={handleInputChange}
                    className="w-full px-4 py-4 sm:py-3 text-base bg-stone-800 border border-stone-700 rounded-xl text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-[#cdfa50] focus:border-transparent transition-all"
                    placeholder="your-username"
                  />
                  {mode === 'signup' && (
                    <p className="mt-2 text-xs sm:text-sm text-stone-500">
                      Same user ID always generates the same wallet address
                    </p>
                  )}
                </div>
              )}

              {/* Password field - only for password method */}
              {method === 'password' && (
                <div>
                  <label htmlFor="password" className="block text-sm sm:text-base font-medium text-stone-300 mb-2">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    value={formData.password}
                    onChange={handleInputChange}
                    className="w-full px-4 py-4 sm:py-3 text-base bg-stone-800 border border-stone-700 rounded-xl text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-[#cdfa50] focus:border-transparent transition-all"
                    placeholder="••••••••"
                  />
                  {mode === 'signup' && (
                    <p className="mt-2 text-xs sm:text-sm text-stone-500">
                      Minimum 8 characters
                    </p>
                  )}
                </div>
              )}

              {/* Passkey not supported warning */}
              {method === 'passkey' && !isPasskeySupported && (
                <div className="bg-yellow-500/10 border border-yellow-500/50 rounded-xl p-4">
                  <p className="text-yellow-400 text-sm">⚠️ Passkeys are not supported on this device/browser</p>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-xl p-4">
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="bg-[#cdfa50]/10 border border-[#cdfa50]/50 rounded-xl p-4">
                  <p className="text-[#cdfa50] text-sm">{success}</p>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || isRegistering || isAuthenticating || (method === 'passkey' && !isPasskeySupported)}
                className="w-full bg-gradient-to-r from-[#cdfa50] to-[#a8d840] hover:from-[#b8e540] hover:to-[#98c830] text-stone-950 font-bold py-5 sm:py-4 px-6 text-base sm:text-lg rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
              >
                {(isLoading || isRegistering || isAuthenticating) ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {method === 'passkey' ? 'Waiting for passkey...' : 'Processing...'}
                  </span>
                ) : (
                  method === 'passkey'
                    ? (mode === 'signup' ? 'Register Passkey' : 'Login with Passkey')
                    : (mode === 'signup' ? 'Create Account' : 'Login')
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 sm:mt-6 text-center">
          <p className="text-stone-500 text-sm sm:text-base">
            Powered by{' '}
            <a href="https://phala.network" target="_blank" rel="noopener noreferrer" className="text-[#cdfa50] hover:text-[#b8e540] transition-colors">
              Phala Cloud TEE
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
