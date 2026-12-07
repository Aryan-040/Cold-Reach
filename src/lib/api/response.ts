/**
 * API Response Utilities
 *
 * Provides consistent JSON response format wrapper for all API endpoints.
 * Implements requirement 9.2 for standardized API responses.
 *
 * Requirements Reference:
 * - 9.2: THE system SHALL return consistent JSON response format:
 *        { success: boolean, data?: any, error?: { code: string, message: string } }
 *
 * Response Structures:
 * - Success: { success: true, data: T }
 * - Error: { success: false, error: { code: string, message: string, details?: unknown } }
 */

import { NextResponse } from "next/server";
import { ZodError } from "zod";

/**
 * Successful API response structure
 */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

/**
 * Error API response structure
 */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Union type for all API responses
 */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Standard error codes as defined in the design document
 * These codes provide consistent error identification across all endpoints.
 */
export const ErrorCodes = {
  /** Request validation failed (invalid input, missing fields) */
  VALIDATION_ERROR: "VALIDATION_ERROR",
  /** Resource not found (404 scenarios) */
  NOT_FOUND: "NOT_FOUND",
  /** Authentication required (not logged in, invalid token) */
  UNAUTHORIZED: "UNAUTHORIZED",
  /** Permission denied (authenticated but not authorized) */
  FORBIDDEN: "FORBIDDEN",
  /** Too many requests (rate limit exceeded) */
  RATE_LIMITED: "RATE_LIMITED",
  /** Server error (unexpected failures) */
  INTERNAL_ERROR: "INTERNAL_ERROR",
  /** Email delivery failed */
  EMAIL_SEND_FAILED: "EMAIL_SEND_FAILED",
  /** LLM/AI service error */
  LLM_ERROR: "LLM_ERROR",
  /** Duplicate email within window */
  DUPLICATE_EMAIL: "DUPLICATE_EMAIL",
  /** CV parsing failed */
  CV_PARSE_ERROR: "CV_PARSE_ERROR",
  /** Conflict (duplicate resource, etc.) */
  CONFLICT: "CONFLICT",
  /** Service unavailable */
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

/**
 * Validation error details type
 * Maps field names to arrays of error messages
 */
export type ValidationErrorDetails = Record<string, string[]>;

/**
 * Creates a successful API response
 *
 * @param data - The response payload
 * @param status - HTTP status code (default: 200)
 * @returns NextResponse with success structure
 *
 * @example
 * ```ts
 * // Simple success response
 * return successResponse({ user: { id: "123", name: "John" } });
 *
 * // Success with 201 Created status
 * return successResponse({ id: "new-id" }, 201);
 * ```
 */
export function successResponse<T>(
  data: T,
  status = 200
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json<ApiSuccessResponse<T>>(
    {
      success: true,
      data,
    },
    { status }
  );
}

/**
 * Creates an error API response
 *
 * @param code - Error code from ErrorCodes
 * @param message - Human-readable error message
 * @param status - HTTP status code (default: 400)
 * @param details - Optional additional error details
 * @returns NextResponse with error structure
 *
 * @example
 * ```ts
 * // Simple error response
 * return errorResponse("NOT_FOUND", "User not found", 404);
 *
 * // Error with details
 * return errorResponse("VALIDATION_ERROR", "Invalid input", 400, { email: ["Invalid email format"] });
 * ```
 */
export function errorResponse(
  code: string,
  message: string,
  status = 400,
  details?: unknown
): NextResponse<ApiErrorResponse> {
  return NextResponse.json<ApiErrorResponse>(
    {
      success: false,
      error: {
        code,
        message,
        ...(details !== undefined && { details }),
      },
    },
    { status }
  );
}

/**
 * Creates a 404 Not Found response
 *
 * @param message - Error message (default: "Resource not found")
 * @returns NextResponse with NOT_FOUND error
 *
 * @example
 * ```ts
 * const user = await db.user.findUnique({ where: { id } });
 * if (!user) {
 *   return notFoundResponse("User not found");
 * }
 * ```
 */
export function notFoundResponse(
  message = "Resource not found"
): NextResponse<ApiErrorResponse> {
  return errorResponse(ErrorCodes.NOT_FOUND, message, 404);
}

/**
 * Creates a 401 Unauthorized response
 *
 * @param message - Error message (default: "Authentication required")
 * @returns NextResponse with UNAUTHORIZED error
 *
 * @example
 * ```ts
 * const session = await getSession();
 * if (!session) {
 *   return unauthorizedResponse();
 * }
 * ```
 */
export function unauthorizedResponse(
  message = "Authentication required"
): NextResponse<ApiErrorResponse> {
  return errorResponse(ErrorCodes.UNAUTHORIZED, message, 401);
}

/**
 * Creates a 403 Forbidden response
 *
 * @param message - Error message (default: "Access denied")
 * @returns NextResponse with FORBIDDEN error
 *
 * @example
 * ```ts
 * if (resource.userId !== session.user.id) {
 *   return forbiddenResponse("You don't have permission to access this resource");
 * }
 * ```
 */
export function forbiddenResponse(
  message = "Access denied"
): NextResponse<ApiErrorResponse> {
  return errorResponse(ErrorCodes.FORBIDDEN, message, 403);
}

/**
 * Validation error entry for validationErrorResponse
 */
export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Creates a 400 Validation Error response from an array of validation errors
 *
 * @param errors - Array of validation errors with field and message
 * @returns NextResponse with VALIDATION_ERROR and details
 *
 * @example
 * ```ts
 * const errors = [
 *   { field: "email", message: "Invalid email format" },
 *   { field: "password", message: "Password must be at least 8 characters" },
 * ];
 * return validationErrorResponse(errors);
 * ```
 */
export function validationErrorResponse(
  errors: ValidationError[]
): NextResponse<ApiErrorResponse> {
  const details: ValidationErrorDetails = {};

  for (const error of errors) {
    if (!details[error.field]) {
      details[error.field] = [];
    }
    details[error.field].push(error.message);
  }

  return errorResponse(
    ErrorCodes.VALIDATION_ERROR,
    "Validation failed",
    400,
    details
  );
}

/**
 * Creates a 400 Validation Error response from a Zod error
 *
 * @param zodError - ZodError from schema validation
 * @param message - Error message (default: "Invalid request data")
 * @returns NextResponse with VALIDATION_ERROR and field-level details
 *
 * @example
 * ```ts
 * const result = userSchema.safeParse(body);
 * if (!result.success) {
 *   return zodValidationErrorResponse(result.error);
 * }
 * ```
 */
export function zodValidationErrorResponse(
  zodError: ZodError,
  message = "Invalid request data"
): NextResponse<ApiErrorResponse> {
  const details: ValidationErrorDetails = {};

  for (const issue of zodError.issues) {
    const field = issue.path.join(".") || "_root";
    if (!details[field]) {
      details[field] = [];
    }
    details[field].push(issue.message);
  }

  return errorResponse(ErrorCodes.VALIDATION_ERROR, message, 400, details);
}

/**
 * Creates a 500 Internal Server Error response
 *
 * @param message - Error message (default: "Internal server error")
 * @returns NextResponse with INTERNAL_ERROR
 *
 * @example
 * ```ts
 * try {
 *   // ... operation
 * } catch (error) {
 *   console.error("Unexpected error:", error);
 *   return serverErrorResponse();
 * }
 * ```
 */
export function serverErrorResponse(
  message = "Internal server error"
): NextResponse<ApiErrorResponse> {
  return errorResponse(ErrorCodes.INTERNAL_ERROR, message, 500);
}

/**
 * Creates a 429 Rate Limited response
 *
 * @param message - Error message (default: "Too many requests")
 * @param retryAfterSeconds - Optional seconds until retry is allowed
 * @returns NextResponse with RATE_LIMITED error and optional Retry-After header
 *
 * @example
 * ```ts
 * if (rateLimitExceeded) {
 *   return rateLimitedResponse("Rate limit exceeded. Please try again later.", 60);
 * }
 * ```
 */
export function rateLimitedResponse(
  message = "Too many requests",
  retryAfterSeconds?: number
): NextResponse<ApiErrorResponse> {
  const response = errorResponse(ErrorCodes.RATE_LIMITED, message, 429);

  if (retryAfterSeconds !== undefined) {
    response.headers.set("Retry-After", String(retryAfterSeconds));
  }

  return response;
}

/**
 * Creates a 409 Conflict response
 *
 * @param message - Error message (default: "Resource conflict")
 * @returns NextResponse with CONFLICT error
 *
 * @example
 * ```ts
 * const existing = await db.user.findUnique({ where: { email } });
 * if (existing) {
 *   return conflictResponse("User with this email already exists");
 * }
 * ```
 */
export function conflictResponse(
  message = "Resource conflict"
): NextResponse<ApiErrorResponse> {
  return errorResponse(ErrorCodes.CONFLICT, message, 409);
}

/**
 * Creates a 503 Service Unavailable response
 *
 * @param message - Error message (default: "Service temporarily unavailable")
 * @returns NextResponse with SERVICE_UNAVAILABLE error
 *
 * @example
 * ```ts
 * if (!isDatabaseConnected) {
 *   return serviceUnavailableResponse("Database connection unavailable");
 * }
 * ```
 */
export function serviceUnavailableResponse(
  message = "Service temporarily unavailable"
): NextResponse<ApiErrorResponse> {
  return errorResponse(ErrorCodes.SERVICE_UNAVAILABLE, message, 503);
}

/**
 * Creates a 201 Created response
 *
 * @param data - The created resource data
 * @returns NextResponse with success structure and 201 status
 *
 * @example
 * ```ts
 * const newUser = await db.user.create({ data: userData });
 * return createdResponse({ user: newUser });
 * ```
 */
export function createdResponse<T>(data: T): NextResponse<ApiSuccessResponse<T>> {
  return successResponse(data, 201);
}

/**
 * Creates a 204 No Content response
 *
 * @returns Empty NextResponse with 204 status
 *
 * @example
 * ```ts
 * await db.user.delete({ where: { id } });
 * return noContentResponse();
 * ```
 */
export function noContentResponse(): NextResponse {
  return new NextResponse(null, { status: 204 });
}
