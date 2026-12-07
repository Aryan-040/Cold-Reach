/**
 * Soft Delete Utilities
 * 
 * This module provides utility functions for implementing soft delete functionality.
 * Soft delete sets a deletedAt timestamp instead of permanently removing records,
 * allowing for data recovery and GDPR compliance.
 * 
 * Requirements Reference:
 * - 7.6: THE system SHALL implement soft delete for User and Outreach records (deletedAt timestamp)
 * 
 * Usage:
 * ```typescript
 * import { notDeleted, softDeleteFilter, softDeleteRecord, restoreRecord } from '@/lib/db/soft-delete';
 * import { db } from '@/lib/db';
 * 
 * // Filter out soft-deleted records in queries
 * const users = await db.orm.public.User.where(notDeleted()).all();
 * 
 * // Filter an array of records client-side
 * const activeUsers = softDeleteFilter(users);
 * 
 * // Soft delete a user
 * await softDeleteRecord(db.orm.public.User, userId);
 * 
 * // Restore a soft-deleted user
 * await restoreRecord(db.orm.public.User, userId);
 * ```
 */

/**
 * Type definition for records that support soft delete
 * Records must have an optional deletedAt field
 */
export interface SoftDeletable {
  deletedAt: Date | null;
}

/**
 * Prisma model interface for Prisma 8 ORM operations
 * Defines the minimum required methods for soft delete operations
 */
export interface PrismaModel<T extends SoftDeletable> {
  where(filter: { id: string }): {
    update(data: { deletedAt: Date | null }): Promise<T>;
    first(): Promise<T | null>;
  };
}

/**
 * Filter out soft-deleted records from an array
 * 
 * This is a client-side filter for arrays that have already been fetched.
 * Use for post-processing when the query doesn't support filtering.
 * 
 * @param items - Array of records with deletedAt field
 * @returns Array with only non-deleted records (deletedAt is null)
 * 
 * @example
 * const allUsers = await db.orm.public.User.all();
 * const activeUsers = softDeleteFilter(allUsers);
 */
export function softDeleteFilter<T extends SoftDeletable>(items: T[]): T[] {
  return items.filter((item) => item.deletedAt === null);
}

/**
 * Returns a Prisma where clause filter for non-deleted records
 * 
 * Use this in Prisma queries to filter out soft-deleted records.
 * 
 * @returns Object with deletedAt: null for query filtering
 * 
 * @example
 * const activeUsers = await db.orm.public.User
 *   .where({ ...notDeleted(), email: 'user@example.com' })
 *   .first();
 */
export function notDeleted(): { deletedAt: null } {
  return { deletedAt: null };
}

/**
 * Returns a Prisma where clause filter for deleted records only
 * 
 * Use this to query only soft-deleted records (for admin/recovery purposes).
 * 
 * @returns Object with deletedAt: { not: null } filter
 * 
 * @example
 * // Note: Prisma 8 may require different syntax for 'not null' queries
 * // This is a helper to get the filter object
 */
export function onlyDeleted(): { deletedAt: { not: null } } {
  return { deletedAt: { not: null } };
}

/**
 * Check if a record has been soft-deleted
 * 
 * @param record - Record with deletedAt field to check
 * @returns true if the record is soft-deleted, false otherwise
 * 
 * @example
 * const user = await db.orm.public.User.where({ id: userId }).first();
 * if (user && isDeleted(user)) {
 *   console.log('This user has been deleted');
 * }
 */
export function isDeleted<T extends SoftDeletable>(record: T): boolean {
  return record.deletedAt !== null;
}

/**
 * Check if a record is active (not soft-deleted)
 * 
 * @param record - Record with deletedAt field to check
 * @returns true if the record is active, false if deleted
 * 
 * @example
 * const user = await db.orm.public.User.where({ id: userId }).first();
 * if (user && isActive(user)) {
 *   console.log('This user is active');
 * }
 */
export function isActive<T extends SoftDeletable>(record: T): boolean {
  return record.deletedAt === null;
}

/**
 * Soft delete a record by setting deletedAt to current timestamp
 * 
 * This function sets the deletedAt field to the current date/time,
 * marking the record as deleted without removing it from the database.
 * 
 * Note: This is a generic helper. For Prisma 8, you may need to call
 * the update directly on the model with the specific API syntax.
 * 
 * @param model - Prisma model to operate on
 * @param id - ID of the record to soft delete
 * @returns Promise resolving to the updated record
 * @throws Error if record not found or update fails
 * 
 * @example
 * // Using with Prisma 8 directly:
 * await db.orm.public.User
 *   .where({ id: userId })
 *   .update({ deletedAt: new Date() });
 */
export async function softDeleteRecord<T extends SoftDeletable>(
  model: PrismaModel<T>,
  id: string
): Promise<T> {
  return await model.where({ id }).update({ deletedAt: new Date() });
}

/**
 * Restore a soft-deleted record by setting deletedAt to null
 * 
 * This function clears the deletedAt field, restoring the record
 * to active status.
 * 
 * Note: This is a generic helper. For Prisma 8, you may need to call
 * the update directly on the model with the specific API syntax.
 * 
 * @param model - Prisma model to operate on
 * @param id - ID of the record to restore
 * @returns Promise resolving to the updated record
 * @throws Error if record not found or update fails
 * 
 * @example
 * // Using with Prisma 8 directly:
 * await db.orm.public.User
 *   .where({ id: userId })
 *   .update({ deletedAt: null });
 */
export async function restoreRecord<T extends SoftDeletable>(
  model: PrismaModel<T>,
  id: string
): Promise<T> {
  return await model.where({ id }).update({ deletedAt: null });
}

/**
 * Get the soft delete data object for updating a record
 * 
 * Returns the data object to pass to Prisma update for soft deletion.
 * 
 * @returns Object with deletedAt set to current timestamp
 * 
 * @example
 * await db.orm.public.User
 *   .where({ id: userId })
 *   .update(getSoftDeleteData());
 */
export function getSoftDeleteData(): { deletedAt: Date } {
  return { deletedAt: new Date() };
}

/**
 * Get the restore data object for updating a record
 * 
 * Returns the data object to pass to Prisma update for restoring a record.
 * 
 * @returns Object with deletedAt set to null
 * 
 * @example
 * await db.orm.public.User
 *   .where({ id: userId })
 *   .update(getRestoreData());
 */
export function getRestoreData(): { deletedAt: null } {
  return { deletedAt: null };
}
