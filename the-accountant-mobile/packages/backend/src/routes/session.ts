import { Router, Request, Response } from 'express'
import { prisma } from '../lib/db.js'
import { authenticateSession, AuthRequest } from '../middleware/auth.js'
import nacl from 'tweetnacl'
import { encodeBase64 } from 'tweetnacl-util'

const router = Router()

// Session expiration time (24 hours)
const SESSION_EXPIRY_MS = 24 * 60 * 60 * 1000

/**
 * POST /api/session/create
 * Create a new session with wallet-derived encryption keys
 */
router.post('/create', authenticateSession, async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user
    const { pcUrl, deviceInfo } = req.body

    // Get user's wallet
    const user = await prisma.user.findUnique({
      where: { userId }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Generate session encryption keypair
    // In production, this could be derived from TEE wallet signature
    const sessionKeyPair = nacl.box.keyPair()
    const sessionPubKey = encodeBase64(sessionKeyPair.publicKey)

    // Create session
    const expiresAt = new Date(Date.now() + SESSION_EXPIRY_MS)

    const session = await prisma.session.create({
      data: {
        userId,
        walletAddress: user.address,
        sessionPubKey,
        pcUrl,
        deviceInfo,
        status: 'pending',
        expiresAt
      }
    })

    // Generate connection URL
    const baseUrl = process.env.APP_URL || 'https://app.theaccountant.xyz'
    const connectionUrl = `${baseUrl}/connect?s=${session.id}&w=${user.address}`

    res.json({
      sessionId: session.id,
      walletAddress: user.address,
      sessionPubKey,
      connectionUrl,
      expiresAt: session.expiresAt,
      status: session.status
    })
  } catch (error) {
    console.error('[Session] Create error:', error)
    res.status(500).json({ error: 'Failed to create session' })
  }
})

/**
 * POST /api/session/connect
 * Connect to an existing session (e.g., from another device)
 */
router.post('/connect', authenticateSession, async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user
    const { sessionId, signature } = req.body

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' })
    }

    // Find the session
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { user: true }
    })

    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }

    // Verify the user owns this session
    if (session.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized for this session' })
    }

    // Check if session is expired
    if (new Date() > session.expiresAt) {
      await prisma.session.update({
        where: { id: sessionId },
        data: { status: 'expired' }
      })
      return res.status(410).json({ error: 'Session has expired' })
    }

    // Update session status
    const updatedSession = await prisma.session.update({
      where: { id: sessionId },
      data: {
        status: 'connected',
        lastActive: new Date()
      }
    })

    res.json({
      sessionId: updatedSession.id,
      walletAddress: updatedSession.walletAddress,
      sessionPubKey: updatedSession.sessionPubKey,
      pcUrl: updatedSession.pcUrl,
      status: updatedSession.status,
      expiresAt: updatedSession.expiresAt
    })
  } catch (error) {
    console.error('[Session] Connect error:', error)
    res.status(500).json({ error: 'Failed to connect to session' })
  }
})

/**
 * GET /api/session/:id
 * Get session details
 */
router.get('/:id', authenticateSession, async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user
    const { id } = req.params

    const session = await prisma.session.findUnique({
      where: { id }
    })

    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }

    // Verify ownership
    if (session.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized' })
    }

    res.json({
      sessionId: session.id,
      walletAddress: session.walletAddress,
      sessionPubKey: session.sessionPubKey,
      pcUrl: session.pcUrl,
      status: session.status,
      deviceInfo: session.deviceInfo,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      lastActive: session.lastActive
    })
  } catch (error) {
    console.error('[Session] Get error:', error)
    res.status(500).json({ error: 'Failed to get session' })
  }
})

/**
 * GET /api/session/:id/link
 * Generate a shareable connection link
 */
router.get('/:id/link', authenticateSession, async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user
    const { id } = req.params

    const session = await prisma.session.findUnique({
      where: { id }
    })

    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }

    if (session.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized' })
    }

    if (session.status === 'expired' || new Date() > session.expiresAt) {
      return res.status(410).json({ error: 'Session has expired' })
    }

    // Generate connection URL
    const baseUrl = process.env.APP_URL || 'https://app.theaccountant.xyz'
    const connectionUrl = `${baseUrl}/connect?s=${session.id}&w=${session.walletAddress}`

    res.json({
      connectionUrl,
      sessionId: session.id,
      expiresAt: session.expiresAt
    })
  } catch (error) {
    console.error('[Session] Get link error:', error)
    res.status(500).json({ error: 'Failed to generate link' })
  }
})

/**
 * POST /api/session/:id/end
 * End a session
 */
router.post('/:id/end', authenticateSession, async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user
    const { id } = req.params

    const session = await prisma.session.findUnique({
      where: { id }
    })

    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }

    if (session.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized' })
    }

    // Update session status
    await prisma.session.update({
      where: { id },
      data: {
        status: 'disconnected',
        socketId: null,
        lastActive: new Date()
      }
    })

    res.json({ success: true, message: 'Session ended' })
  } catch (error) {
    console.error('[Session] End error:', error)
    res.status(500).json({ error: 'Failed to end session' })
  }
})

/**
 * GET /api/session/list
 * List all sessions for the current user
 */
router.get('/', authenticateSession, async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user
    const { status, limit = 10, offset = 0 } = req.query

    const where: any = { userId }
    if (status) {
      where.status = status
    }

    const [sessions, total] = await Promise.all([
      prisma.session.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: Number(offset),
        select: {
          id: true,
          walletAddress: true,
          pcUrl: true,
          status: true,
          deviceInfo: true,
          createdAt: true,
          expiresAt: true,
          lastActive: true
        }
      }),
      prisma.session.count({ where })
    ])

    res.json({
      sessions,
      total,
      limit: Number(limit),
      offset: Number(offset)
    })
  } catch (error) {
    console.error('[Session] List error:', error)
    res.status(500).json({ error: 'Failed to list sessions' })
  }
})

/**
 * DELETE /api/session/:id
 * Delete a session
 */
router.delete('/:id', authenticateSession, async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user
    const { id } = req.params

    const session = await prisma.session.findUnique({
      where: { id }
    })

    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }

    if (session.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized' })
    }

    await prisma.session.delete({
      where: { id }
    })

    res.json({ success: true, message: 'Session deleted' })
  } catch (error) {
    console.error('[Session] Delete error:', error)
    res.status(500).json({ error: 'Failed to delete session' })
  }
})

export default router
