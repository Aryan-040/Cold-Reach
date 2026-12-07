/**
 * Next.js Middleware for Authentication
 * 
 * This middleware uses NextAuth.js to protect routes based on the
 * authorized callback defined in the auth configuration.
 * 
 * Note: This uses auth.config.ts (Edge-compatible) instead of auth.ts
 * to avoid importing Node.js-specific modules in the Edge runtime.
 * 
 * Requirements Reference:
 * - 6.4: THE system SHALL protect all API endpoints (except login/register) with authentication middleware
 * - 6.5: IF an unauthorized request is made to a protected endpoint, THEN THE system SHALL return a 401 status code and redirect to login
 */

import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

// Export the middleware using NextAuth with Edge-compatible config
export default NextAuth(authConfig).auth;

/**
 * Middleware Matcher Configuration
 * 
 * Defines which routes the middleware should run on.
 * Excludes:
 * - Static files (_next/static)
 * - Image optimization files (_next/image)
 * - Favicon
 * - Public assets (images, etc.)
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files (images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
