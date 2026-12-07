/**
 * User Registration API Endpoint
 * 
 * POST /api/auth/register
 * Creates a new user account with email validation and bcrypt password hashing.
 * 
 * Requirements Reference:
 * - 6.1: THE system SHALL provide email/password registration with email verification
 * - 6.2: THE system SHALL provide secure login with password hashing (bcrypt) and JWT session tokens
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validators/auth";
import { validateEmail, validatePassword, hashPassword } from "@/lib/auth-utils";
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
  DUPLICATE_EMAIL: "DUPLICATE_EMAIL",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * POST /api/auth/register
 * 
 * Creates a new user account with the following steps:
 * 1. Validate input using Zod schema
 * 2. Validate email format using validateEmail
 * 3. Validate password strength using validatePassword
 * 4. Check if user already exists (by email)
 * 5. Hash password using hashPassword (bcrypt with 12 rounds)
 * 6. Create user in database using Prisma
 * 7. Return success response (don't include passwordHash)
 * 
 * @param request - The incoming request with JSON body { email, password, name? }
 * @returns JSON response with success status and user data or error
 */
export async function POST(request: NextRequest): Promise<NextResponse<APIResponse>> {
  try {
    // Parse request body
    const body = await request.json();

    // 1. Validate input using Zod schema
    const zodResult = registerSchema.safeParse(body);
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

    const { email, password, name } = zodResult.data;

    // 2. Validate email format using validateEmail from auth-utils
    if (!validateEmail(email)) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid email format",
            details: { email: ["Please provide a valid email address"] },
          },
        },
        { status: 400 }
      );
    }

    // 3. Validate password strength using validatePassword from auth-utils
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

    // 4. Check if user already exists (by email)
    const existingUser = await db.orm.public.User
      .where({ email: email.toLowerCase() })
      .first();

    if (existingUser) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.DUPLICATE_EMAIL,
            message: "An account with this email already exists",
          },
        },
        { status: 409 }
      );
    }

    // 5. Hash password using hashPassword (bcrypt with 12 rounds)
    const passwordHash = await hashPassword(password);

    // 6. Create user in database using Prisma
    const newUser = await db.orm.public.User.create({
      email: email.toLowerCase(),
      passwordHash,
      name: name || null,
    });

    // 7. Return success response (don't include passwordHash)
    return NextResponse.json<APIResponse>(
      {
        success: true,
        data: {
          id: newUser.id,
          email: newUser.email,
          name: newUser.name,
          createdAt: newUser.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);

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
