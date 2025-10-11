import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcrypt';
import { generateSessionToken, refreshSessionToken } from '../middleware/auth.js';
import { prisma } from '../lib/db.js';
import { authRateLimit } from '../middleware/rate-limit.js';
import { createWallet } from '../lib/wallet.js';

const router = Router();

// Validation schemas
const loginSchema = z.object({
  userId: z.string().min(3).max(50),
});

const refreshSchema = z.object({
  token: z.string(),
});

const signupSchema = z.object({
  email: z.string().email(),
  userId: z.string().min(3).max(50),
  password: z.string().min(8).max(100),
});

const passwordLoginSchema = z.object({
  userId: z.string().min(3).max(50),
  password: z.string().min(1),
});

/**
 * POST /auth/session - Create new session for user
 * Rate limit: 5 requests per 15 minutes
 */
router.post('/session', authRateLimit, async (req, res) => {
  try {
    const { userId } = loginSchema.parse(req.body);

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { userId },
      select: { userId: true, email: true, address: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate session token
    const sessionToken = generateSessionToken(userId);

    console.log(`✅ [Auth] Session created for user: ${userId}`);

    return res.status(200).json({
      sessionToken,
      user: {
        userId: user.userId,
        email: user.email,
        address: user.address
      },
      expiresIn: '15m'
    });
  } catch (error) {
    console.error('Session creation error:', error);

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors
      });
    }

    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /auth/refresh - Refresh session token
 * Rate limit: 5 requests per 15 minutes
 */
router.post('/refresh', authRateLimit, async (req, res) => {
  try {
    const { token } = refreshSchema.parse(req.body);

    const newToken = refreshSessionToken(token);

    console.log(`✅ [Auth] Session refreshed`);

    return res.status(200).json({
      sessionToken: newToken,
      expiresIn: '15m'
    });
  } catch (error) {
    console.error('Token refresh error:', error);

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors
      });
    }

    return res.status(401).json({
      error: 'Token refresh failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /auth/signup - Register new user with username/password
 * Rate limit: 5 requests per 15 minutes
 */
router.post('/signup', authRateLimit, async (req, res) => {
  try {
    const { email, userId, password } = signupSchema.parse(req.body);

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { userId }]
      }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists',
        message: existingUser.email === email ? 'Email already registered' : 'User ID already taken'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create wallet for user (deterministic from userId)
    const wallet = await createWallet(userId);

    // Create user in database
    const user = await prisma.user.create({
      data: {
        email,
        userId,
        passwordHash,
        address: wallet.address,
        pubKeyHex: wallet.publicKey,
      },
      select: {
        userId: true,
        email: true,
        address: true,
        createdAt: true
      }
    });

    // Generate session token
    const sessionToken = generateSessionToken(userId);

    console.log(`✅ [Auth] User registered with password: ${userId}`);

    return res.status(201).json({
      sessionToken,
      user: {
        userId: user.userId,
        email: user.email,
        address: user.address
      },
      expiresIn: '15m'
    });
  } catch (error) {
    console.error('Signup error:', error);

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors
      });
    }

    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /auth/login - Login with username/password
 * Rate limit: 5 requests per 15 minutes
 */
router.post('/login', authRateLimit, async (req, res) => {
  try {
    const { userId, password } = passwordLoginSchema.parse(req.body);

    // Find user
    const user = await prisma.user.findUnique({
      where: { userId },
      select: {
        userId: true,
        email: true,
        address: true,
        passwordHash: true
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if user has password set (might be passkey-only user)
    if (!user.passwordHash) {
      return res.status(401).json({
        error: 'Password not set',
        message: 'This account uses passkey authentication only'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate session token
    const sessionToken = generateSessionToken(userId);

    console.log(`✅ [Auth] User logged in with password: ${userId}`);

    return res.status(200).json({
      sessionToken,
      user: {
        userId: user.userId,
        email: user.email,
        address: user.address
      },
      expiresIn: '15m'
    });
  } catch (error) {
    console.error('Login error:', error);

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors
      });
    }

    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
