/**
 * Request Logging Middleware
 *
 * Provides structured logging for API routes with request duration tracking,
 * user identification, and appropriate log levels based on response status.
 *
 * Requirements Reference:
 * - 9.6: THE system SHALL log all API requests with: timestamp, endpoint, method,
 *        user ID (if authenticated), response status, and duration.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import type { Session } from "next-auth";

/**
 * Log entry structure for request logging
 */
export interface LogEntry {
  timestamp: string;
  method: string;
  path: string;
  status: number;
  duration: number;
  userId?: string;
  ip?: string;
  userAgent?: string;
}

/**
 * Extended log entry with additional context (internal use)
 */
interface ExtendedLogEntry extends LogEntry {
  level: "INFO" | "WARN" | "ERROR";
}

/**
 * Headers that should be redacted from logs for security
 * Used when logging request headers (future enhancement)
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const SENSITIVE_HEADERS = ["authorization", "cookie", "x-api-key", "x-auth-token"];

/**
 * Endpoints that should not be logged to reduce noise
 */
const EXCLUDED_PATHS = ["/api/health", "/api/health/"];

/**
 * Check if a path should be excluded from logging
 */
function isExcludedPath(path: string): boolean {
  return EXCLUDED_PATHS.some(
    (excluded) => path === excluded || path.startsWith(excluded + "?")
  );
}

/**
 * Determine log level based on HTTP status code
 * - INFO: Successful requests (2xx)
 * - WARN: Client errors (4xx)
 * - ERROR: Server errors (5xx)
 */
function getLogLevel(status: number): "INFO" | "WARN" | "ERROR" {
  if (status >= 500) return "ERROR";
  if (status >= 400) return "WARN";
  return "INFO";
}

/**
 * Check if running in development mode
 */
function isDevelopment(): boolean {
  return process.env.NODE_ENV === "development";
}

/**
 * Extract client IP from request headers
 * Checks common proxy headers first, then falls back to connection info
 */
function extractClientIP(req: NextRequest): string | undefined {
  // Check X-Forwarded-For header (common with proxies/load balancers)
  const xForwardedFor = req.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    // X-Forwarded-For can contain multiple IPs; take the first one (original client)
    return xForwardedFor.split(",")[0].trim();
  }

  // Check X-Real-IP header (used by some proxies like nginx)
  const xRealIP = req.headers.get("x-real-ip");
  if (xRealIP) {
    return xRealIP;
  }

  // Vercel-specific header
  const vercelForwardedFor = req.headers.get("x-vercel-forwarded-for");
  if (vercelForwardedFor) {
    return vercelForwardedFor.split(",")[0].trim();
  }

  // No IP available from headers
  return undefined;
}

/**
 * Extract and sanitize user agent string
 * Truncates long user agents to prevent log bloat
 */
function extractUserAgent(req: NextRequest): string | undefined {
  const userAgent = req.headers.get("user-agent");
  if (!userAgent) return undefined;

  // Truncate very long user agents
  const MAX_LENGTH = 200;
  if (userAgent.length > MAX_LENGTH) {
    return userAgent.substring(0, MAX_LENGTH) + "...";
  }

  return userAgent;
}

/**
 * Format log entry for output
 *
 * In development: Pretty-printed, human-readable format
 * In production: Structured JSON for log aggregation systems
 */
function formatLogEntry(entry: ExtendedLogEntry): string {
  if (isDevelopment()) {
    // Pretty format for development
    const levelColors: Record<string, string> = {
      INFO: "\x1b[32m", // Green
      WARN: "\x1b[33m", // Yellow
      ERROR: "\x1b[31m", // Red
    };
    const reset = "\x1b[0m";
    const color = levelColors[entry.level] || "";

    const userInfo = entry.userId ? ` user=${entry.userId}` : "";
    const ipInfo = entry.ip ? ` ip=${entry.ip}` : "";

    return `${color}[${entry.level}]${reset} ${entry.method} ${entry.path} ${entry.status} ${entry.duration}ms${userInfo}${ipInfo}`;
  }

  // Structured JSON for production
  return JSON.stringify(entry);
}

/**
 * Log a request entry to the console
 *
 * Uses appropriate console method based on log level:
 * - INFO: console.log
 * - WARN: console.warn
 * - ERROR: console.error
 *
 * @param entry - The log entry to output
 */
export function logRequest(entry: LogEntry): void {
  // Skip health check endpoints to reduce noise
  if (isExcludedPath(entry.path)) {
    return;
  }

  const level = getLogLevel(entry.status);
  const extendedEntry: ExtendedLogEntry = {
    ...entry,
    level,
  };

  const formattedLog = formatLogEntry(extendedEntry);

  switch (level) {
    case "ERROR":
      console.error(formattedLog);
      break;
    case "WARN":
      console.warn(formattedLog);
      break;
    default:
      console.log(formattedLog);
  }
}

/**
 * Type definition for Next.js route handlers
 */
export type RouteHandler = (
  req: NextRequest,
  context?: { params?: Record<string, string | string[]> }
) => Promise<NextResponse> | NextResponse;

/**
 * Type definition for authenticated route handlers
 */
export type AuthenticatedRouteHandler = (
  req: NextRequest,
  session: Session & { user: NonNullable<Session["user"]> },
  context?: { params?: Record<string, string | string[]> }
) => Promise<NextResponse> | NextResponse;

/**
 * Higher-order function that wraps an API route handler with logging
 *
 * Features:
 * - Measures request duration (start to response)
 * - Extracts user ID from session if authenticated
 * - Extracts client IP and user agent
 * - Logs appropriate level based on response status
 * - Skips logging for health check endpoints
 *
 * @param handler - The API route handler to wrap
 * @returns A wrapped handler that logs request details
 *
 * @example
 * ```typescript
 * // In an API route file
 * import { withLogging } from "@/lib/middleware";
 *
 * async function handler(req: NextRequest) {
 *   // Your handler logic
 *   return NextResponse.json({ data: "example" });
 * }
 *
 * export const GET = withLogging(handler);
 * ```
 */
export function withLogging(handler: RouteHandler): RouteHandler {
  return async (req: NextRequest, context?: { params?: Record<string, string | string[]> }) => {
    const startTime = performance.now();

    // Extract request details
    const url = new URL(req.url);
    const path = url.pathname;

    // Skip logging for health check endpoints (but still execute handler)
    if (isExcludedPath(path)) {
      return handler(req, context);
    }

    const method = req.method;
    const ip = extractClientIP(req);
    const userAgent = extractUserAgent(req);

    // Try to get user ID from session (if authenticated)
    let userId: string | undefined;
    try {
      const session = await auth();
      userId = session?.user?.id;
    } catch {
      // Session retrieval failed, continue without user ID
    }

    let response: NextResponse;
    let status: number;

    try {
      // Execute the actual handler
      response = await handler(req, context);
      status = response.status;
    } catch (error) {
      // Handler threw an error
      status = 500;

      // Log the error details
      const errorEntry: LogEntry = {
        timestamp: new Date().toISOString(),
        method,
        path,
        status,
        duration: Math.round(performance.now() - startTime),
        userId,
        ip,
        userAgent,
      };
      logRequest(errorEntry);

      // Re-throw to let Next.js handle the error
      throw error;
    }

    // Calculate duration
    const duration = Math.round(performance.now() - startTime);

    // Create and log the entry
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      method,
      path,
      status,
      duration,
      userId,
      ip,
      userAgent,
    };

    logRequest(logEntry);

    return response;
  };
}

/**
 * Compose multiple middleware wrappers together
 *
 * This allows combining withLogging with other middleware like withAuth.
 * Middleware is applied from right to left (innermost first).
 *
 * @param middlewares - Array of middleware functions to compose
 * @returns A single middleware that applies all in order
 *
 * @example
 * ```typescript
 * import { withLogging, composeMiddleware } from "@/lib/middleware";
 * import { withAuth } from "@/lib/auth-utils";
 *
 * // Apply logging around auth
 * const handler = composeMiddleware([withLogging])(async (req) => {
 *   return NextResponse.json({ data: "example" });
 * });
 * ```
 */
export function composeMiddleware(
  middlewares: Array<(handler: RouteHandler) => RouteHandler>
): (handler: RouteHandler) => RouteHandler {
  return (handler: RouteHandler) => {
    return middlewares.reduceRight(
      (wrapped, middleware) => middleware(wrapped),
      handler
    );
  };
}

/**
 * Create a custom logger with additional context
 *
 * Useful for adding application-specific metadata to all log entries.
 *
 * @param context - Additional context to include in all log entries
 * @returns A custom log function
 *
 * @example
 * ```typescript
 * const appLogger = createLogger({ service: "email-api" });
 * appLogger({ timestamp: "...", method: "POST", path: "/api/email", status: 200, duration: 150 });
 * ```
 */
export function createLogger(context: Record<string, unknown>): (entry: LogEntry) => void {
  return (entry: LogEntry) => {
    const level = getLogLevel(entry.status);
    const extendedEntry = {
      ...entry,
      ...context,
      level,
    };

    if (isDevelopment()) {
      // In development, log context separately for readability
      console.log(formatLogEntry({ ...entry, level }));
      if (Object.keys(context).length > 0) {
        console.log("  Context:", context);
      }
    } else {
      // In production, include everything in one JSON line
      console.log(JSON.stringify(extendedEntry));
    }
  };
}
