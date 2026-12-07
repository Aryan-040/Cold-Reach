/**
 * Authentication Validation Schemas
 * 
 * This module provides Zod schemas for validating authentication-related inputs.
 * 
 * Requirements Reference:
 * - 6.1: THE system SHALL provide email/password registration with email verification
 * - 6.2: THE system SHALL provide secure login with password hashing (bcrypt) and JWT session tokens
 * - 9.3: THE system SHALL implement request validation using Zod schemas for all POST/PUT endpoints
 */

import { z } from "zod";

/**
 * Registration schema
 * Validates user registration input
 * 
 * @example
 * ```typescript
 * const result = registerSchema.safeParse({
 *   email: "user@example.com",
 *   password: "SecurePass123",
 *   name: "John Doe"
 * });
 * ```
 */
export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2, "Name must be at least 2 characters").optional(),
});

/**
 * Login schema
 * Validates user login input
 */
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

/**
 * Password reset request schema
 * Validates password reset request input
 */
export const passwordResetRequestSchema = z.object({
  email: z.string().email("Invalid email address"),
});

/**
 * Password reset confirmation schema
 * Validates password reset confirmation input
 */
export const passwordResetConfirmSchema = z.object({
  token: z.string().min(1, "Token is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

/**
 * Type exports for use in API routes
 */
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PasswordResetRequestInput = z.infer<typeof passwordResetRequestSchema>;
export type PasswordResetConfirmInput = z.infer<typeof passwordResetConfirmSchema>;
