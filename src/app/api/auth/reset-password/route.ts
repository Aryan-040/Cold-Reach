/**
 * Reset Password API Endpoint
 * 
 * POST /api/auth/reset-password
 * Completes password reset by validating token and updating password.
 * 
 * Requirements Reference:
 * - 6.7: THE system SHALL provide password reset functionality via email link
 * - 6.2: THE system SHALL provide secure login with password hashing (bcrypt)
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { passwordResetConfirmSchema } from "@/lib/validators/auth";
import { hashPassword, validatePassword } from "@/lib/auth-utils";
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
  INVALID_TOKEN: "INVALID_TOKEN",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Hash the reset token for comparison
 * 
 * @param token - The plain text token from the user
 * @returns SHA-256 hash of the token
 */
function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * POST /api/auth/reset-password
 * 
 * Completes password reset with the following steps:
 * 1. Validate input using Zod schema
 * 2. Validate password strength
 * 3. Hash the token and find it in the database
 * 4. Check if token exists
 * 5. Check if token has expired
 * 6. Hash the new password
 * 7. Update user's password in database
 * 8. Delete the used token
 * 9. Return success response
 * 
 * @param request - The incoming request with JSON body { token, password }
 * @returns JSON response with success status
 */
export async function POST(request: NextRequest): Promise<NextResponse<APIResponse>> {
  try {
    // Parse request body
    const body = await request.json();

    // 1. Validate input using Zod schema
    const zodResult = passwordResetConfirmSchema.safeParse(body);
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

    const { token, password } = zodResult.data;

    // 2. Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Password does not meet security requirements",
            details: { password: passwordValidation.errors },
          },
        },
        { status: 400 }
      );
    }

    // 3. Hash the token and find it in the database
    const tokenHash = hashToken(token);
    
    const resetToken = await db.orm.public.PasswordResetToken
      .where({ tokenHash })
      .first();

    // 4. Check if token exists
    if (!resetToken) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INVALID_TOKEN,
            message: "Invalid or expired reset token. Please request a new password reset.",
          },
        },
        { status: 400 }
      );
    }

    // 5. Check if token has expired
    if (new Date() > new Date(resetToken.expiresAt)) {
      // Delete the expired token
      await db.orm.public.PasswordResetToken.where({ id: resetToken.id }).delete();
      
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.TOKEN_EXPIRED,
            message: "This reset link has expired. Please request a new password reset.",
          },
        },
        { status: 400 }
      );
    }

    // 6. Hash the new password
    const passwordHash = await hashPassword(password);

    // 7. Update user's password in database
    await db.orm.public.User.where({ id: resetToken.userId }).update({
      passwordHash,
    });

    // 8. Delete the used token (and any other tokens for this user)
    await db.orm.public.PasswordResetToken
      .where({ userId: resetToken.userId })
      .delete();

    // 9. Return success response
    return NextResponse.json<APIResponse>(
      {
        success: true,
        data: {
          message: "Your password has been reset successfully. You can now log in with your new password.",
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Reset password error:", error);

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
