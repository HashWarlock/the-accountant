import { useState, useRef, useEffect } from 'react'
import { ChevronDown, ChevronRight, Copy, Play, Zap, Settings2, X } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { Card, CardContent } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { TerminalComponent } from './terminal'
import { Loader2, Send, Terminal as TerminalIcon, Shield } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  toolCalls?: ToolCall[]
  attestationUrl?: string
  attestationData?: any
  model?: string
  signatureData?: {
    messageId: string
    requestHash?: string
    responseHash?: string
    signature?: string
    publicKey?: string
    signingAddress?: string
    algorithm?: string
    curve?: string
    messageHash?: string
    timestamp?: string
    teeInstance?: string
    model?: string
    verified?: boolean
  }
}

interface ToolCall {
  tool: string
  params: any
  result?: any
  error?: string
}

interface PCControllerMobileProps {
  sessionToken?: string
}

const QUICK_COMMANDS = [
  { label: 'pwd', command: 'pwd', icon: '📁' },
  { label: 'ls', command: 'ls -la', icon: '📋' },
  { label: 'git status', command: 'git status', icon: '🌿' },
  { label: 'git diff', command: 'git diff', icon: '🔍' },
  { label: 'ps aux', command: 'ps aux | head -20', icon: '⚡' },
  { label: 'clear', command: 'clear', icon: '🧹' },
]

export function PCControllerMobile({ sessionToken }: PCControllerMobileProps) {
  const [pcUrl, setPcUrl] = useState(import.meta.env.VITE_DEFAULT_PC_URL || 'http://localhost:8000')
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [aiProvider, setAiProvider] = useState<'redpill' | 'anthropic'>('redpill')
  const [aiModel, setAiModel] = useState('phala/deepseek-chat-v3-0324')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [activeTab, setActiveTab] = useState('chat')
  const [expandedAttestation, setExpandedAttestation] = useState<number | null>(null)
  const [expandedSignature, setExpandedSignature] = useState<number | null>(null)
  const [expandedToolCalls, setExpandedToolCalls] = useState<number | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const terminalRef = useRef<any>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!input.trim() || loading) return

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/pc/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(sessionToken && { Authorization: `Bearer ${sessionToken}` }),
        },
        body: JSON.stringify({
          message: input,
          pcUrl,
          username,
          password,
          aiProvider,
          aiModel,
          history: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to get response')
      }

      const data = await response.json()

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
        toolCalls: data.toolCalls,
        attestationUrl: data.attestationUrl,
        attestationData: data.attestationData,
        model: aiModel,
        signatureData: data.signatureData,
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      const errorMessage: Message = {
        role: 'system',
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleQuickCommand = (command: string) => {
    if (terminalRef.current?.sendCommand) {
      terminalRef.current.sendCommand(command)
    }
  }

  const handleRunCodeSnippet = (code: string) => {
    setActiveTab('terminal')
    setTimeout(() => {
      if (terminalRef.current?.sendCommand) {
        terminalRef.current.sendCommand(code)
      }
    }, 300)
  }

  const extractCodeBlocks = (content: string) => {
    const codeBlockRegex = /```(?:bash|sh|shell)?\n([\s\S]*?)```/g
    const blocks: string[] = []
    let match

    while ((match = codeBlockRegex.exec(content)) !== null) {
      blocks.push(match[1].trim())
    }

    return blocks
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-background overflow-hidden">
      {/* Settings Drawer */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 animate-in fade-in duration-200">
          <div className="fixed inset-x-0 bottom-0 bg-background rounded-t-2xl shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-background border-b px-4 py-3 flex items-center justify-between">
              <h3 className="font-semibold text-base">Settings</h3>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setShowSettings(false)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="px-4 py-4 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">AI Provider</Label>
                <Select
                  value={aiProvider}
                  onValueChange={(value: 'redpill' | 'anthropic') => {
                    setAiProvider(value)
                    if (value === 'redpill') {
                      setAiModel('phala/deepseek-chat-v3-0324')
                    } else {
                      setAiModel('claude-3-5-sonnet-20241022')
                    }
                  }}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="redpill">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-green-600" />
                        <span>Redpill (Confidential)</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="anthropic">Anthropic (Direct)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Model</Label>
                <Select value={aiModel} onValueChange={setAiModel}>
                  <SelectTrigger className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {aiProvider === 'redpill' ? (
                      <>
                        <SelectItem value="phala/deepseek-chat-v3-0324">DeepSeek Chat v3</SelectItem>
                        <SelectItem value="phala/gpt-oss-120b">GPT-OSS 120B</SelectItem>
                        <SelectItem value="phala/qwen2.5-vl-72b-instruct">Qwen2.5 VL 72B</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</SelectItem>
                        <SelectItem value="claude-3-7-sonnet-20250219">Claude 3.7 Sonnet</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pc-url-mobile" className="text-sm font-medium">
                  PC URL
                </Label>
                <Input
                  id="pc-url-mobile"
                  value={pcUrl}
                  onChange={(e) => setPcUrl(e.target.value)}
                  placeholder="https://sandbox-url.phala.network"
                  className="h-11"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="username-mobile" className="text-sm font-medium">
                    Username
                  </Label>
                  <Input
                    id="username-mobile"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-mobile" className="text-sm font-medium">
                    Password
                  </Label>
                  <Input
                    id="password-mobile"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="admin123"
                    className="h-11"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex-none border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-4 py-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Vibe Coding</h2>
            <p className="text-xs text-muted-foreground">AI + Terminal</p>
          </div>
          <Button
            size="icon"
            variant="outline"
            onClick={() => setShowSettings(true)}
            className="h-10 w-10 rounded-full"
          >
            <Settings2 className="h-5 w-5" />
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="px-4">
            <TabsList className="grid w-full grid-cols-2 h-11">
              <TabsTrigger value="chat" className="text-sm font-medium">
                💬 Chat
              </TabsTrigger>
              <TabsTrigger value="terminal" className="text-sm font-medium">
                <TerminalIcon className="h-4 w-4 mr-1.5" />
                Terminal
              </TabsTrigger>
            </TabsList>
          </div>
        </Tabs>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'chat' ? (
          <div className="h-full flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-muted-foreground/60 py-12 px-4">
                  <p className="text-base font-medium mb-3">Start Vibe Coding</p>
                  <p className="text-xs leading-relaxed">
                    Ask me anything about your code, run commands, or get help debugging.
                  </p>
                  <div className="mt-6 space-y-2">
                    <button
                      onClick={() => setInput("What's in the current directory?")}
                      className="block w-full text-left px-4 py-3 bg-muted/40 hover:bg-muted/60 rounded-lg text-sm transition-colors"
                    >
                      What's in the current directory?
                    </button>
                    <button
                      onClick={() => setInput("Show me recent git commits")}
                      className="block w-full text-left px-4 py-3 bg-muted/40 hover:bg-muted/60 rounded-lg text-sm transition-colors"
                    >
                      Show me recent git commits
                    </button>
                  </div>
                </div>
              )}

              {messages.map((message, index) => (
                <div key={index} className="space-y-3">
                  {message.role === 'user' && (
                    <div className="flex justify-end">
                      <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-md px-4 py-3 max-w-[85%]">
                        <p className="text-sm leading-relaxed">{message.content}</p>
                      </div>
                    </div>
                  )}

                  {message.role === 'assistant' && (
                    <div className="flex flex-col gap-3">
                      {/* Trust Badge */}
                      {message.attestationUrl && (
                        <div className="flex items-center gap-2 px-1">
                          <a
                            href={message.attestationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-green-500/10 text-green-700 dark:text-green-400 rounded-full border border-green-500/30"
                          >
                            <Shield className="h-3.5 w-3.5" />
                            <span>Verified</span>
                          </a>
                          <span className="text-xs text-muted-foreground">
                            {message.model?.split('/')[1]?.replace(/-/g, ' ') || 'AI'}
                          </span>
                        </div>
                      )}

                      {/* Message Bubble */}
                      <div className="bg-muted/50 rounded-2xl rounded-tl-md px-4 py-3 max-w-[90%]">
                        <div className="text-sm prose prose-sm dark:prose-invert max-w-none">
                          <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>

                        {/* Code Snippets with Run Button */}
                        {extractCodeBlocks(message.content).map((code, i) => (
                          <div key={i} className="mt-3 flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleRunCodeSnippet(code)}
                              className="gap-1.5 h-8 text-xs"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Run in Terminal
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigator.clipboard.writeText(code)}
                              className="gap-1.5 h-8 text-xs"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </Button>
                          </div>
                        ))}
                      </div>

                      {/* Tool Calls (Collapsed by default on mobile) */}
                      {message.toolCalls && message.toolCalls.length > 0 && (
                        <button
                          onClick={() => setExpandedToolCalls(expandedToolCalls === index ? null : index)}
                          className="flex items-center gap-2 px-3 py-2 bg-muted/30 rounded-lg text-xs text-muted-foreground"
                        >
                          {expandedToolCalls === index ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                          <Zap className="h-3 w-3" />
                          <span>Tool Results ({message.toolCalls.length})</span>
                        </button>
                      )}

                      {expandedToolCalls === index && message.toolCalls && (
                        <div className="space-y-2 px-3">
                          {message.toolCalls.map((call, i) => (
                            <div key={i} className="text-xs font-mono bg-muted/40 p-3 rounded-lg overflow-x-auto">
                              {typeof call.result === 'object' && call.result.data?.output
                                ? call.result.data.output
                                : JSON.stringify(call.result, null, 2)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="flex-none p-4 border-t bg-background/95 backdrop-blur">
              <div className="flex gap-2 items-end">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything..."
                  className="resize-none min-h-[48px] max-h-[120px] text-base rounded-2xl px-4 py-3 pr-14"
                  rows={1}
                  disabled={loading}
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={loading || !input.trim()}
                  size="icon"
                  className="h-12 w-12 rounded-full flex-none"
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col">
            {/* Quick Commands Toolbar */}
            <div className="flex-none px-3 py-2.5 border-b bg-muted/20 overflow-x-auto">
              <div className="flex gap-2 min-w-max">
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd.command}
                    onClick={() => handleQuickCommand(cmd.command)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-background hover:bg-muted rounded-lg text-xs font-medium border transition-colors whitespace-nowrap"
                  >
                    <span>{cmd.icon}</span>
                    <span>{cmd.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Terminal */}
            <div className="flex-1">
              <TerminalComponent ref={terminalRef} baseUrl={pcUrl} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
