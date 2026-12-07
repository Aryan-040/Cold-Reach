/**
 * Authentication Utility Functions
 * 
 * This module provides helper functions for authentication operations
 * that can be used in both server and client components.
 * 
 * Requirements Reference:
 * - 6.2: THE system SHALL provide secure login with password hashing (bcrypt) and JWT session tokens
 * - 6.4: THE system SHALL protect all API endpoints (except login/register) with authentication middleware
 * - 6.5: IF an unauthorized request is made to a protected endpoint, THEN THE system SHALL return a 401 status code
 * - 6.6: THE system SHALL provide a logout function that invalidates the current session
 */

import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import type { Session } from "next-auth";

/**
 * Number of salt rounds for bcrypt hashing
 * As per design document: "bcrypt for password hashing (12 rounds)"
 */
export const BCRYPT_SALT_ROUNDS = 12;

/**
 * Hash a password using bcrypt
 * 
 * @param password - The plain text password to hash
 * @returns The hashed password
 * 
 * @example
 * ```typescript
 * const hashedPassword = await hashPassword("mySecurePassword123");
 * ```
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

/**
 * Verify a password against a hash
 * 
 * @param password - The plain text password to verify
 * @param hash - The hashed password to compare against
 * @returns True if the password matches, false otherwise
 * 
 * @example
 * ```typescript
 * const isValid = await verifyPassword("myPassword", user.passwordHash);
 * ```
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Session duration in days
 * As per requirement 6.3: "session valid for 7 days"
 */
export const SESSION_DURATION_DAYS = 7;

/**
 * Session duration in seconds
 */
export const SESSION_DURATION_SECONDS = SESSION_DURATION_DAYS * 24 * 60 * 60;

/**
 * Password validation rules
 */
export const PASSWORD_RULES = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: false, // Optional for better UX
};

/**
 * Validate password strength
 * 
 * @param password - The password to validate
 * @returns Object with isValid boolean and array of error messages
 * 
 * @example
 * ```typescript
 * const { isValid, errors } = validatePassword("weak");
 * // isValid: false
 * // errors: ["Password must be at least 8 characters", ...]
 * ```
 */
export function validatePassword(password: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < PASSWORD_RULES.minLength) {
    errors.push(`Password must be at least ${PASSWORD_RULES.minLength} characters`);
  }

  if (PASSWORD_RULES.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }

  if (PASSWORD_RULES.requireLowercase && !/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (PASSWORD_RULES.requireNumber && !/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  if (PASSWORD_RULES.requireSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push("Password must contain at least one special character");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate email format
 * 
 * @param email - The email to validate
 * @returns True if the email format is valid, false otherwise
 * 
 * @example
 * ```typescript
 * const isValid = validateEmail("user@example.com"); // true
 * const isInvalid = validateEmail("not-an-email"); // false
 * ```
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}


/**
 * Unauthorized Error Response
 * 
 * Standard error response format for unauthorized requests as per design document:
 * { success: boolean, error?: { code: string, message: string } }
 */
export const UNAUTHORIZED_RESPONSE = {
  success: false,
  error: {
    code: "UNAUTHORIZED",
    message: "Authentication required",
  },
} as const;

/**
 * Type for authenticated request handler
 * The handler receives the request and the session with guaranteed user
 */
export type AuthenticatedHandler<T = unknown> = (
  req: Request,
  session: Session & { user: NonNullable<Session["user"]> },
  ...args: unknown[]
) => Promise<NextResponse<T>> | NextResponse<T>;

/**
 * Higher-order function to protect API routes with authentication
 * 
 * This wrapper function checks for a valid session before executing the handler.
 * If no session exists, it returns a 401 Unauthorized response.
 * 
 * Requirements:
 * - 6.4: THE system SHALL protect all API endpoints (except login/register) with authentication middleware
 * - 6.5: IF an unauthorized request is made to a protected endpoint, THEN THE system SHALL return a 401 status code
 * 
 * @param handler - The API route handler to protect
 * @returns A wrapped handler that checks authentication before execution
 * 
 * @example
 * ```typescript
 * // In an API route file (e.g., /api/users/me/route.ts)
 * import { withAuth } from "@/lib/auth-utils";
 * 
 * export const GET = withAuth(async (req, session) => {
 *   // session.user is guaranteed to exist here
 *   const userId = session.user.id;
 *   // ... fetch user data
 *   return NextResponse.json({ success: true, data: userData });
 * });
 * ```
 */
export function withAuth<T = unknown>(handler: AuthenticatedHandler<T>) {
  return async (req: Request, ...args: unknown[]): Promise<NextResponse> => {
    // Get the current session using NextAuth's auth function
    const session = await auth();

    // Check if user is authenticated
    if (!session?.user) {
      return NextResponse.json(UNAUTHORIZED_RESPONSE, { status: 401 });
    }

    // Call the handler with the authenticated session
    // Type assertion is safe here because we checked session.user exists
    return handler(
      req,
      session as Session & { user: NonNullable<Session["user"]> },
      ...args
    );
  };
}

/**
 * Get the authenticated user from the current session
 * 
 * This is a convenience function for getting the current user in server components
 * or API routes. Returns null if not authenticated.
 * 
 * @returns The authenticated user or null
 * 
 * @example
 * ```typescript
 * // In a server component
 * import { getAuthenticatedUser } from "@/lib/auth-utils";
 * 
 * export default async function ProfilePage() {
 *   const user = await getAuthenticatedUser();
 *   if (!user) {
 *     redirect("/login");
 *   }
 *   return <div>Hello, {user.name}</div>;
 * }
 * ```
 */
export async function getAuthenticatedUser() {
  const session = await auth();
  return session?.user ?? null;
}

/**
 * Check if the current request is authenticated
 * 
 * @returns True if authenticated, false otherwise
 * 
 * @example
 * ```typescript
 * const isLoggedIn = await isAuthenticated();
 * ```
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await auth();
  return !!session?.user;
}

/**
 * Require authentication or throw
 * 
 * This function throws an error if not authenticated.
 * Useful in contexts where you need to guarantee authentication.
 * 
 * @throws Error if not authenticated
 * @returns The authenticated session with guaranteed user
 * 
 * @example
 * ```typescript
 * const session = await requireAuth();
 * // session.user is guaranteed to exist
 * ```
 */
export async function requireAuth(): Promise<Session & { user: NonNullable<Session["user"]> }> {
  const session = await auth();
  
  if (!session?.user) {
    throw new Error("Authentication required");
  }
  
  return session as Session & { user: NonNullable<Session["user"]> };
}
