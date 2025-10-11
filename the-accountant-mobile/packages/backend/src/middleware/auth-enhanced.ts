/**
 * Enhanced Authentication Middleware
 *
 * Adds admin authentication and role-based access control
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from './error-handler.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'admin-secret-key-change-in-production';
const JWT_EXPIRY = '15m'; // 15 minutes

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    sessionId: string;
    role: UserRole;
  };
}

/**
 * Generate JWT session token with role
 */
export function generateSessionToken(userId: string, role: UserRole = UserRole.USER): string {
  const sessionId = crypto.randomUUID();

  return jwt.sign(
    { userId, sessionId, role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );
}

/**
 * Generate admin session token
 */
export function generateAdminToken(adminId: string = 'admin'): string {
  const sessionId = crypto.randomUUID();

  return jwt.sign(
    { userId: adminId, sessionId, role: UserRole.ADMIN },
    JWT_SECRET,
    { expiresIn: '1h' } // Longer expiry for admin sessions
  );
}

/**
 * Verify JWT session token
 */
export function verifySessionToken(token: string): {
  userId: string;
  sessionId: string;
  role: UserRole;
} {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      sessionId: string;
      role?: UserRole;
    };

    return {
      userId: decoded.userId,
      sessionId: decoded.sessionId,
      role: decoded.role || UserRole.USER, // Default to USER for backward compatibility
    };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw ApiError.unauthorized('Session expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw ApiError.unauthorized('Invalid session token');
    }
    throw ApiError.unauthorized('Authentication failed');
  }
}

/**
 * Authentication middleware
 * Verifies JWT token and attaches user context to request
 */
export async function authenticateSession(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('No session token provided');
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const decoded = verifySessionToken(token);

    // Attach user context to request
    req.user = {
      userId: decoded.userId,
      sessionId: decoded.sessionId,
      role: decoded.role,
    };

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Admin authentication middleware
 * Requires both JWT token and admin role
 */
export async function authenticateAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    // First, authenticate the session
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('No admin token provided');
    }

    const token = authHeader.substring(7);
    const decoded = verifySessionToken(token);

    // Check if user has admin role
    if (decoded.role !== UserRole.ADMIN) {
      throw ApiError.forbidden('Admin access required');
    }

    // Attach admin context to request
    req.user = {
      userId: decoded.userId,
      sessionId: decoded.sessionId,
      role: UserRole.ADMIN,
    };

    console.log(`🔒 [Admin Auth] Admin access granted: ${decoded.userId}`);
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Admin secret key authentication
 * Alternative admin auth using a secret key in header
 */
export async function authenticateAdminSecret(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const adminSecret = req.headers['x-admin-secret'] as string;

    if (!adminSecret) {
      throw ApiError.unauthorized('Admin secret required');
    }

    if (adminSecret !== ADMIN_SECRET) {
      console.warn(`⚠️ [Admin Auth] Invalid admin secret attempt from IP: ${req.ip}`);
      throw ApiError.forbidden('Invalid admin secret');
    }

    // Create admin context
    req.user = {
      userId: 'admin',
      sessionId: crypto.randomUUID(),
      role: UserRole.ADMIN,
    };

    console.log(`🔒 [Admin Auth] Admin access via secret key from IP: ${req.ip}`);
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Flexible admin authentication
 * Accepts either JWT with admin role OR admin secret key
 */
export async function authenticateAdminFlexible(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  const adminSecret = req.headers['x-admin-secret'] as string;

  // Try JWT authentication first
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.substring(7);
      const decoded = verifySessionToken(token);

      if (decoded.role === UserRole.ADMIN) {
        req.user = {
          userId: decoded.userId,
          sessionId: decoded.sessionId,
          role: UserRole.ADMIN,
        };
        console.log(`🔒 [Admin Auth] JWT admin access: ${decoded.userId}`);
        return next();
      }
    } catch (error) {
      // Fall through to try admin secret
    }
  }

  // Try admin secret authentication
  if (adminSecret) {
    if (adminSecret === ADMIN_SECRET) {
      req.user = {
        userId: 'admin',
        sessionId: crypto.randomUUID(),
        role: UserRole.ADMIN,
      };
      console.log(`🔒 [Admin Auth] Secret key access from IP: ${req.ip}`);
      return next();
    } else {
      console.warn(`⚠️ [Admin Auth] Invalid secret from IP: ${req.ip}`);
    }
  }

  // Neither authentication method succeeded
  throw ApiError.forbidden('Admin authentication required');
}

/**
 * Role-based access control middleware factory
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw ApiError.unauthorized('Authentication required');
      }

      if (!allowedRoles.includes(req.user.role)) {
        throw ApiError.forbidden(`Role ${req.user.role} not authorized for this resource`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Refresh session token
 */
export function refreshSessionToken(oldToken: string): string {
  try {
    const decoded = verifySessionToken(oldToken);
    return generateSessionToken(decoded.userId, decoded.role);
  } catch (error) {
    throw ApiError.unauthorized('Cannot refresh expired or invalid token');
  }
}

/**
 * Check if request is from admin
 */
export function isAdmin(req: AuthRequest): boolean {
  return req.user?.role === UserRole.ADMIN;
}

/**
 * Get current user ID from request
 */
export function getCurrentUserId(req: AuthRequest): string {
  if (!req.user) {
    throw ApiError.unauthorized('User not authenticated');
  }
  return req.user.userId;
}

/**
 * Middleware to log authentication attempts
 */
export function logAuthAttempt(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const adminSecret = req.headers['x-admin-secret'];

  if (authHeader || adminSecret) {
    console.log(`🔐 [Auth] Attempt on ${req.method} ${req.path} from IP: ${req.ip}`);
  }

  next();
}
