/**
 * Forgot Password API Endpoint
 * 
 * POST /api/auth/forgot-password
 * Initiates password reset by generating a secure reset token and sending an email link.
 * 
 * Requirements Reference:
 * - 6.7: THE system SHALL provide password reset functionality via email link
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { passwordResetRequestSchema } from "@/lib/validators/auth";
import { db } from "@/prisma/db";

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
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Token expiry duration (1 hour)
 */
const TOKEN_EXPIRY_MS = 60 * 60 * 1000;

/**
 * Generate a secure random token
 * Uses crypto.randomBytes for cryptographic security
 * 
 * @returns A 32-byte hex string token
 */
function generateSecureToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Hash the reset token for secure storage
 * We store the hash instead of the plain token for security
 * 
 * @param token - The plain text token
 * @returns SHA-256 hash of the token
 */
function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * POST /api/auth/forgot-password
 * 
 * Initiates password reset with the following steps:
 * 1. Validate input using Zod schema
 * 2. Look up user by email (don't reveal if user exists)
 * 3. If user exists:
 *    a. Delete any existing reset tokens for this user
 *    b. Generate a secure reset token
 *    c. Store token hash and expiry in database
 *    d. Send email with reset link (mocked for now)
 * 4. Return success response regardless of whether user exists (security)
 * 
 * @param request - The incoming request with JSON body { email }
 * @returns JSON response with success status
 */
export async function POST(request: NextRequest): Promise<NextResponse<APIResponse>> {
  try {
    // Parse request body
    const body = await request.json();

    // 1. Validate input using Zod schema
    const zodResult = passwordResetRequestSchema.safeParse(body);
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
            message: "Invalid input data",
            details,
          },
        },
        { status: 400 }
      );
    }

    const { email } = zodResult.data;
    const normalizedEmail = email.toLowerCase();

    // 2. Look up user by email
    const user = await db.orm.public.User
      .where({ email: normalizedEmail })
      .first();

    // 3. If user exists, create reset token
    if (user) {
      // 3a. Delete any existing reset tokens for this user
      await db.orm.public.PasswordResetToken
        .where({ userId: user.id })
        .delete();

      // 3b. Generate a secure reset token
      const resetToken = generateSecureToken();
      const tokenHash = hashToken(resetToken);

      // 3c. Store token hash and expiry in database (1 hour expiry)
      const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_MS);
      
      await db.orm.public.PasswordResetToken.create({
        userId: user.id,
        tokenHash,
        expiresAt,
      });

      // 3d. Send email with reset link
      // Note: Since SMTP is not configured, we log the reset link to console for testing
      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?token=${resetToken}`;
      
      console.log("=".repeat(60));
      console.log("PASSWORD RESET LINK (for testing - no SMTP configured)");
      console.log("=".repeat(60));
      console.log(`Email: ${normalizedEmail}`);
      console.log(`Reset URL: ${resetUrl}`);
      console.log(`Token: ${resetToken}`);
      console.log(`Expires: ${expiresAt.toISOString()}`);
      console.log("=".repeat(60));

      // TODO: When SMTP is configured, send email using Resend:
      // await resend.emails.send({
      //   from: 'noreply@yourdomain.com',
      //   to: normalizedEmail,
      //   subject: 'Reset Your Password',
      //   html: `<p>Click <a href="${resetUrl}">here</a> to reset your password. This link expires in 1 hour.</p>`
      // });
    }

    // 4. Return success response regardless of whether user exists (security best practice)
    // This prevents email enumeration attacks
    return NextResponse.json<APIResponse>(
      {
        success: true,
        data: {
          message: "If an account with that email exists, a password reset link has been sent.",
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Forgot password error:", error);

    // Handle JSON parsing errors
    if (error instanceof SyntaxError) {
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

    // Handle other errors
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred. Please try again later.",
        },
      },
      { status: 500 }
    );
  }
}
