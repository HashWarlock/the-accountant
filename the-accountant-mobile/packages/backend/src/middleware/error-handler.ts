/**
 * Standardized Error Handling Middleware
 *
 * Provides consistent error responses across all API endpoints
 */

import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

/**
 * Standard API Error Response
 */
export interface ApiErrorResponse {
  error: string;
  message?: string;
  details?: any;
  code?: string;
  statusCode: number;
  timestamp: string;
  path: string;
}

/**
 * Custom API Error class
 */
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: any): ApiError {
    return new ApiError(400, message, 'BAD_REQUEST', details);
  }

  static unauthorized(message: string = 'Unauthorized'): ApiError {
    return new ApiError(401, message, 'UNAUTHORIZED');
  }

  static forbidden(message: string = 'Forbidden'): ApiError {
    return new ApiError(403, message, 'FORBIDDEN');
  }

  static notFound(resource: string = 'Resource'): ApiError {
    return new ApiError(404, `${resource} not found`, 'NOT_FOUND');
  }

  static conflict(message: string, details?: any): ApiError {
    return new ApiError(409, message, 'CONFLICT', details);
  }

  static tooManyRequests(message: string = 'Too many requests'): ApiError {
    return new ApiError(429, message, 'TOO_MANY_REQUESTS');
  }

  static internal(message: string = 'Internal server error'): ApiError {
    return new ApiError(500, message, 'INTERNAL_ERROR');
  }

  static serviceUnavailable(message: string = 'Service unavailable'): ApiError {
    return new ApiError(503, message, 'SERVICE_UNAVAILABLE');
  }
}

/**
 * Format error response consistently
 */
function formatErrorResponse(
  statusCode: number,
  error: string,
  req: Request,
  message?: string,
  code?: string,
  details?: any
): ApiErrorResponse {
  return {
    error,
    message,
    code,
    details,
    statusCode,
    timestamp: new Date().toISOString(),
    path: req.path,
  };
}

/**
 * Global error handling middleware
 * Should be registered last in middleware chain
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Log error
  console.error('❌ [Error Handler]', {
    name: err.name,
    message: err.message,
    path: req.path,
    method: req.method,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const response = formatErrorResponse(
      400,
      'Validation error',
      req,
      'Request validation failed',
      'VALIDATION_ERROR',
      err.errors.map(e => ({
        field: e.path.join('.'),
        message: e.message,
        code: e.code,
      }))
    );
    return res.status(400).json(response);
  }

  // Handle custom API errors
  if (err instanceof ApiError) {
    const response = formatErrorResponse(
      err.statusCode,
      err.message,
      req,
      undefined,
      err.code,
      err.details
    );
    return res.status(err.statusCode).json(response);
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    const response = formatErrorResponse(
      401,
      'Invalid token',
      req,
      err.message,
      'INVALID_TOKEN'
    );
    return res.status(401).json(response);
  }

  if (err.name === 'TokenExpiredError') {
    const response = formatErrorResponse(
      401,
      'Token expired',
      req,
      err.message,
      'TOKEN_EXPIRED'
    );
    return res.status(401).json(response);
  }

  // Handle Prisma errors
  if (err.name === 'PrismaClientKnownRequestError') {
    const prismaError = err as any;
    if (prismaError.code === 'P2002') {
      // Unique constraint violation
      const response = formatErrorResponse(
        409,
        'Resource already exists',
        req,
        'A resource with this identifier already exists',
        'DUPLICATE_RESOURCE',
        { fields: prismaError.meta?.target }
      );
      return res.status(409).json(response);
    }
    if (prismaError.code === 'P2025') {
      // Record not found
      const response = formatErrorResponse(
        404,
        'Resource not found',
        req,
        undefined,
        'NOT_FOUND'
      );
      return res.status(404).json(response);
    }
  }

  // Handle TEE-specific errors
  if (err.message.includes('TEE not available')) {
    const response = formatErrorResponse(
      503,
      'Service unavailable',
      req,
      'TEE service is currently unavailable',
      'TEE_UNAVAILABLE'
    );
    return res.status(503).json(response);
  }

  // Handle network/timeout errors
  if (err.message.includes('timeout') || err.message.includes('ETIMEDOUT')) {
    const response = formatErrorResponse(
      504,
      'Gateway timeout',
      req,
      'Request timed out',
      'TIMEOUT'
    );
    return res.status(504).json(response);
  }

  // Default to 500 internal server error
  const response = formatErrorResponse(
    500,
    'Internal server error',
    req,
    process.env.NODE_ENV === 'development' ? err.message : undefined,
    'INTERNAL_ERROR'
  );
  res.status(500).json(response);
}

/**
 * Async error wrapper
 * Wraps async route handlers to catch errors and pass to error middleware
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(req: Request, res: Response) {
  const response = formatErrorResponse(
    404,
    'Not Found',
    req,
    `Route ${req.method} ${req.path} not found`,
    'ROUTE_NOT_FOUND'
  );
  res.status(404).json(response);
}
