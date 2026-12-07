/**
 * Duplicate Email Prevention Service
 *
 * Provides logic to prevent sending duplicate emails to founders.
 * Implements two types of duplicate detection:
 * 1. Time-window based: Same user + founder within configurable days
 * 2. Content-hash based: Exact same email content (any recipient)
 *
 * Requirements Reference:
 * - 4.6: THE system SHALL prevent sending duplicate emails to the same founder
 *        within a 7-day period, displaying a warning if attempted.
 *
 * Design Reference:
 * - Duplicate Prevention section: Check Outreach table for same founder + user
 *   combination. Store SHA-256 hash of email content for exact duplicate detection.
 */

import { createHash } from "crypto";
import { db } from "@/lib/db";

/**
 * Default window for duplicate prevention (days)
 */
export const DEFAULT_DUPLICATE_WINDOW_DAYS = 7;

/**
 * Result of a duplicate outreach check (time-window based)
 */
export interface DuplicateCheckResult {
  /** Whether a duplicate exists within the window */
  isDuplicate: boolean;
  /** When the last email was sent (if duplicate) */
  lastSentAt?: Date;
  /** Days remaining until the window expires (if duplicate) */
  daysRemaining?: number;
  /** ID of the previous outreach record (if duplicate) */
  previousOutreachId?: string;
}

/**
 * Result of an exact content duplicate check
 */
export interface ExactDuplicateResult {
  /** Whether an exact duplicate exists */
  isDuplicate: boolean;
  /** ID of the matching outreach record (if duplicate) */
  matchingOutreachId?: string;
}

/**
 * Calculate days remaining in the duplicate prevention window
 *
 * @param lastSentAt - Date when the last email was sent
 * @param windowDays - Number of days for duplicate prevention
 * @returns Number of days remaining, or 0 if window has passed
 */
export function calculateDaysRemaining(
  lastSentAt: Date,
  windowDays: number = DEFAULT_DUPLICATE_WINDOW_DAYS
): number {
  const now = new Date();
  const windowEnd = new Date(lastSentAt);
  windowEnd.setDate(windowEnd.getDate() + windowDays);

  const msRemaining = windowEnd.getTime() - now.getTime();
  const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));

  return Math.max(0, daysRemaining);
}

/**
 * Check if an email was sent to this founder within the window period
 *
 * This function implements the 7-day duplicate prevention rule.
 * It queries the Outreach table for emails sent from the same user
 * to the same founder within the specified window.
 *
 * Requirements:
 * - 4.6: Prevent duplicate emails within 7-day period
 *
 * @param userId - The ID of the user sending the email
 * @param founderId - The ID of the founder being contacted
 * @param windowDays - Number of days for the duplicate window (default: 7)
 * @returns Promise<DuplicateCheckResult> - Result with duplicate info
 *
 * @example
 * ```typescript
 * const result = await checkDuplicateOutreach(userId, founderId);
 * if (result.isDuplicate) {
 *   console.log(`Email sent ${result.daysRemaining} days ago`);
 * }
 * ```
 */
export async function checkDuplicateOutreach(
  userId: string,
  founderId: string,
  windowDays: number = DEFAULT_DUPLICATE_WINDOW_DAYS
): Promise<DuplicateCheckResult> {
  try {
    // Calculate the cutoff date for the window
    const windowStart = new Date();
    windowStart.setDate(windowStart.getDate() - windowDays);

    // Query all outreach records for this user and founder
    // Note: Using Prisma 8 ORM API
    const allOutreach = await db.orm.public.Outreach.all();

    // Filter for:
    // - Same user and founder
    // - Status is SENT (not drafts)
    // - Sent within the window period
    // - Not soft deleted
    const recentSent = allOutreach.filter(
      (outreach) =>
        outreach.userId === userId &&
        outreach.founderId === founderId &&
        outreach.status === "SENT" &&
        outreach.sentAt !== null &&
        outreach.deletedAt === null &&
        new Date(outreach.sentAt) >= windowStart
    );

    // No duplicates found
    if (recentSent.length === 0) {
      return { isDuplicate: false };
    }

    // Sort by sentAt descending to get the most recent
    recentSent.sort(
      (a, b) =>
        new Date(b.sentAt as Date).getTime() -
        new Date(a.sentAt as Date).getTime()
    );

    const lastSent = recentSent[0];
    const lastSentAt = new Date(lastSent.sentAt as Date);
    const daysRemaining = calculateDaysRemaining(lastSentAt, windowDays);

    return {
      isDuplicate: true,
      lastSentAt,
      daysRemaining,
      previousOutreachId: lastSent.id,
    };
  } catch (error) {
    console.error("Error checking duplicate outreach:", error);
    // On error, allow sending (fail open) but log the issue
    // This prevents blocking users due to database issues
    return { isDuplicate: false };
  }
}

/**
 * Calculate SHA-256 hash of email content for exact duplicate detection
 *
 * This creates a deterministic hash of the email subject and body
 * that can be used to detect if the exact same email content has
 * been sent before, regardless of recipient.
 *
 * The hash is case-sensitive and includes whitespace, so "Hello"
 * and "hello" or "Hello " produce different hashes.
 *
 * @param subject - The email subject line
 * @param body - The email body content
 * @returns SHA-256 hash as a hexadecimal string (64 characters)
 *
 * @example
 * ```typescript
 * const hash = hashEmailContent("Meeting Request", "Hi John...");
 * // Returns: "a7f9e34b..."
 * ```
 */
export function hashEmailContent(subject: string, body: string): string {
  // Combine subject and body with a delimiter to prevent collisions
  // e.g., subject="ab" body="cd" should differ from subject="a" body="bcd"
  const content = `${subject}\n---DELIMITER---\n${body}`;

  return createHash("sha256").update(content, "utf8").digest("hex");
}

/**
 * Check if exact same email content was sent before by this user
 *
 * This function computes the hash of the provided email content
 * and checks if any previous outreach from this user has the
 * same content hash. This helps prevent accidentally sending
 * the exact same template to multiple founders.
 *
 * Note: This checks across ALL recipients for this user, not just
 * a specific founder. It's useful for catching copy-paste mistakes.
 *
 * @param userId - The ID of the user to check for
 * @param contentHash - SHA-256 hash of the email content (from hashEmailContent)
 * @returns Promise<ExactDuplicateResult> - Result with duplicate info
 *
 * @example
 * ```typescript
 * const hash = hashEmailContent(subject, body);
 * const result = await checkExactDuplicate(userId, hash);
 * if (result.isDuplicate) {
 *   console.log(`Same content sent before: ${result.matchingOutreachId}`);
 * }
 * ```
 */
export async function checkExactDuplicate(
  userId: string,
  contentHash: string
): Promise<ExactDuplicateResult> {
  try {
    // Query all outreach records for this user
    const allOutreach = await db.orm.public.Outreach.all();

    // Filter for this user's sent emails (not soft deleted)
    const userOutreach = allOutreach.filter(
      (outreach) =>
        outreach.userId === userId &&
        outreach.status === "SENT" &&
        outreach.deletedAt === null
    );

    // Check each outreach for matching content hash
    for (const outreach of userOutreach) {
      const existingHash = hashEmailContent(outreach.subject, outreach.body);
      if (existingHash === contentHash) {
        return {
          isDuplicate: true,
          matchingOutreachId: outreach.id,
        };
      }
    }

    return { isDuplicate: false };
  } catch (error) {
    console.error("Error checking exact duplicate:", error);
    // On error, allow sending (fail open) but log the issue
    return { isDuplicate: false };
  }
}

/**
 * Combined duplicate check - checks both time-window and content duplicates
 *
 * This is a convenience function that runs both duplicate checks
 * and returns comprehensive information about any duplicates found.
 *
 * @param userId - The ID of the user sending the email
 * @param founderId - The ID of the founder being contacted
 * @param subject - The email subject line
 * @param body - The email body content
 * @param windowDays - Number of days for time-based duplicate window
 * @returns Combined duplicate check results
 *
 * @example
 * ```typescript
 * const result = await checkAllDuplicates(userId, founderId, subject, body);
 * if (result.timeWindowDuplicate.isDuplicate) {
 *   // Show warning about recent email to this founder
 * }
 * if (result.contentDuplicate.isDuplicate) {
 *   // Show warning about identical content
 * }
 * ```
 */
export async function checkAllDuplicates(
  userId: string,
  founderId: string,
  subject: string,
  body: string,
  windowDays: number = DEFAULT_DUPLICATE_WINDOW_DAYS
): Promise<{
  timeWindowDuplicate: DuplicateCheckResult;
  contentDuplicate: ExactDuplicateResult;
  hasAnyDuplicate: boolean;
}> {
  // Run both checks in parallel for efficiency
  const contentHash = hashEmailContent(subject, body);

  const [timeWindowDuplicate, contentDuplicate] = await Promise.all([
    checkDuplicateOutreach(userId, founderId, windowDays),
    checkExactDuplicate(userId, contentHash),
  ]);

  return {
    timeWindowDuplicate,
    contentDuplicate,
    hasAnyDuplicate: timeWindowDuplicate.isDuplicate || contentDuplicate.isDuplicate,
  };
}

/**
 * Format a user-friendly warning message for duplicate detection
 *
 * @param result - The duplicate check result
 * @param founderName - Name of the founder (for personalized message)
 * @returns Human-readable warning message, or null if no duplicate
 */
export function formatDuplicateWarning(
  result: DuplicateCheckResult,
  founderName?: string
): string | null {
  if (!result.isDuplicate) {
    return null;
  }

  const target = founderName ? founderName : "this founder";
  const daysAgo = DEFAULT_DUPLICATE_WINDOW_DAYS - (result.daysRemaining || 0);

  return `You sent an email to ${target} ${daysAgo} day(s) ago. ` +
    `Please wait ${result.daysRemaining} more day(s) before sending another email.`;
}
