/**
 * Retry Utilities for API Calls
 *
 * Provides exponential backoff retry logic for network requests
 */

export interface RetryConfig {
  maxAttempts?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
  retryOn?: (error: any) => boolean;
}

const DEFAULT_RETRY_CONFIG: Required<RetryConfig> = {
  maxAttempts: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffFactor: 2,
  retryOn: (error) => {
    // Retry on network errors or 5xx server errors
    if (error?.code === 'NETWORK_ERROR') return true;
    if (error?.details?.statusCode >= 500) return true;
    return false;
  },
};

/**
 * Sleep utility
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calculate delay with exponential backoff
 */
function calculateDelay(
  attempt: number,
  initialDelay: number,
  backoffFactor: number,
  maxDelay: number
): number {
  const delay = initialDelay * Math.pow(backoffFactor, attempt - 1);
  return Math.min(delay, maxDelay);
}

/**
 * Retry a function with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> {
  const {
    maxAttempts,
    initialDelay,
    maxDelay,
    backoffFactor,
    retryOn,
  } = { ...DEFAULT_RETRY_CONFIG, ...config };

  let lastError: any;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // Check if we should retry
      const shouldRetry = retryOn(error);
      const isLastAttempt = attempt === maxAttempts;

      if (!shouldRetry || isLastAttempt) {
        throw error;
      }

      // Calculate delay and wait
      const delay = calculateDelay(attempt, initialDelay, backoffFactor, maxDelay);

      console.log(
        `[Retry] Attempt ${attempt}/${maxAttempts} failed. Retrying in ${delay}ms...`,
        error
      );

      await sleep(delay);
    }
  }

  // Should never reach here, but TypeScript needs it
  throw lastError;
}

/**
 * Create a retry wrapper for API methods
 */
export function createRetryWrapper(config: RetryConfig = {}) {
  return <T>(fn: () => Promise<T>): Promise<T> => {
    return withRetry(fn, config);
  };
}

/**
 * Retry configuration presets
 */
export const RetryPresets = {
  /**
   * Quick retry for low-latency operations
   */
  quick: {
    maxAttempts: 2,
    initialDelay: 500,
    maxDelay: 2000,
    backoffFactor: 1.5,
  } as RetryConfig,

  /**
   * Standard retry for most API calls
   */
  standard: {
    maxAttempts: 3,
    initialDelay: 1000,
    maxDelay: 10000,
    backoffFactor: 2,
  } as RetryConfig,

  /**
   * Aggressive retry for critical operations
   */
  aggressive: {
    maxAttempts: 5,
    initialDelay: 1000,
    maxDelay: 30000,
    backoffFactor: 2,
  } as RetryConfig,

  /**
   * No retry (pass-through)
   */
  none: {
    maxAttempts: 1,
  } as RetryConfig,
};
