/**
 * Middleware Module Exports
 *
 * Central export point for all API middleware functions.
 * Import middleware from this module for consistent usage across the application.
 *
 * Requirements Reference:
 * - 9.4: THE system SHALL implement rate limiting: 100 requests per minute for authenticated users,
 *        20 requests per minute for unauthenticated endpoints.
 * - 9.5: IF a request exceeds rate limits, THEN THE system SHALL return 429 status with a Retry-After header.
 * - 9.6: THE system SHALL log all API requests with: timestamp, endpoint, method,
 *        user ID (if authenticated), response status, and duration.
 *
 * @example
 * ```typescript
 * import { withLogging, logRequest, rateLimit, withRateLimit } from "@/lib/middleware";
 * ```
 */

// Logger middleware
export {
  logRequest,
  withLogging,
  composeMiddleware,
  createLogger,
  type LogEntry,
  type RouteHandler,
  type AuthenticatedRouteHandler,
} from "./logger";

// Rate limiting middleware
export {
  rateLimit,
  withRateLimit,
  getRateLimitInfo,
  resetRateLimit,
  resetAllRateLimits,
  getRateLimitStoreSize,
} from "./rate-limit";

export type {
  RateLimitOptions,
  RateLimitResult,
} from "./rate-limit";
