import { Server as SocketIOServer, Socket } from 'socket.io'
import { Server as HttpServer } from 'http'
import jwt from 'jsonwebtoken'
import { prisma } from '../lib/db.js'
import { createWallet } from '../lib/wallet.js'
import { verifyMessage } from 'viem'
import { handleChatMessage, handleStreamRequest } from './handlers.js'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this'

interface SocketData {
  userId: string
  walletAddress: string
  sessionId?: string
}

interface JWTPayload {
  userId: string
  email?: string
  iat?: number
  exp?: number
}

export function initializeSocket(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    path: '/v1/socket',
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000
  })

  // JWT + Wallet Signature double-auth middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token as string
      const signature = socket.handshake.auth.signature as string
      const challenge = socket.handshake.auth.challenge as string

      if (!token) {
        return next(new Error('Authentication required: No token provided'))
      }

      // 1. Verify JWT token
      let decoded: JWTPayload
      try {
        decoded = jwt.verify(token, JWT_SECRET) as JWTPayload
      } catch (err) {
        return next(new Error('Invalid or expired token'))
      }

      const { userId } = decoded

      // Get user from database
      const user = await prisma.user.findUnique({
        where: { userId }
      })

      if (!user) {
        return next(new Error('User not found'))
      }

      // 2. Optionally verify wallet signature (if provided)
      // This proves ownership of the TEE-derived key
      if (signature && challenge) {
        try {
          const isValid = await verifyMessage({
            address: user.address as `0x${string}`,
            message: challenge,
            signature: signature as `0x${string}`
          })

          if (!isValid) {
            return next(new Error('Invalid wallet signature'))
          }
        } catch (err) {
          console.warn('Signature verification failed:', err)
          // Allow connection without signature for backward compatibility
        }
      }

      // Attach user data to socket
      socket.data.userId = userId
      socket.data.walletAddress = user.address

      console.log(`[Socket] User ${userId} authenticated, address: ${user.address}`)
      next()
    } catch (error) {
      console.error('[Socket] Auth error:', error)
      next(new Error('Authentication failed'))
    }
  })

  io.on('connection', async (socket: Socket) => {
    const { userId, walletAddress } = socket.data as SocketData

    console.log(`[Socket] User ${userId} connected (${socket.id})`)

    // Join user's private room for targeted messages
    socket.join(`user:${userId}`)

    // Handle chat messages (Claude Agent SDK via Redpill)
    socket.on('chat:message', async (data) => {
      try {
        await handleChatMessage(socket, data)
      } catch (error) {
        console.error('[Socket] Chat message error:', error)
        socket.emit('chat:error', { error: String(error) })
      }
    })

    // Handle streaming requests
    socket.on('chat:stream', async (data) => {
      try {
        await handleStreamRequest(socket, data)
      } catch (error) {
        console.error('[Socket] Stream request error:', error)
        socket.emit('chat:error', { error: String(error) })
      }
    })

    // Handle session creation
    socket.on('session:create', async (data: { pcUrl?: string; deviceInfo?: string }) => {
      try {
        // Create or update session
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

        const session = await prisma.session.create({
          data: {
            userId,
            walletAddress,
            sessionPubKey: '', // Will be set during E2E key exchange
            pcUrl: data.pcUrl,
            deviceInfo: data.deviceInfo,
            socketId: socket.id,
            status: 'connected',
            expiresAt
          }
        })

        socket.data.sessionId = session.id
        socket.emit('session:created', {
          sessionId: session.id,
          expiresAt: session.expiresAt
        })

        console.log(`[Socket] Session ${session.id} created for user ${userId}`)
      } catch (error) {
        console.error('[Socket] Session create error:', error)
        socket.emit('session:error', { error: String(error) })
      }
    })

    // Handle session join (for shared sessions)
    socket.on('session:join', async (data: { sessionId: string }) => {
      try {
        const session = await prisma.session.findUnique({
          where: { id: data.sessionId }
        })

        if (!session) {
          socket.emit('session:error', { error: 'Session not found' })
          return
        }

        if (session.userId !== userId) {
          socket.emit('session:error', { error: 'Not authorized for this session' })
          return
        }

        if (session.status === 'expired' || new Date() > session.expiresAt) {
          socket.emit('session:error', { error: 'Session has expired' })
          return
        }

        // Update session with new socket
        await prisma.session.update({
          where: { id: data.sessionId },
          data: {
            socketId: socket.id,
            status: 'connected',
            lastActive: new Date()
          }
        })

        socket.data.sessionId = data.sessionId
        socket.join(`session:${data.sessionId}`)
        socket.emit('session:joined', { sessionId: data.sessionId })

        console.log(`[Socket] User ${userId} joined session ${data.sessionId}`)
      } catch (error) {
        console.error('[Socket] Session join error:', error)
        socket.emit('session:error', { error: String(error) })
      }
    })

    // Handle disconnect
    socket.on('disconnect', async (reason) => {
      console.log(`[Socket] User ${userId} disconnected: ${reason}`)

      // Update session status if exists
      if (socket.data.sessionId) {
        try {
          await prisma.session.update({
            where: { id: socket.data.sessionId },
            data: {
              status: 'disconnected',
              socketId: null,
              lastActive: new Date()
            }
          })
        } catch (error) {
          console.error('[Socket] Failed to update session on disconnect:', error)
        }
      }
    })

    // Handle errors
    socket.on('error', (error) => {
      console.error(`[Socket] Error for user ${userId}:`, error)
    })
  })

  return io
}

export type { SocketIOServer, Socket, SocketData }
