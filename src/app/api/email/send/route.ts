/**
 * Email Send API Endpoint
 *
 * POST /api/email/send - Sends an email via Resend and updates outreach status
 *
 * Requirements Reference:
 * - 4.1: WHEN in test mode, redirect all emails to user's own email
 * - 4.2: WHEN sending in test mode, prepend "[TEST] To: {email}" to subject
 * - 4.3: WHEN the user clicks "Send Email", send via configured SMTP (Resend)
 * - 4.4: IF email sending fails, display error, retain as draft, suggest retry
 * - 4.5: WHEN email sent successfully, record timestamp, recipient, subject, body
 * - 4.6: Prevent sending duplicate emails to same founder within 7-day period
 * - 6.4: THE system SHALL protect all API endpoints with authentication middleware
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, type AuthenticatedHandler } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import {
  sendEmail,
  isResendConfigured,
  checkDuplicateOutreach,
  DEFAULT_DUPLICATE_WINDOW_DAYS,
  handleResendError,
  getHttpStatusForEmailError,
  type SendEmailPayload,
  type EmailSendErrorResponse,
} from "@/lib/services/email";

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
 * Error codes as defined in the design document
 */
const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  EMAIL_SEND_FAILED: "EMAIL_SEND_FAILED",
  DUPLICATE_EMAIL: "DUPLICATE_EMAIL",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Request body schema for sending an email
 * Requirement 9.3: Request validation using Zod schemas
 */
const sendEmailSchema = z.object({
  /** ID of the outreach draft to send */
  outreachId: z.string().min(1, "Outreach ID is required"),
  /** Override test mode setting (defaults to environment variable) */
  testMode: z.boolean().optional(),
  /** Bypass duplicate warning (force send even if sent within 7-day window) */
  forceSend: z.boolean().optional(),
});

type SendEmailRequest = z.infer<typeof sendEmailSchema>;

/**
 * Response data for a sent email
 * Matches task specification format
 */
interface SendEmailResponse {
  outreachId: string;
  messageId: string | undefined;
  sentTo: string;
  isTestMode: boolean;
  sentAt: string;
  founder: {
    id: string;
    name: string;
    startup: {
      name: string;
    };
  };
}

/**
 * Duplicate check warning response
 */
interface DuplicateWarningResponse {
  warning: string;
  lastSentAt: string;
  daysRemaining: number;
  founderId: string;
  founderName: string;
}

/**
 * POST /api/email/send
 *
 * Sends an email from an existing outreach draft via Resend.
 * Updates the outreach status to SENT upon successful delivery.
 *
 * Request Body:
 * - outreachId: string (required) - The ID of the draft to send
 * - testMode: boolean (optional) - Override test mode setting
 *
 * Response (success):
 * - id: string - Outreach ID
 * - status: "SENT"
 * - sentAt: string - ISO timestamp
 * - messageId: string - Resend message ID
 * - recipient: { email, wasTestMode }
 * - founder: { id, name, startup }
 *
 * Response (duplicate warning):
 * - Returns warning if email sent to same founder within 7 days
 *
 * Requirements:
 * - 4.1, 4.2: Test mode support
 * - 4.3: Send via Resend
 * - 4.5: Record sent email details
 * - 4.6: Duplicate prevention
 *
 * @returns JSON response with sent email details or error
 */
const handler: AuthenticatedHandler = async (req, session) => {
  try {
    const userId = session.user.id;

    // Check if Resend is configured
    if (!isResendConfigured()) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.EMAIL_SEND_FAILED,
            message:
              "Email service is not configured. Please set RESEND_API_KEY environment variable.",
          },
        },
        { status: 503 }
      );
    }

    // Parse and validate request body
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid JSON in request body",
          },
        },
        { status: 400 }
      );
    }

    const zodResult = sendEmailSchema.safeParse(body);
    if (!zodResult.success) {
      const details: Record<string, string[]> = {};
      zodResult.error.issues.forEach((issue) => {
        const field = issue.path.join(".");
        if (!details[field]) {
          details[field] = [];
        }
        details[field].push(issue.message);
      });

      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid request data",
            details,
          },
        },
        { status: 400 }
      );
    }

    const { outreachId, testMode, forceSend } = zodResult.data as SendEmailRequest;

    // Fetch the outreach draft
    const outreach = await db.orm.public.Outreach.where({ id: outreachId }).first();

    if (!outreach) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Outreach draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Verify ownership
    if (outreach.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Outreach draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Check if already sent
    if (outreach.status === "SENT") {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "This email has already been sent",
          },
        },
        { status: 400 }
      );
    }

    // Check if soft deleted
    if (outreach.deletedAt !== null) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Outreach draft has been deleted",
          },
        },
        { status: 404 }
      );
    }

    // Fetch the founder
    const founder = await db.orm.public.Founder.where({
      id: outreach.founderId,
    }).first();

    if (!founder) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Founder not found",
          },
        },
        { status: 404 }
      );
    }

    // Check if founder has an email
    if (!founder.email) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Founder does not have an email address configured",
          },
        },
        { status: 400 }
      );
    }

    // Fetch the startup for the response
    const startup = await db.orm.public.Startup.where({
      id: founder.startupId,
    }).first();

    if (!startup) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Startup data not found for founder",
          },
        },
        { status: 500 }
      );
    }

    // Requirement 4.6: Check for duplicate email within 7-day window
    // Skip duplicate check if forceSend is true
    if (!forceSend) {
      const duplicateCheck = await checkDuplicateOutreach(userId, founder.id, DEFAULT_DUPLICATE_WINDOW_DAYS);

      if (duplicateCheck.isDuplicate) {
        const daysAgo = DEFAULT_DUPLICATE_WINDOW_DAYS - (duplicateCheck.daysRemaining || 0);
        const warningResponse: DuplicateWarningResponse = {
          warning: `You sent an email to ${founder.name} ${daysAgo} day(s) ago. Please wait ${duplicateCheck.daysRemaining} more day(s) before sending another email, or use forceSend to bypass this warning.`,
          lastSentAt: (duplicateCheck.lastSentAt as Date).toISOString(),
          daysRemaining: duplicateCheck.daysRemaining as number,
          founderId: founder.id,
          founderName: founder.name,
        };

        return NextResponse.json<APIResponse<DuplicateWarningResponse>>(
          {
            success: false,
            error: {
              code: ERROR_CODES.DUPLICATE_EMAIL,
              message: warningResponse.warning,
            },
            data: warningResponse,
          },
          { status: 429 }
        );
      }
    }

    // Get user's email for replyTo
    const user = await db.orm.public.User.where({ id: userId }).first();
    const userEmail = user?.email;

    // Build email payload
    const emailPayload: SendEmailPayload = {
      to: founder.email,
      subject: outreach.subject,
      body: outreach.body,
      replyTo: userEmail || undefined,
    };

    // Send the email via Resend
    // testMode parameter: undefined means use environment setting
    const sendResult = await sendEmail(emailPayload, testMode);

    if (!sendResult.success) {
      // Requirement 4.4: If sending fails, retain as draft and return structured error
      // The outreach status remains as DRAFT (no changes made)
      // Parse the error using handleResendError for structured response
      const emailError = handleResendError(
        sendResult.error || "Failed to send email",
        outreachId
      );

      // Log the error for debugging/monitoring
      console.error("[Email Send Failed]", {
        outreachId,
        userId,
        founderId: founder.id,
        errorCode: emailError.code,
        errorMessage: emailError.message,
        errorDetails: emailError.details,
      });

      // Return structured error response following Task 43 specification
      const errorResponse: EmailSendErrorResponse = emailError.toResponse(true);
      const httpStatus = getHttpStatusForEmailError(emailError.code);

      return NextResponse.json<EmailSendErrorResponse>(errorResponse, {
        status: httpStatus,
      });
    }

    // Requirement 4.5: Record the timestamp and update status to SENT
    const sentAt = new Date();

    // Update outreach record to SENT status
    await db.orm.public.Outreach
      .where({ id: outreachId })
      .update({
        status: "SENT",
        sentAt: sentAt,
      });

    // Determine if test mode was used
    const wasTestMode =
      testMode !== undefined
        ? testMode
        : process.env.TEST_MODE !== "false";

    // Determine the actual recipient email
    const sentToEmail = wasTestMode ? (userEmail || founder.email) : founder.email;

    // Build success response matching task specification format
    const responseData: SendEmailResponse = {
      outreachId,
      messageId: sendResult.messageId,
      sentTo: sentToEmail,
      isTestMode: wasTestMode,
      sentAt: sentAt.toISOString(),
      founder: {
        id: founder.id,
        name: founder.name,
        startup: {
          name: startup.name,
        },
      },
    };

    return NextResponse.json<APIResponse<SendEmailResponse>>(
      {
        success: true,
        data: responseData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error sending email:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while sending the email",
        },
      },
      { status: 500 }
    );
  }
};

export const POST = withAuth(handler);
