/**
 * NextAuth.js API Route Handler
 * 
 * This file exports the NextAuth.js handlers for the catch-all route
 * /api/auth/[...nextauth]. It handles all authentication-related
 * HTTP requests including:
 * - GET /api/auth/signin - Sign in page
 * - POST /api/auth/signin - Sign in with credentials
 * - GET /api/auth/signout - Sign out page
 * - POST /api/auth/signout - Sign out action
 * - GET /api/auth/session - Get current session
 * - GET /api/auth/csrf - Get CSRF token
 * - GET /api/auth/providers - List available providers
 * 
 * Requirements Reference:
 * - 6.2: THE system SHALL provide secure login with password hashing (bcrypt) and JWT session tokens
 * - 6.3: WHEN a user logs in, THE system SHALL create a session valid for 7 days with refresh token support
 * - 6.6: THE system SHALL provide a logout function that invalidates the current session
 */

import { handlers } from "@/lib/auth";

export const { GET, POST } = handlers;
