import { Drawer } from 'vaul'
import { X, Server, User, Lock, Shield, Trash2 } from 'lucide-react'
import { useSessionStore } from '../../stores'
import { ModelSelector } from './ModelSelector'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { useState, useEffect } from 'react'

interface SettingsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * SettingsSheet - Bottom sheet for session settings
 *
 * Configures:
 * - PC URL and credentials
 * - Redpill model selection
 * - Permission mode
 * - Clear session action
 *
 * Uses Vaul drawer for mobile-native bottom sheet UX.
 */
export function SettingsSheet({ open, onOpenChange }: SettingsSheetProps) {
  const pcCredentials = useSessionStore((state) => state.pcCredentials)
  const setPcCredentials = useSessionStore((state) => state.setPcCredentials)
  const permissionMode = useSessionStore((state) => state.permissionMode)
  const setPermissionMode = useSessionStore((state) => state.setPermissionMode)
  const clearSession = useSessionStore((state) => state.clearSession)

  // Local state for form
  const [url, setUrl] = useState(pcCredentials?.url || '')
  const [username, setUsername] = useState(pcCredentials?.username || '')
  const [password, setPassword] = useState(pcCredentials?.password || '')

  // Sync local state with store
  useEffect(() => {
    setUrl(pcCredentials?.url || '')
    setUsername(pcCredentials?.username || '')
    setPassword(pcCredentials?.password || '')
  }, [pcCredentials])

  const handleSave = () => {
    if (url.trim()) {
      setPcCredentials({
        url: url.trim(),
        username: username.trim() || undefined,
        password: password || undefined,
      })
    }
    onOpenChange(false)
  }

  const handleClearSession = () => {
    if (confirm('Clear all session data? This will disconnect and reset settings.')) {
      clearSession()
      onOpenChange(false)
    }
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 bg-black/40 z-50" />
        <Drawer.Content className="bg-background flex flex-col rounded-t-2xl h-fit fixed bottom-0 left-0 right-0 z-50 outline-none">
          {/* Handle */}
          <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-muted my-4" />

          {/* Header */}
          <div className="flex items-center justify-between px-4 pb-4 border-b">
            <Drawer.Title className="text-lg font-semibold">Settings</Drawer.Title>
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
          <div className="px-4 py-4 space-y-6 max-h-[70vh] overflow-y-auto">
            {/* PC Connection */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-medium">PC Connection</h3>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pc-url" className="text-sm">
                    Sandbox URL
                  </Label>
                  <Input
                    id="pc-url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://sandbox.phala.network"
                    className="h-10"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="username" className="text-sm">
                      Username
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="admin"
                        className="h-10 pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-sm">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="admin123"
                        className="h-10 pl-9"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* AI Model */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-medium">AI Model</h3>
              </div>

              <ModelSelector />

              <p className="text-[11px] text-muted-foreground">
                All models run on TEE-protected infrastructure with verifiable attestations.
              </p>
            </section>

            {/* Permission Mode */}
            <section className="space-y-4">
              <h3 className="font-medium">Permission Mode</h3>

              <div className="space-y-2">
                <PermissionOption
                  value="default"
                  label="Default"
                  description="Ask before making changes"
                  selected={permissionMode === 'default'}
                  onSelect={() => setPermissionMode('default')}
                />
                <PermissionOption
                  value="acceptEdits"
                  label="Accept Edits"
                  description="Auto-approve file edits"
                  selected={permissionMode === 'acceptEdits'}
                  onSelect={() => setPermissionMode('acceptEdits')}
                />
                <PermissionOption
                  value="bypassPermissions"
                  label="Bypass Permissions"
                  description="Allow all actions (use with caution)"
                  selected={permissionMode === 'bypassPermissions'}
                  onSelect={() => setPermissionMode('bypassPermissions')}
                  warning
                />
              </div>
            </section>

            {/* Danger Zone */}
            <section className="space-y-4 pt-4 border-t">
              <Button
                variant="ghost"
                onClick={handleClearSession}
                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Clear Session Data
              </Button>
            </section>
          </div>

          {/* Footer */}
          <div className="px-4 py-4 border-t safe-area-inset-bottom">
            <Button onClick={handleSave} className="w-full h-11">
              Save Settings
            </Button>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

/**
 * Permission mode option
 */
function PermissionOption({
  value,
  label,
  description,
  selected,
  onSelect,
  warning = false,
}: {
  value: string
  label: string
  description: string
  selected: boolean
  onSelect: () => void
  warning?: boolean
}) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
        selected
          ? 'border-primary bg-primary/5'
          : 'border-border hover:border-border/80 hover:bg-muted/30'
      } ${warning && selected ? 'border-yellow-500 bg-yellow-500/5' : ''}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-sm font-medium ${warning ? 'text-yellow-600 dark:text-yellow-400' : ''}`}>
            {label}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
        <div
          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
            selected
              ? warning
                ? 'border-yellow-500 bg-yellow-500'
                : 'border-primary bg-primary'
              : 'border-muted-foreground/30'
          }`}
        >
          {selected && (
            <div className="w-1.5 h-1.5 rounded-full bg-white" />
          )}
        </div>
      </div>
    </button>
  )
}
