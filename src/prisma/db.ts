/**
 * Prisma Database Client
 * 
 * This module exports the database client instance for the Cold Email Tool.
 * It connects to Neon PostgreSQL using the DATABASE_URL environment variable.
 * 
 * Requirements Reference: 7.1 - THE system SHALL use Prisma ORM connected to Neon PostgreSQL database
 * 
 * Usage (Prisma 8 API):
 * ```typescript
 * import { db } from '@/prisma/db';
 * 
 * // Query users
 * const users = await db.orm.public.User.all();
 * 
 * // Find user by email
 * const user = await db.orm.public.User
 *   .where({ email: 'user@example.com' })
 *   .first();
 * 
 * // Create a new user
 * const user = await db.orm.public.User.insert({
 *   email: 'user@example.com',
 *   name: 'John Doe',
 *   passwordHash: 'hashed_password'
 * });
 * ```
 */

import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

// Initialize the contract from the generated JSON schema
export const contract = contractFromJson<Contract>(contractJson);

/**
 * Database client instance
 * 
 * Uses connection pooling compatible with serverless environments (Vercel, Neon).
 * The connection string is read from DATABASE_URL environment variable.
 * 
 * Access models via: db.orm.public.<ModelName>
 * Example: db.orm.public.User, db.orm.public.Founder, etc.
 */
export const db = postgres({
  contract,
  url: process.env['DATABASE_URL']!,
});

// Re-export for convenience
export default db;
