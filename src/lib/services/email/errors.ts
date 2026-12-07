/**
 * Email Service Error Types
 *
 * Provides structured error handling for email sending operations.
 *
 * Requirements Reference:
 * - 4.4: IF email sending fails, display error, retain as draft, suggest retry
 */

/**
 * Error codes for email operations
 */
export type EmailErrorCode =
  | "EMAIL_SEND_FAILED"
  | "RECIPIENT_NOT_FOUND"
  | "RATE_LIMITED"
  | "INVALID_CONTENT"
  | "SERVICE_UNAVAILABLE"
  | "INVALID_API_KEY"
  | "INVALID_SENDER"
  | "DOMAIN_NOT_VERIFIED";

/**
 * Custom error class for email sending failures
 *
 * Provides structured error information including:
 * - Specific error code for programmatic handling
 * - Human-readable message
 * - Optional details from the underlying service
 * - Associated outreach ID when applicable
 */
export class EmailSendError extends Error {
  constructor(
    message: string,
    public code: EmailErrorCode,
    public details?: string,
    public outreachId?: string
  ) {
    super(message);
    this.name = "EmailSendError";
    // Maintains proper stack trace for where error was thrown (V8 engines)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, EmailSendError);
    }
  }

  /**
   * Convert error to a JSON-serializable response object
   */
  toResponse(savedAsDraft: boolean = true): EmailSendErrorResponse {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        savedAsDraft,
        outreachId: this.outreachId,
      },
    };
  }
}

/**
 * Structured error response format for email send failures
 * Following the design document API response format
 */
export interface EmailSendErrorResponse {
  success: false;
  error: {
    code: EmailErrorCode;
    message: string;
    details?: string;
    savedAsDraft: boolean;
    outreachId?: string;
  };
}

/**
 * User-friendly messages for each error code
 */
const ERROR_MESSAGES: Record<EmailErrorCode, string> = {
  EMAIL_SEND_FAILED: "Failed to send email",
  RECIPIENT_NOT_FOUND: "The recipient email address was not found or is invalid",
  RATE_LIMITED: "Too many emails sent. Please wait before sending more",
  INVALID_CONTENT: "The email content is invalid or contains forbidden elements",
  SERVICE_UNAVAILABLE: "Email service is temporarily unavailable",
  INVALID_API_KEY: "Email service configuration is invalid",
  INVALID_SENDER: "The sender email address is not verified",
  DOMAIN_NOT_VERIFIED: "The sender domain is not verified for sending emails",
};

/**
 * Map of Resend API error messages to our error codes
 * Resend typically returns errors in specific formats that we can parse
 */
const RESEND_ERROR_PATTERNS: Array<{
  pattern: RegExp | string;
  code: EmailErrorCode;
}> = [
  // Rate limiting
  { pattern: /rate.?limit/i, code: "RATE_LIMITED" },
  { pattern: /too.?many.?requests/i, code: "RATE_LIMITED" },
  { pattern: "429", code: "RATE_LIMITED" },

  // Invalid recipient
  { pattern: /recipient/i, code: "RECIPIENT_NOT_FOUND" },
  { pattern: /invalid.?email/i, code: "RECIPIENT_NOT_FOUND" },
  { pattern: /not.?found/i, code: "RECIPIENT_NOT_FOUND" },
  { pattern: /undeliverable/i, code: "RECIPIENT_NOT_FOUND" },
  { pattern: /mailbox.?not.?found/i, code: "RECIPIENT_NOT_FOUND" },

  // Invalid content
  { pattern: /content/i, code: "INVALID_CONTENT" },
  { pattern: /spam/i, code: "INVALID_CONTENT" },
  { pattern: /blocked/i, code: "INVALID_CONTENT" },

  // API key issues
  { pattern: /api.?key/i, code: "INVALID_API_KEY" },
  { pattern: /unauthorized/i, code: "INVALID_API_KEY" },
  { pattern: /authentication/i, code: "INVALID_API_KEY" },
  { pattern: "401", code: "INVALID_API_KEY" },
  { pattern: "403", code: "INVALID_API_KEY" },

  // Sender/domain issues
  { pattern: /from/i, code: "INVALID_SENDER" },
  { pattern: /sender/i, code: "INVALID_SENDER" },
  { pattern: /domain.?not.?verified/i, code: "DOMAIN_NOT_VERIFIED" },
  { pattern: /verification/i, code: "DOMAIN_NOT_VERIFIED" },

  // Service unavailable
  { pattern: /service/i, code: "SERVICE_UNAVAILABLE" },
  { pattern: /timeout/i, code: "SERVICE_UNAVAILABLE" },
  { pattern: /network/i, code: "SERVICE_UNAVAILABLE" },
  { pattern: /connection/i, code: "SERVICE_UNAVAILABLE" },
  { pattern: "500", code: "SERVICE_UNAVAILABLE" },
  { pattern: "502", code: "SERVICE_UNAVAILABLE" },
  { pattern: "503", code: "SERVICE_UNAVAILABLE" },
  { pattern: "504", code: "SERVICE_UNAVAILABLE" },
];

/**
 * Parse a Resend API error and convert it to an EmailSendError
 *
 * This function analyzes the error from Resend and maps it to the appropriate
 * error code with a user-friendly message. It preserves the original error
 * details for debugging purposes.
 *
 * @param error - The error from Resend API (can be Error object, string, or unknown)
 * @param outreachId - Optional outreach ID associated with this send attempt
 * @returns EmailSendError with appropriate code, message, and details
 */
export function handleResendError(
  error: unknown,
  outreachId?: string
): EmailSendError {
  // Extract error message from various error formats
  let errorMessage: string;

  if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === "string") {
    errorMessage = error;
  } else if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    errorMessage = (error as { message: string }).message;
  } else {
    errorMessage = "Unknown error occurred while sending email";
  }

  // Try to match the error message to a known error pattern
  let matchedCode: EmailErrorCode = "EMAIL_SEND_FAILED";

  for (const { pattern, code } of RESEND_ERROR_PATTERNS) {
    if (typeof pattern === "string") {
      if (errorMessage.includes(pattern)) {
        matchedCode = code;
        break;
      }
    } else if (pattern.test(errorMessage)) {
      matchedCode = code;
      break;
    }
  }

  // Get user-friendly message for the matched code
  const userFriendlyMessage = ERROR_MESSAGES[matchedCode];

  // Log the error details for debugging
  console.error(`[EmailSendError] Code: ${matchedCode}, Details: ${errorMessage}`);

  return new EmailSendError(
    userFriendlyMessage,
    matchedCode,
    errorMessage,
    outreachId
  );
}

/**
 * Check if an error is an EmailSendError
 *
 * @param error - Any error value
 * @returns Type guard indicating if error is EmailSendError
 */
export function isEmailSendError(error: unknown): error is EmailSendError {
  return error instanceof EmailSendError;
}

/**
 * Get the appropriate HTTP status code for an email error code
 *
 * @param code - Email error code
 * @returns HTTP status code
 */
export function getHttpStatusForEmailError(code: EmailErrorCode): number {
  switch (code) {
    case "RATE_LIMITED":
      return 429;
    case "RECIPIENT_NOT_FOUND":
      return 400;
    case "INVALID_CONTENT":
      return 400;
    case "INVALID_API_KEY":
      return 503; // Service misconfiguration
    case "INVALID_SENDER":
      return 400;
    case "DOMAIN_NOT_VERIFIED":
      return 400;
    case "SERVICE_UNAVAILABLE":
      return 503;
    case "EMAIL_SEND_FAILED":
    default:
      return 503;
  }
}
