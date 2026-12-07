/**
 * Rate Limiting Middleware
 *
 * Implements sliding window rate limiting for API routes.
 * Provides different limits for authenticated (100/min) and unauthenticated (20/min) requests.
 *
 * Requirements Reference:
 * - 9.4: THE system SHALL implement rate limiting: 100 requests per minute for authenticated users,
 *        20 requests per minute for unauthenticated endpoints.
 * - 9.5: IF a request exceeds rate limits, THEN THE system SHALL return 429 status with a Retry-After header.
 * - 9.2: THE system SHALL return consistent JSON response format.
 *
 * Note: This is an in-memory implementation suitable for single-instance deployments.
 * For production scale, consider using Redis or Upstash Rate Limit.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

/**
 * API Response type following the design document format
 */
interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/**
 * Rate limit options configuration
 */
export interface RateLimitOptions {
  /** Maximum requests per window for authenticated users (default: 100) */
  authenticatedLimit?: number;
  /** Maximum requests per window for unauthenticated users (default: 20) */
  unauthenticatedLimit?: number;
  /** Time window in milliseconds (default: 60000 = 1 minute) */
  windowMs?: number;
  /** Custom key generator function (optional) */
  keyGenerator?: (request: NextRequest, userId?: string) => string;
  /** Skip rate limiting for certain requests (optional) */
  skip?: (request: NextRequest) => boolean;
}

/**
 * Rate limit entry tracking requests for a key
 */
interface RateLimitEntry {
  /** Array of request timestamps within the current window */
  timestamps: number[];
  /** When this entry was last accessed (for cleanup) */
  lastAccess: number;
}

/**
 * Rate limit result returned by the limiter
 */
export interface RateLimitResult {
  /** Whether the request is allowed */
  allowed: boolean;
  /** Maximum requests allowed in the window */
  limit: number;
  /** Remaining requests in the current window */
  remaining: number;
  /** Unix timestamp (seconds) when the rate limit resets */
  resetTime: number;
  /** Seconds until the rate limit resets */
  retryAfter: number;
}

/**
 * Default rate limit values per requirements
 */
const DEFAULT_AUTHENTICATED_LIMIT = 100;
const DEFAULT_UNAUTHENTICATED_LIMIT = 20;
const DEFAULT_WINDOW_MS = 60000; // 1 minute

/**
 * Cleanup interval for stale entries (5 minutes)
 */
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Maximum age for entries before cleanup (10 minutes)
 */
const MAX_ENTRY_AGE_MS = 10 * 60 * 1000;

/**
 * In-memory store for rate limit tracking
 * Key format: "ip:{ipAddress}" or "user:{userId}"
 */
const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * Last cleanup timestamp
 */
let lastCleanup = Date.now();

/**
 * Cleanup stale entries from the rate limit store
 * Called periodically to prevent memory leaks
 */
function cleanupStaleEntries(): void {
  const now = Date.now();
  
  // Only cleanup if enough time has passed
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) {
    return;
  }
  
  lastCleanup = now;
  const cutoff = now - MAX_ENTRY_AGE_MS;
  
  // Convert to array to avoid iterator compatibility issues
  const entries = Array.from(rateLimitStore.entries());
  for (let i = 0; i < entries.length; i++) {
    const [key, entry] = entries[i];
    if (entry.lastAccess < cutoff) {
      rateLimitStore.delete(key);
    }
  }
}

/**
 * Extract client IP address from request
 * Handles various headers used by proxies and load balancers
 */
function getClientIp(request: NextRequest): string {
  // Check common proxy headers
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    // x-forwarded-for can contain multiple IPs, take the first one
    return forwardedFor.split(",")[0].trim();
  }
  
  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  
  // Vercel-specific header
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    return vercelIp.split(",")[0].trim();
  }
  
  // Cloudflare header
  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp) {
    return cfConnectingIp.trim();
  }
  
  // Fallback to a default if no IP can be determined
  return "unknown";
}

/**
 * Default key generator for rate limiting
 * Uses user ID for authenticated requests, IP address for unauthenticated
 */
function defaultKeyGenerator(request: NextRequest, userId?: string): string {
  if (userId) {
    return `user:${userId}`;
  }
  return `ip:${getClientIp(request)}`;
}

/**
 * Check rate limit for a given key using sliding window algorithm
 */
function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  
  // Get or create entry
  let entry = rateLimitStore.get(key);
  
  if (!entry) {
    entry = {
      timestamps: [],
      lastAccess: now,
    };
    rateLimitStore.set(key, entry);
  }
  
  // Update last access time
  entry.lastAccess = now;
  
  // Remove timestamps outside the current window (sliding window)
  entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);
  
  // Calculate remaining requests
  const currentCount = entry.timestamps.length;
  const remaining = Math.max(0, limit - currentCount);
  const allowed = currentCount < limit;
  
  // Calculate reset time (when the oldest request in window expires)
  let resetTime: number;
  let retryAfter: number;
  
  if (entry.timestamps.length > 0) {
    // Reset when the oldest request in the window expires
    const oldestTimestamp = Math.min(...entry.timestamps);
    resetTime = Math.ceil((oldestTimestamp + windowMs) / 1000);
    retryAfter = Math.max(0, Math.ceil((oldestTimestamp + windowMs - now) / 1000));
  } else {
    // No requests in window, reset is now
    resetTime = Math.ceil(now / 1000);
    retryAfter = 0;
  }
  
  // If allowed, record this request
  if (allowed) {
    entry.timestamps.push(now);
  }
  
  return {
    allowed,
    limit,
    remaining: allowed ? remaining - 1 : 0,
    resetTime,
    retryAfter,
  };
}

/**
 * Create rate limit response headers
 */
function createRateLimitHeaders(result: RateLimitResult): Headers {
  const headers = new Headers();
  headers.set("X-RateLimit-Limit", result.limit.toString());
  headers.set("X-RateLimit-Remaining", result.remaining.toString());
  headers.set("X-RateLimit-Reset", result.resetTime.toString());
  
  if (!result.allowed) {
    headers.set("Retry-After", result.retryAfter.toString());
  }
  
  return headers;
}

/**
 * Create rate limit middleware function
 *
 * Returns a function that can be called in API routes to check rate limits.
 * Returns null if the request is allowed, or a 429 response if rate limited.
 *
 * @param options - Rate limit configuration options
 * @returns Middleware function that checks rate limits
 *
 * @example
 * ```typescript
 * import { rateLimit } from "@/lib/middleware/rate-limit";
 *
 * const limiter = rateLimit({ authenticatedLimit: 50 });
 *
 * export async function GET(request: NextRequest) {
 *   const rateLimitResponse = await limiter(request);
 *   if (rateLimitResponse) return rateLimitResponse;
 *
 *   // Handle the request...
 * }
 * ```
 */
export function rateLimit(
  options?: RateLimitOptions
): (request: NextRequest) => Promise<NextResponse | null> {
  const {
    authenticatedLimit = DEFAULT_AUTHENTICATED_LIMIT,
    unauthenticatedLimit = DEFAULT_UNAUTHENTICATED_LIMIT,
    windowMs = DEFAULT_WINDOW_MS,
    keyGenerator = defaultKeyGenerator,
    skip,
  } = options || {};

  return async (request: NextRequest): Promise<NextResponse | null> => {
    // Run cleanup periodically
    cleanupStaleEntries();

    // Check if rate limiting should be skipped
    if (skip && skip(request)) {
      return null;
    }

    // Get session to determine if authenticated
    const session = await auth();
    const userId = session?.user?.id;
    const isAuthenticated = !!userId;

    // Determine the appropriate limit
    const limit = isAuthenticated ? authenticatedLimit : unauthenticatedLimit;

    // Generate the rate limit key
    const key = keyGenerator(request, userId);

    // Check the rate limit
    const result = checkRateLimit(key, limit, windowMs);

    // If allowed, return null (no response needed)
    if (result.allowed) {
      return null;
    }

    // Rate limited - return 429 response with headers
    const headers = createRateLimitHeaders(result);

    const response: APIResponse = {
      success: false,
      error: {
        code: "RATE_LIMITED",
        message: `Rate limit exceeded. Please wait ${result.retryAfter} seconds before making another request.`,
      },
    };

    return NextResponse.json(response, {
      status: 429,
      headers,
    });
  };
}

/**
 * Type for Next.js route handler
 */
type RouteHandler = (
  request: NextRequest,
  context?: { params?: Record<string, string | string[]> }
) => Promise<NextResponse> | NextResponse;

/**
 * Higher-order function wrapper for API route handlers with rate limiting
 *
 * Wraps an API route handler with rate limiting middleware.
 * Automatically applies rate limits and adds rate limit headers to successful responses.
 *
 * @param handler - The API route handler to wrap
 * @param options - Rate limit configuration options
 * @returns Wrapped handler with rate limiting
 *
 * @example
 * ```typescript
 * import { withRateLimit } from "@/lib/middleware/rate-limit";
 *
 * async function handler(request: NextRequest) {
 *   return NextResponse.json({ success: true, data: { message: "Hello" } });
 * }
 *
 * export const GET = withRateLimit(handler, { authenticatedLimit: 50 });
 * ```
 */
export function withRateLimit(
  handler: RouteHandler,
  options?: RateLimitOptions
): RouteHandler {
  const limiter = rateLimit(options);

  return async (
    request: NextRequest,
    context?: { params?: Record<string, string | string[]> }
  ): Promise<NextResponse> => {
    // Check rate limit
    const rateLimitResponse = await limiter(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    // Execute the handler
    const response = await handler(request, context);

    // Add rate limit headers to successful responses for visibility
    // We need to get the current rate limit state
    const session = await auth();
    const userId = session?.user?.id;
    const isAuthenticated = !!userId;
    const {
      authenticatedLimit = DEFAULT_AUTHENTICATED_LIMIT,
      unauthenticatedLimit = DEFAULT_UNAUTHENTICATED_LIMIT,
      windowMs = DEFAULT_WINDOW_MS,
      keyGenerator = defaultKeyGenerator,
    } = options || {};

    const limit = isAuthenticated ? authenticatedLimit : unauthenticatedLimit;
    const key = keyGenerator(request, userId);
    
    // Get current state without recording (peek)
    const entry = rateLimitStore.get(key);
    if (entry) {
      const now = Date.now();
      const windowStart = now - windowMs;
      const currentCount = entry.timestamps.filter((ts) => ts > windowStart).length;
      const remaining = Math.max(0, limit - currentCount);
      
      // Clone the response to add headers
      const newResponse = new NextResponse(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: new Headers(response.headers),
      });
      
      newResponse.headers.set("X-RateLimit-Limit", limit.toString());
      newResponse.headers.set("X-RateLimit-Remaining", remaining.toString());
      newResponse.headers.set(
        "X-RateLimit-Reset",
        Math.ceil((now + windowMs) / 1000).toString()
      );
      
      return newResponse;
    }

    return response;
  };
}

/**
 * Utility function to get rate limit info without consuming a request
 * Useful for displaying rate limit status to users
 */
export async function getRateLimitInfo(
  request: NextRequest,
  options?: RateLimitOptions
): Promise<{
  limit: number;
  remaining: number;
  resetTime: number;
  isAuthenticated: boolean;
}> {
  const {
    authenticatedLimit = DEFAULT_AUTHENTICATED_LIMIT,
    unauthenticatedLimit = DEFAULT_UNAUTHENTICATED_LIMIT,
    windowMs = DEFAULT_WINDOW_MS,
    keyGenerator = defaultKeyGenerator,
  } = options || {};

  const session = await auth();
  const userId = session?.user?.id;
  const isAuthenticated = !!userId;
  const limit = isAuthenticated ? authenticatedLimit : unauthenticatedLimit;
  const key = keyGenerator(request, userId);

  const now = Date.now();
  const windowStart = now - windowMs;
  const entry = rateLimitStore.get(key);

  let currentCount = 0;
  if (entry) {
    currentCount = entry.timestamps.filter((ts) => ts > windowStart).length;
  }

  return {
    limit,
    remaining: Math.max(0, limit - currentCount),
    resetTime: Math.ceil((now + windowMs) / 1000),
    isAuthenticated,
  };
}

/**
 * Reset rate limit for a specific key
 * Useful for testing or administrative purposes
 */
export function resetRateLimit(key: string): void {
  rateLimitStore.delete(key);
}

/**
 * Reset all rate limits
 * Useful for testing
 */
export function resetAllRateLimits(): void {
  rateLimitStore.clear();
}

/**
 * Get the current size of the rate limit store
 * Useful for monitoring
 */
export function getRateLimitStoreSize(): number {
  return rateLimitStore.size;
}
