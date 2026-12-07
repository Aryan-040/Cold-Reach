/**
 * Health Check API Endpoint
 *
 * GET /api/health - Public endpoint for health monitoring
 *
 * Requirements Reference:
 * - 10.4: THE system SHALL implement health check endpoint (/api/health)
 *         returning system status and database connectivity.
 *
 * This endpoint is used by deployment platforms (Vercel, Railway) to verify
 * the application is running and can connect to its dependencies.
 */

import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * Application version - defaults to 0.1.0 if not specified in environment
 * Can be set via APP_VERSION or npm_package_version environment variables
 */
const APP_VERSION = process.env.APP_VERSION || process.env.npm_package_version || "0.1.0";

/**
 * Health check response format
 */
interface HealthCheckResponse {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  version: string;
  checks: {
    database: {
      status: "up" | "down";
      latency?: number;
    };
    llm?: {
      status: "up" | "down" | "unconfigured";
    };
    email?: {
      status: "up" | "down" | "unconfigured";
    };
  };
}

/**
 * Overall health status timeout in milliseconds
 */
const HEALTH_CHECK_TIMEOUT_MS = 5000;

/**
 * Check database connectivity by running a simple query
 * Uses Prisma 8 ORM to execute a lightweight query that verifies database connectivity.
 * @returns Object with status and latency
 */
async function checkDatabase(): Promise<{
  status: "up" | "down";
  latency?: number;
}> {
  const startTime = Date.now();

  try {
    // Execute a lightweight query to test database connectivity
    // Using .first() on a table to validate the connection
    // This is efficient - it just fetches one record (or null if empty)
    await db.orm.public.Startup.first();

    const latency = Date.now() - startTime;
    return {
      status: "up",
      latency,
    };
  } catch (error) {
    console.error("[Health Check] Database connection failed:", error);
    return {
      status: "down",
    };
  }
}

/**
 * Check if LLM (Groq) is configured via environment variable
 * @returns Object with LLM configuration status
 */
function checkLLM(): { status: "up" | "down" | "unconfigured" } {
  const groqApiKey = process.env.GROQ_API_KEY;

  if (!groqApiKey || groqApiKey.trim() === "") {
    return { status: "unconfigured" };
  }

  // LLM is configured - we consider it "up" if the API key exists
  // A full health check would require making an API call, but that
  // would consume rate limits and is not ideal for frequent health checks
  return { status: "up" };
}

/**
 * Check if Email service (Resend) is configured via environment variable
 * @returns Object with email service configuration status
 */
function checkEmail(): { status: "up" | "down" | "unconfigured" } {
  const resendApiKey = process.env.RESEND_API_KEY;

  if (!resendApiKey || resendApiKey.trim() === "") {
    return { status: "unconfigured" };
  }

  // Email service is configured - we consider it "up" if the API key exists
  // A full health check would require making an API call to Resend
  return { status: "up" };
}

/**
 * Determine overall health status based on individual checks
 *
 * Logic:
 * - 'healthy': All configured services are up (database must be up)
 * - 'degraded': Optional services down (LLM, email) but database up
 * - 'unhealthy': Database is down
 *
 * @param checks The individual check results
 * @returns Overall health status
 */
function determineOverallStatus(
  checks: HealthCheckResponse["checks"]
): "healthy" | "degraded" | "unhealthy" {
  // Database is critical - if it's down, system is unhealthy
  if (checks.database.status === "down") {
    return "unhealthy";
  }

  // Check if any configured optional services are down
  const llmDown = checks.llm?.status === "down";
  const emailDown = checks.email?.status === "down";

  if (llmDown || emailDown) {
    return "degraded";
  }

  // All configured services are up
  return "healthy";
}

/**
 * Execute health check with timeout
 * @param checkFn The async check function to execute
 * @param timeoutMs Timeout in milliseconds
 * @returns Result of the check or failure on timeout
 */
async function withTimeout<T>(
  checkFn: () => Promise<T>,
  timeoutMs: number,
  defaultValue: T
): Promise<T> {
  return Promise.race([
    checkFn(),
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("Health check timeout")), timeoutMs)
    ),
  ]).catch(() => defaultValue);
}

/**
 * GET /api/health
 *
 * Public health check endpoint (no authentication required)
 *
 * Response format:
 * {
 *   status: 'healthy' | 'degraded' | 'unhealthy',
 *   timestamp: string (ISO format),
 *   version: string (from package.json),
 *   checks: {
 *     database: { status: 'up' | 'down', latency?: number },
 *     llm: { status: 'up' | 'down' | 'unconfigured' },
 *     email: { status: 'up' | 'down' | 'unconfigured' }
 *   }
 * }
 *
 * HTTP Status Codes:
 * - 200: healthy or degraded
 * - 503: unhealthy (database down)
 *
 * @returns JSON response with health status
 */
export async function GET(): Promise<NextResponse<HealthCheckResponse>> {
  // Get application version from environment or use default
  const version = APP_VERSION;

  // Current timestamp in ISO format
  const timestamp = new Date().toISOString();

  // Run all health checks with timeout
  const databaseCheck = await withTimeout(
    checkDatabase,
    HEALTH_CHECK_TIMEOUT_MS,
    { status: "down" as const }
  );

  const llmCheck = checkLLM();
  const emailCheck = checkEmail();

  // Build the checks object
  const checks: HealthCheckResponse["checks"] = {
    database: databaseCheck,
    llm: llmCheck,
    email: emailCheck,
  };

  // Determine overall status
  const status = determineOverallStatus(checks);

  // Build response
  const response: HealthCheckResponse = {
    status,
    timestamp,
    version,
    checks,
  };

  // Return appropriate HTTP status code
  // 200 for healthy or degraded, 503 for unhealthy
  const httpStatus = status === "unhealthy" ? 503 : 200;

  return NextResponse.json(response, { status: httpStatus });
}
