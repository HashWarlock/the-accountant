/**
 * Rate Limiting Middleware
 *
 * Provides endpoint-specific rate limiting with different strategies
 */

import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';

/**
 * Rate limit error handler
 */
const rateLimitHandler = (req: Request, res: Response) => {
  console.warn(`⚠️ [Rate Limit] Exceeded for IP: ${req.ip} on ${req.path}`);

  res.status(429).json({
    error: 'Too many requests',
    message: 'Rate limit exceeded. Please try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
    statusCode: 429,
    timestamp: new Date().toISOString(),
    path: req.path,
  });
};

/**
 * Global API rate limiter
 * 100 requests per 15 minutes per IP
 */
export const globalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: rateLimitHandler,
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/api/health';
  },
});

/**
 * Strict rate limiter for authentication endpoints
 * 5 requests per 15 minutes per IP
 *
 * Use for: /api/wallet/signup, /api/auth/session
 */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: 'Too many authentication attempts from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  keyGenerator: (req) => {
    // Rate limit by IP and user agent combination for auth endpoints
    return `${req.ip}-${req.get('user-agent')}`;
  },
});

/**
 * Signup-specific rate limiter
 * 3 signups per hour per IP
 *
 * Use for: /api/wallet/signup
 */
export const signupRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  message: 'Too many signup attempts from this IP, please try again in an hour.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

/**
 * Admin endpoint rate limiter
 * 20 requests per 15 minutes per IP
 *
 * Use for: /api/admin/*
 */
export const adminRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: 'Too many admin requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

/**
 * Signing rate limiter
 * 30 requests per 15 minutes per IP
 *
 * Use for: /api/wallet/sign
 */
export const signingRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: 'Too many signing requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

/**
 * Verification rate limiter
 * 50 requests per 15 minutes per IP
 *
 * Use for: /api/wallet/verify, /api/verify
 */
export const verificationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  message: 'Too many verification requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

/**
 * Audit log rate limiter
 * 30 requests per 15 minutes per IP
 *
 * Use for: /api/audit/*
 */
export const auditRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: 'Too many audit log requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

/**
 * Create custom rate limiter with specific options
 */
export function createRateLimit(options: {
  windowMs: number;
  max: number;
  message?: string;
}) {
  return rateLimit({
    ...options,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
  });
}
