/**
 * Database Client Export
 * 
 * This module re-exports the Prisma database client for use throughout the application.
 * It provides a convenient import path for accessing the database.
 * 
 * Requirements Reference: 7.1 - THE system SHALL use Prisma ORM connected to Neon PostgreSQL database
 * 
 * Usage (Prisma 8 API):
 * ```typescript
 * import { db } from '@/lib/db';
 * 
 * // Find user by email
 * const user = await db.orm.public.User
 *   .where({ email: 'user@example.com' })
 *   .first();
 * 
 * // Get all founders
 * const founders = await db.orm.public.Founder.all();
 * ```
 */

export { db, contract } from '@/prisma/db';
