/**
 * NextAuth.js v5 Base Configuration
 * 
 * This module contains the base auth configuration that can be used in middleware
 * (Edge runtime). It does NOT include any database imports to avoid issues with
 * Node.js-specific modules in Edge runtime.
 * 
 * The actual authorize logic with database access is in auth.ts which is only
 * used in Node.js runtime (API routes).
 * 
 * Requirements Reference:
 * - 6.4: THE system SHALL protect all API endpoints (except login/register) with authentication middleware
 * - 6.5: IF an unauthorized request is made to a protected endpoint, THEN THE system SHALL return a 401 status code and redirect to login
 */

import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";

/**
 * Public routes that don't require authentication
 * These paths (and their sub-paths) are accessible without login
 */
export const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

/**
 * Public API routes that don't require authentication
 * These API endpoints are accessible without a valid session
 */
export const PUBLIC_API_ROUTES = [
  "/api/auth",
  "/api/health",
];

/**
 * Check if a path is a public route
 * 
 * @param pathname - The URL pathname to check
 * @returns True if the route is public, false otherwise
 */
export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

/**
 * Check if a path is a public API route
 * 
 * @param pathname - The URL pathname to check
 * @returns True if the API route is public, false otherwise
 */
export function isPublicApiRoute(pathname: string): boolean {
  return PUBLIC_API_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

/**
 * Check if a path is an API route
 * 
 * @param pathname - The URL pathname to check
 * @returns True if the path is an API route, false otherwise
 */
export function isApiRoute(pathname: string): boolean {
  return pathname.startsWith("/api/");
}

/**
 * Base NextAuth.js Configuration for Middleware
 * 
 * This configuration is Edge-compatible and contains only the route protection logic.
 * Database operations are handled separately in auth.ts for Node.js runtime.
 */
export const authConfig: NextAuthConfig = {
  /**
   * Providers are configured in auth.ts with database access
   * This placeholder is required by NextAuth
   */
  providers: [],

  /**
   * Session configuration
   * - Uses JWT strategy for stateless session management
   * - 7-day expiry as per requirement 6.3
   */
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
  },

  /**
   * Page configuration
   * - Custom sign-in page at /login
   * - Error page for authentication errors
   */
  pages: {
    signIn: "/login",
    error: "/login", // Redirect auth errors to login page
  },

  /**
   * Callbacks for route protection
   */
  callbacks: {
    /**
     * Authorized Callback
     * Determines if a request is authorized.
     * Used by middleware for route protection.
     * 
     * Requirements:
     * - 6.4: Protect all API endpoints (except login/register) with authentication middleware
     * - 6.5: Return 401 for unauthorized API requests, redirect to login for pages
     */
    async authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = request.nextUrl;

      // Allow static assets and Next.js internals
      const isStaticOrInternal = 
        pathname.startsWith("/_next") ||
        pathname.startsWith("/favicon") ||
        pathname.includes(".");

      if (isStaticOrInternal) {
        return true;
      }

      // Check if this is an API route
      const isApi = isApiRoute(pathname);

      // Check if route is public
      const isPublic = isApi ? isPublicApiRoute(pathname) : isPublicRoute(pathname);

      // Allow public routes without authentication
      if (isPublic) {
        return true;
      }

      // For authenticated users, allow all routes
      if (isLoggedIn) {
        return true;
      }

      // For unauthenticated users on protected API routes:
      // Return a 401 response with JSON body (Requirement 6.5)
      if (isApi) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: "UNAUTHORIZED", 
              message: "Authentication required" 
            } 
          },
          { status: 401 }
        );
      }

      // For unauthenticated users on protected pages:
      // Return false to trigger redirect to login page
      return false;
    },
  },

  /**
   * Trust the host header from the request
   * Required for proper URL generation in production
   */
  trustHost: true,
};
