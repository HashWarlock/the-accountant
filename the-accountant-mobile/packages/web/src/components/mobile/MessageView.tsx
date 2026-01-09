import { useState } from 'react'
import { ChevronDown, ChevronRight, Shield, Terminal, FileText, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import type { Message, ToolCall, AttestationData, SignatureData } from '../../stores/chat-store'

interface MessageViewProps {
  message: Message
}

/**
 * MessageView - Renders a single chat message
 *
 * Handles:
 * - User messages (simple text)
 * - Assistant messages with streaming indicator
 * - Tool call results with expandable details
 * - TEE attestation badges
 * - Signature proof panels
 */
export function MessageView({ message }: MessageViewProps) {
  if (message.role === 'user') {
    return <UserMessage content={message.content} timestamp={message.timestamp} />
  }

  if (message.role === 'system') {
    return <SystemMessage content={message.content} error={message.error} />
  }

  return (
    <AssistantMessage
      message={message}
    />
  )
}

/**
 * User message - Simple text with timestamp
 */
function UserMessage({ content, timestamp }: { content: string; timestamp: Date }) {
  return (
    <div className="flex flex-col items-end">
      <div className="max-w-[85%] bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-2.5">
        <p className="text-sm whitespace-pre-wrap">{content}</p>
      </div>
      <span className="text-[10px] text-muted-foreground mt-1 mr-1">
        {formatTime(timestamp)}
      </span>
    </div>
  )
}

/**
 * System message - Errors and notifications
 */
function SystemMessage({ content, error }: { content: string; error?: string }) {
  const isError = !!error || content.toLowerCase().includes('error')

  return (
    <div className={`flex items-start gap-2 p-3 rounded-lg ${isError ? 'bg-red-500/10 border border-red-500/20' : 'bg-muted/50'}`}>
      {isError ? (
        <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
      ) : (
        <Shield className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
      )}
      <p className={`text-sm ${isError ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'}`}>
        {error || content}
      </p>
    </div>
  )
}

/**
 * Assistant message - Markdown content with TEE verification
 */
function AssistantMessage({ message }: { message: Message }) {
  const [expandedAttestation, setExpandedAttestation] = useState(false)
  const [expandedSignature, setExpandedSignature] = useState(false)
  const [expandedTools, setExpandedTools] = useState(false)

  const isStreaming = message.status === 'streaming'
  const hasError = message.status === 'error'

  return (
    <div className="space-y-2">
      {/* TEE Verification Badge */}
      {message.attestationData && (
        <AttestationBadge
          attestation={message.attestationData}
          expanded={expandedAttestation}
          onToggle={() => setExpandedAttestation(!expandedAttestation)}
        />
      )}

      {/* Message Content */}
      <div className={`bg-muted/30 rounded-2xl rounded-tl-md px-4 py-3 ${hasError ? 'border border-red-500/20' : ''}`}>
        {isStreaming && !message.content ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Thinking...</span>
          </div>
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none prose-pre:bg-muted/50 prose-pre:text-foreground prose-code:text-foreground prose-p:my-2 prose-headings:my-3">
            <ReactMarkdown>{message.content}</ReactMarkdown>
            {isStreaming && (
              <span className="inline-block w-2 h-4 bg-primary/50 animate-pulse ml-0.5" />
            )}
          </div>
        )}

        {hasError && message.error && (
          <div className="mt-2 pt-2 border-t border-red-500/20">
            <p className="text-sm text-red-600 dark:text-red-400">{message.error}</p>
          </div>
        )}
      </div>

      {/* Tool Calls */}
      {message.toolCalls && message.toolCalls.length > 0 && (
        <ToolCallsSection
          toolCalls={message.toolCalls}
          expanded={expandedTools}
          onToggle={() => setExpandedTools(!expandedTools)}
        />
      )}

      {/* Signature Proof */}
      {message.signatureData && (
        <SignatureSection
          signature={message.signatureData}
          expanded={expandedSignature}
          onToggle={() => setExpandedSignature(!expandedSignature)}
        />
      )}

      {/* Timestamp */}
      <span className="text-[10px] text-muted-foreground ml-1">
        {formatTime(message.timestamp)}
      </span>
    </div>
  )
}

/**
 * TEE Attestation Badge
 */
function AttestationBadge({
  attestation,
  expanded,
  onToggle,
}: {
  attestation: AttestationData
  expanded: boolean
  onToggle: () => void
}) {
  const verificationUrl = attestation.verificationUrls?.phala || attestation.verificationUrls?.t16z

  return (
    <div className="border border-green-500/20 rounded-lg overflow-hidden bg-green-500/5">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-medium hover:bg-green-500/10 transition-colors"
      >
        <span className="flex items-center gap-1.5 text-green-700 dark:text-green-400">
          <Shield className="h-3 w-3" />
          <span>TEE Verified</span>
          {verificationUrl && (
            <a
              href={verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-green-600 hover:underline ml-1"
            >
              View Proof
            </a>
          )}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground">
            {attestation.teeType || attestation.type || 'TEE'}
          </span>
          {expanded ? (
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-3 py-3 border-t border-green-500/20 space-y-2 text-[11px]">
          {attestation.type && (
            <DataRow label="Type" value={attestation.type} />
          )}
          {attestation.teeType && (
            <DataRow label="TEE" value={attestation.teeType} />
          )}
          {attestation.checksum && (
            <DataRow label="Checksum" value={attestation.checksum} mono truncate />
          )}
          {attestation.quote && (
            <DataRow label="Quote" value={`${attestation.quote.substring(0, 50)}...`} mono />
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Tool Calls Section
 */
function ToolCallsSection({
  toolCalls,
  expanded,
  onToggle,
}: {
  toolCalls: ToolCall[]
  expanded: boolean
  onToggle: () => void
}) {
  const pendingCount = toolCalls.filter(tc => tc.status === 'pending' || tc.status === 'running').length
  const errorCount = toolCalls.filter(tc => tc.status === 'error').length

  return (
    <div className="border border-border/30 rounded-lg overflow-hidden bg-muted/20">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-medium text-muted-foreground hover:bg-muted/40 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          {expanded ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
          <Terminal className="h-3 w-3" />
          <span>Tool Calls ({toolCalls.length})</span>
        </span>
        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <Loader2 className="h-3 w-3 animate-spin text-yellow-500" />
          )}
          {errorCount > 0 && (
            <AlertCircle className="h-3 w-3 text-red-500" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-border/30 divide-y divide-border/20">
          {toolCalls.map((tc) => (
            <ToolCallItem key={tc.id} toolCall={tc} />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Individual Tool Call Item
 */
function ToolCallItem({ toolCall }: { toolCall: ToolCall }) {
  const [expanded, setExpanded] = useState(false)

  const StatusIcon = {
    pending: <Loader2 className="h-3 w-3 text-muted-foreground" />,
    running: <Loader2 className="h-3 w-3 animate-spin text-yellow-500" />,
    completed: <CheckCircle2 className="h-3 w-3 text-green-500" />,
    error: <AlertCircle className="h-3 w-3 text-red-500" />,
  }[toolCall.status]

  return (
    <div className="px-3 py-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 text-left"
      >
        {StatusIcon}
        <span className="text-[11px] font-mono font-medium text-foreground/90">
          {toolCall.tool}
        </span>
        {expanded ? (
          <ChevronDown className="h-3 w-3 text-muted-foreground ml-auto" />
        ) : (
          <ChevronRight className="h-3 w-3 text-muted-foreground ml-auto" />
        )}
      </button>

      {expanded && (
        <div className="mt-2 space-y-2">
          {/* Input */}
          <div>
            <p className="text-[9px] uppercase tracking-wide text-muted-foreground font-medium mb-1">Input</p>
            <pre className="text-[10px] font-mono bg-muted/50 p-2 rounded overflow-x-auto">
              {JSON.stringify(toolCall.input, null, 2)}
            </pre>
          </div>

          {/* Result */}
          {toolCall.result && (
            <div>
              <p className="text-[9px] uppercase tracking-wide text-muted-foreground font-medium mb-1">Result</p>
              <pre className={`text-[10px] font-mono p-2 rounded overflow-x-auto max-h-40 overflow-y-auto whitespace-pre-wrap ${
                toolCall.result.isError
                  ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                  : 'bg-muted/50'
              }`}>
                {toolCall.result.content}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Signature Proof Section
 */
function SignatureSection({
  signature,
  expanded,
  onToggle,
}: {
  signature: SignatureData
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <div className="border border-border/30 rounded-lg overflow-hidden bg-muted/20">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-medium text-muted-foreground hover:bg-muted/40 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          {expanded ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
          <FileText className="h-3 w-3" />
          <span>Signature Proof</span>
        </span>
        <span className="text-[10px] text-muted-foreground/60">
          {signature.algorithm?.toUpperCase() || 'ECDSA'}
        </span>
      </button>

      {expanded && (
        <div className="px-3 py-3 border-t border-border/30 space-y-2 text-[11px]">
          {signature.algorithm && (
            <DataRow label="Algorithm" value={signature.algorithm.toUpperCase()} />
          )}
          {signature.signingAddress && (
            <DataRow label="Signing Address" value={signature.signingAddress} mono truncate />
          )}
          {signature.messageHash && (
            <DataRow label="Message Hash" value={signature.messageHash} mono truncate />
          )}
          {signature.signature && (
            <DataRow label="Signature" value={signature.signature} mono truncate />
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Data row helper
 */
function DataRow({
  label,
  value,
  mono = false,
  truncate = false,
}: {
  label: string
  value: string
  mono?: boolean
  truncate?: boolean
}) {
  return (
    <div className="space-y-0.5">
      <p className="text-[9px] uppercase tracking-wide text-muted-foreground font-medium">{label}</p>
      <p className={`text-foreground/90 break-all ${mono ? 'font-mono' : ''} ${truncate ? 'truncate' : ''}`}>
        {value}
      </p>
    </div>
  )
}

/**
 * Format timestamp for display
 */
function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}
