/**
 * Database Utilities Index
 * 
 * This module provides a central export point for all database-related utilities.
 * 
 * Exports:
 * - Prisma database client (db, contract)
 * - Soft delete utilities for GDPR-compliant data management
 * 
 * Requirements Reference:
 * - 7.1: THE system SHALL use Prisma ORM connected to Neon PostgreSQL database
 * - 7.6: THE system SHALL implement soft delete for User and Outreach records
 */

// Re-export database client from main db module
export { db, contract } from '@/prisma/db';

// Export soft delete utilities
export {
  softDeleteFilter,
  notDeleted,
  onlyDeleted,
  isDeleted,
  isActive,
  softDeleteRecord,
  restoreRecord,
  getSoftDeleteData,
  getRestoreData,
} from './soft-delete';

// Export types
export type { SoftDeletable, PrismaModel } from './soft-delete';
