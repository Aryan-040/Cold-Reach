/**
 * Logout API Endpoint
 * 
 * Provides a programmatic way to invalidate the current session.
 * While NextAuth's signOut function handles client-side logout,
 * this endpoint allows server-side session invalidation for API consumers.
 * 
 * Requirements Reference:
 * - 6.6: THE system SHALL provide a logout function that invalidates the current session
 */

import { auth, signOut } from "@/lib/auth";
import { NextResponse } from "next/server";

/**
 * POST /api/auth/logout
 * 
 * Invalidates the current user's session.
 * 
 * @returns {Promise<NextResponse>} JSON response with success status
 * 
 * @example
 * ```typescript
 * const response = await fetch('/api/auth/logout', { method: 'POST' });
 * const data = await response.json();
 * // { success: true, message: "Logged out successfully" }
 * ```
 */
export async function POST() {
  try {
    // Check if user is authenticated
    const session = await auth();
    
    if (!session) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: "UNAUTHORIZED", 
            message: "No active session to invalidate" 
          } 
        },
        { status: 401 }
      );
    }

    // Perform server-side sign out
    // This invalidates the JWT token on the server
    await signOut({ redirect: false });

    return NextResponse.json({
      success: true,
      message: "Logged out successfully"
    });
  } catch (error) {
    console.error("Logout error:", error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: "LOGOUT_FAILED", 
          message: "Failed to logout. Please try again." 
        } 
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/logout
 * 
 * Redirects to login page after clearing session.
 * Useful for simple logout links.
 * 
 * @returns {Promise<NextResponse>} Redirect to login page
 */
export async function GET() {
  try {
    await signOut({ redirect: false });
    
    // Redirect to login page
    return NextResponse.redirect(new URL("/login", process.env.NEXTAUTH_URL || "http://localhost:3000"));
  } catch (error) {
    console.error("Logout redirect error:", error);
    // Even on error, redirect to login
    return NextResponse.redirect(new URL("/login", process.env.NEXTAUTH_URL || "http://localhost:3000"));
  }
}
