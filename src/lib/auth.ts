/**
 * NextAuth.js v5 Configuration
 * 
 * This module configures authentication for the Cold Email Tool using
 * NextAuth.js v5 with Credentials provider for email/password login.
 * 
 * This file is for Node.js runtime only (API routes, server components).
 * For Edge runtime (middleware), use auth.config.ts instead.
 * 
 * Requirements Reference:
 * - 6.1: THE system SHALL provide email/password registration with email verification
 * - 6.2: THE system SHALL provide secure login with password hashing (bcrypt) and JWT session tokens
 * - 6.3: WHEN a user logs in, THE system SHALL create a session valid for 7 days with refresh token support
 * - 6.4: THE system SHALL protect all API endpoints (except login/register) with authentication middleware
 * - 6.5: IF an unauthorized request is made to a protected endpoint, THEN THE system SHALL return a 401 status code and redirect to login
 * - 6.6: THE system SHALL provide a logout function that invalidates the current session
 */

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { db } from "@/lib/db";
import { authConfig } from "@/lib/auth.config";
import type { NextAuthConfig } from "next-auth";

/**
 * Full NextAuth.js Configuration for Node.js Runtime
 * 
 * Extends the base config with Credentials provider and database access.
 * This configuration includes the actual authorize logic with bcrypt verification.
 */
const fullAuthConfig: NextAuthConfig = {
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "email@example.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        // Validate credentials are present
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        try {
          // Find user by email using Prisma 8 API
          // Query: db.orm.public.User.where({email}).first()
          const user = await db.orm.public.User
            .where({ email: email })
            .first();

          // User not found
          if (!user) {
            return null;
          }

          // Check if user is soft-deleted
          if (user.deletedAt) {
            return null;
          }

          // Verify password using bcrypt
          const isValidPassword = await bcrypt.compare(password, user.passwordHash);
          
          if (!isValidPassword) {
            return null;
          }

          // Return user object for session
          return {
            id: user.id,
            email: user.email,
            name: user.name,
          };
        } catch (error) {
          console.error("Error during authentication:", error);
          return null;
        }
      },
    }),
  ],

  /**
   * JWT configuration
   * - 7-day expiry to match session duration
   */
  jwt: {
    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
  },

  /**
   * Callbacks for customizing JWT and session behavior
   */
  callbacks: {
    ...authConfig.callbacks,
    
    /**
     * JWT Callback
     * Called when JWT is created or updated.
     * Adds user ID and email to the token for use in session callback.
     */
    async jwt({ token, user }) {
      // On initial sign in, add user data to token
      if (user) {
        token.id = user.id;
        token.email = user.email!;
        token.name = user.name;
      }
      return token;
    },

    /**
     * Session Callback
     * Called when session is accessed.
     * Copies user data from JWT to session for client access.
     */
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string | null;
      }
      return session;
    },
  },

  /**
   * Enable debug mode in development
   */
  debug: process.env.NODE_ENV === "development",
};

/**
 * NextAuth.js handlers and utilities
 * 
 * Exports:
 * - handlers: GET and POST route handlers for /api/auth/[...nextauth]
 * - signIn: Server-side sign in function
 * - signOut: Server-side sign out function
 * - auth: Server-side session getter
 */
export const { handlers, signIn, signOut, auth } = NextAuth(fullAuthConfig);

// Re-export the base config for middleware
export { authConfig } from "@/lib/auth.config";
