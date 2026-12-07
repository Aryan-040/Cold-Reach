/**
 * NextAuth.js Type Declarations
 * 
 * This module extends the default NextAuth.js types to include
 * custom user properties used in the Cold Email Tool.
 * 
 * Requirements Reference:
 * - 6.2: THE system SHALL provide secure login with password hashing (bcrypt) and JWT session tokens
 * - 6.3: WHEN a user logs in, THE system SHALL create a session valid for 7 days with refresh token support
 */

import "next-auth";
import { DefaultSession, DefaultUser } from "next-auth";
import { DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  /**
   * Extended User type for NextAuth.js
   * Includes custom fields from our User model
   */
  interface User extends DefaultUser {
    id: string;
    email: string;
    name?: string | null;
  }

  /**
   * Extended Session type for NextAuth.js
   * Includes user ID in the session for easy access
   */
  interface Session extends DefaultSession {
    user: {
      id: string;
      email: string;
      name?: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  /**
   * Extended JWT type for NextAuth.js
   * Includes user ID and email for use in session callbacks
   */
  interface JWT extends DefaultJWT {
    id: string;
    email: string;
    name?: string | null;
  }
}
