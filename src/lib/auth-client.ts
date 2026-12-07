/**
 * Client-side Authentication Utilities
 * 
 * This module provides helper functions for authentication operations
 * that run in the browser. These are designed for use in client components.
 * 
 * Note: This file is separate from auth-utils.ts because it needs to be
 * client-side compatible (no bcrypt or other Node.js-only modules).
 * 
 * Requirements Reference:
 * - 6.2: THE system SHALL provide secure login with password hashing (bcrypt) and JWT session tokens
 * - 6.3: WHEN a user logs in, THE system SHALL create a session valid for 7 days with refresh token support
 * - 6.6: THE system SHALL provide a logout function that invalidates the current session
 */

"use client";

import { signIn, signOut } from "next-auth/react";

/**
 * Result type for login operation
 */
export interface LoginResult {
  success: boolean;
  error?: string;
}

/**
 * Login a user with email and password
 * 
 * Uses NextAuth.js signIn function with the credentials provider.
 * Does not redirect on success - allows the calling component to handle navigation.
 * 
 * @param email - User's email address
 * @param password - User's password
 * @returns Login result with success boolean and optional error message
 * 
 * @example
 * ```typescript
 * const result = await loginUser("user@example.com", "password123");
 * if (result.success) {
 *   // Redirect to dashboard
 *   router.push("/dashboard");
 * } else {
 *   // Show error message
 *   setError(result.error || "Login failed");
 * }
 * ```
 */
export async function loginUser(email: string, password: string): Promise<LoginResult> {
  try {
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      // Map common NextAuth errors to user-friendly messages
      const errorMessage = mapAuthError(result.error);
      return { success: false, error: errorMessage };
    }

    if (result?.ok) {
      return { success: true };
    }

    return { success: false, error: "An unexpected error occurred" };
  } catch (error) {
    console.error("Login error:", error);
    return { success: false, error: "Failed to connect to authentication service" };
  }
}

/**
 * Logout the current user
 * 
 * Uses NextAuth.js signOut function to invalidate the session.
 * Redirects to the login page by default.
 * 
 * @param redirectUrl - Optional URL to redirect to after logout (default: "/login")
 * 
 * @example
 * ```typescript
 * // Logout and redirect to login page
 * await logoutUser();
 * 
 * // Logout and redirect to home page
 * await logoutUser("/");
 * ```
 */
export async function logoutUser(redirectUrl: string = "/login"): Promise<void> {
  await signOut({ redirect: true, callbackUrl: redirectUrl });
}

/**
 * Logout without redirect
 * 
 * Useful when you want to handle the redirect yourself or update UI state first.
 * 
 * @returns Sign out result
 */
export async function logoutUserNoRedirect(): Promise<void> {
  await signOut({ redirect: false });
}

/**
 * Map NextAuth error codes to user-friendly messages
 * 
 * @param errorCode - The error code from NextAuth
 * @returns User-friendly error message
 */
function mapAuthError(errorCode: string): string {
  const errorMessages: Record<string, string> = {
    "CredentialsSignin": "Invalid email or password",
    "SessionRequired": "Please sign in to continue",
    "OAuthSignin": "Error signing in with OAuth provider",
    "OAuthCallback": "Error in OAuth callback",
    "OAuthCreateAccount": "Could not create OAuth account",
    "EmailCreateAccount": "Could not create email account",
    "Callback": "Error in callback",
    "OAuthAccountNotLinked": "Account already exists with different credentials",
    "EmailSignin": "Error sending email",
    "default": "An authentication error occurred",
  };

  return errorMessages[errorCode] || errorMessages["default"];
}
