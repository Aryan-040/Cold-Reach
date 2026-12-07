/**
 * API Utilities Index
 *
 * Re-exports all API-related utilities for consistent imports.
 *
 * Requirements Reference:
 * - 9.2: THE system SHALL return consistent JSON response format
 *
 * @example
 * ```ts
 * import {
 *   successResponse,
 *   errorResponse,
 *   notFoundResponse,
 *   ErrorCodes,
 * } from "@/lib/api";
 * ```
 */

export {
  // Response helper functions
  successResponse,
  errorResponse,
  notFoundResponse,
  unauthorizedResponse,
  forbiddenResponse,
  validationErrorResponse,
  zodValidationErrorResponse,
  serverErrorResponse,
  rateLimitedResponse,
  conflictResponse,
  serviceUnavailableResponse,
  createdResponse,
  noContentResponse,

  // Error codes
  ErrorCodes,

  // Types
  type ApiSuccessResponse,
  type ApiErrorResponse,
  type ApiResponse,
  type ErrorCode,
  type ValidationError,
  type ValidationErrorDetails,
} from "./response";
