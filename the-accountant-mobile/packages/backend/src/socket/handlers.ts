import { Socket } from 'socket.io'
import { query, type Options, type SDKMessage, type SDKResultMessage, type SDKAssistantMessage } from '@anthropic-ai/claude-agent-sdk'

interface ChatMessageData {
  message: string
  pcUrl?: string
  username?: string
  password?: string
  model?: string
  history?: Array<{ role: string; content: string }>
  workingDirectory?: string
  permissionMode?: 'acceptEdits' | 'bypassPermissions' | 'default'
}

interface StreamRequestData {
  prompt: string
  options?: Partial<Options>
}

// Helper to check message type
function isAssistantMessage(msg: SDKMessage): msg is SDKAssistantMessage {
  return (msg as any).type === 'assistant'
}

function isResultMessage(msg: SDKMessage): msg is SDKResultMessage {
  return (msg as any).type === 'result'
}

/**
 * Handle chat messages using Claude Agent SDK with Redpill backend
 *
 * Environment variables should be set:
 * - ANTHROPIC_AUTH_TOKEN: Redpill API key
 * - ANTHROPIC_BASE_URL: https://api.redpill.ai
 * - ANTHROPIC_MODEL: openai/gpt-oss-120b (or other Redpill model)
 */
export async function handleChatMessage(socket: Socket, data: ChatMessageData): Promise<void> {
  const { message, permissionMode = 'default', workingDirectory } = data

  console.log(`[Chat] User ${socket.data.userId} sent: ${message.substring(0, 100)}...`)

  // Build options for Claude Agent SDK
  const options: Options = {
    // Tools for PC control
    allowedTools: [
      'Read',      // Read files
      'Edit',      // Edit files
      'Write',     // Write files
      'Glob',      // Find files
      'Grep',      // Search content
      'Bash',      // Execute commands
    ],
    permissionMode,
    maxTurns: 10,
    // Working directory is passed via cwd if supported
    ...(workingDirectory && { cwd: workingDirectory }),
  }

  try {
    // Stream responses using Claude Agent SDK
    // Note: Environment variables handle Redpill routing:
    // ANTHROPIC_BASE_URL=https://api.redpill.ai
    // ANTHROPIC_AUTH_TOKEN=<redpill-api-key>

    for await (const agentMessage of query({
      prompt: message,
      options
    })) {
      // Handle different message types based on type field
      const msgType = (agentMessage as any).type

      if (msgType === 'assistant') {
        const content = (agentMessage as any).content

        if (Array.isArray(content)) {
          for (const block of content) {
            if (block.type === 'text' && block.text) {
              // Text content from assistant
              socket.emit('chat:delta', {
                type: 'text',
                content: block.text
              })
            } else if (block.type === 'tool_use' && block.name) {
              // Tool being called
              socket.emit('chat:tool_call', {
                tool: block.name,
                input: block.input,
                id: block.id
              })
            }
          }
        } else if (typeof content === 'string') {
          socket.emit('chat:delta', {
            type: 'text',
            content
          })
        }
      } else if (msgType === 'result') {
        const result = agentMessage as any

        if (result.subtype === 'success') {
          socket.emit('chat:complete', {
            success: true,
            result: result.result
          })
        } else if (result.subtype === 'error') {
          socket.emit('chat:error', {
            error: result.error || 'Agent execution failed'
          })
        }
      } else if (msgType === 'tool_result') {
        // Tool execution result
        socket.emit('chat:tool_result', {
          tool: (agentMessage as any).tool_name,
          result: (agentMessage as any).result,
          isError: (agentMessage as any).is_error
        })
      } else if (msgType === 'system') {
        // System messages (init, completion, etc.)
        socket.emit('chat:system', {
          subtype: (agentMessage as any).subtype,
          data: agentMessage
        })
      }
    }

    // Fetch attestation data from Redpill (if available)
    try {
      const attestationResponse = await fetch(
        `https://api.redpill.ai/v1/attestation/report?model=${process.env.ANTHROPIC_MODEL || 'openai/gpt-oss-120b'}`
      )

      if (attestationResponse.ok) {
        const attestationData = await attestationResponse.json()
        socket.emit('chat:attestation', {
          type: 'attestation',
          data: attestationData,
          teeType: attestationData.attestation?.type || 'Intel TDX + Nvidia GPU TEE'
        })
      }
    } catch (attestError) {
      // Attestation is optional, don't fail if unavailable
      console.warn('[Chat] Could not fetch attestation:', attestError)
    }

  } catch (error) {
    console.error('[Chat] Agent execution error:', error)
    socket.emit('chat:error', {
      error: error instanceof Error ? error.message : String(error)
    })
  }
}

/**
 * Handle raw streaming requests with custom options
 */
export async function handleStreamRequest(socket: Socket, data: StreamRequestData): Promise<void> {
  const { prompt, options: customOptions } = data

  console.log(`[Stream] User ${socket.data.userId} streaming: ${prompt.substring(0, 50)}...`)

  // Merge default options with custom options
  const options: Options = {
    allowedTools: ['Read', 'Edit', 'Glob', 'Grep'],
    permissionMode: 'default',
    maxTurns: 5,
    ...customOptions
  }

  try {
    for await (const message of query({ prompt, options })) {
      // Forward all messages to client
      socket.emit('stream:message', message)
    }

    socket.emit('stream:complete')
  } catch (error) {
    console.error('[Stream] Error:', error)
    socket.emit('stream:error', {
      error: error instanceof Error ? error.message : String(error)
    })
  }
}

/**
 * Custom MCP tool for PC sandbox control
 * This can be registered with the Agent SDK for remote PC operations
 */
export function createPCControlTools(pcUrl: string, credentials?: { username: string; password: string }) {
  const authHeader = credentials
    ? `Basic ${Buffer.from(`${credentials.username}:${credentials.password}`).toString('base64')}`
    : undefined

  return {
    async shellExec(command: string, timeout = 30): Promise<{ output: string; exitCode: number }> {
      const response = await fetch(`${pcUrl}/v1/shell_exec`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader && { Authorization: authHeader })
        },
        body: JSON.stringify({ command, timeout })
      })
      return response.json()
    },

    async fileRead(path: string): Promise<{ content: string }> {
      const response = await fetch(`${pcUrl}/v1/file_read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader && { Authorization: authHeader })
        },
        body: JSON.stringify({ path })
      })
      return response.json()
    },

    async fileWrite(path: string, content: string): Promise<{ success: boolean }> {
      const response = await fetch(`${pcUrl}/v1/file_write`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader && { Authorization: authHeader })
        },
        body: JSON.stringify({ path, content })
      })
      return response.json()
    }
  }
}
