/**
 * Test Mode Utility Functions
 *
 * Provides utility functions for email test mode functionality.
 * Test mode is a critical safety feature to prevent accidentally emailing
 * real founders during development.
 *
 * Requirements Reference:
 * - 4.1: WHEN in test mode, redirect all emails to user's own email
 * - 4.2: WHEN sending in test mode, prepend "[TEST] To: {email}" to subject
 */

/**
 * Result of determining the effective email recipient
 */
export interface EffectiveRecipientResult {
  /** The email address to actually send to */
  email: string;
  /** Whether test mode is active */
  isTest: boolean;
  /** The original intended recipient (founder's email), null if test mode is off */
  originalRecipient: string | null;
}

/**
 * Check if test mode is enabled
 *
 * Test mode is enabled if:
 * - TEST_MODE environment variable is set to 'true'
 * - Or if NODE_ENV is 'development' (safe default)
 *
 * Test mode is explicitly disabled only when TEST_MODE is 'false'
 *
 * @returns boolean - True if test mode is enabled
 */
export function isTestModeEnabled(): boolean {
  const testMode = process.env.TEST_MODE;
  const nodeEnv = process.env.NODE_ENV;

  // Explicit TEST_MODE=true takes priority
  if (testMode === "true") {
    return true;
  }

  // Explicit TEST_MODE=false disables test mode
  if (testMode === "false") {
    return false;
  }

  // Default: Enable test mode in development for safety
  // In production, test mode is disabled by default unless explicitly set
  return nodeEnv === "development" || nodeEnv === undefined;
}

/**
 * Format the email subject line for test mode
 *
 * Prepends "[TEST] To: {originalRecipient} | " to the subject line
 * to clearly indicate the email is in test mode and show who would
 * have received it in production.
 *
 * @param originalSubject - The original email subject line
 * @param intendedRecipient - The email address of the intended recipient (founder)
 * @returns The formatted subject line for test mode
 *
 * @example
 * formatTestModeSubject("Quick question about YC application", "founder@startup.com")
 * // Returns: "[TEST] To: founder@startup.com | Quick question about YC application"
 */
export function formatTestModeSubject(
  originalSubject: string,
  intendedRecipient: string
): string {
  return `[TEST] To: ${intendedRecipient} | ${originalSubject}`;
}

/**
 * Determine the effective recipient for an email based on test mode status
 *
 * When test mode is enabled:
 * - Returns the user's email instead of the founder's email
 * - Sets isTest to true
 * - Stores the original recipient (founder's email) for reference
 *
 * When test mode is disabled:
 * - Returns the founder's email as-is
 * - Sets isTest to false
 * - originalRecipient is null since we're sending to the actual recipient
 *
 * @param founderEmail - The founder's email address (original intended recipient)
 * @param userEmail - The user's email address (for test mode redirect)
 * @param testModeOverride - Optional override for test mode (bypasses env check)
 * @returns EffectiveRecipientResult with the actual recipient and test status
 *
 * @example
 * // Test mode enabled
 * getEffectiveRecipient("founder@startup.com", "user@email.com", true)
 * // Returns: { email: "user@email.com", isTest: true, originalRecipient: "founder@startup.com" }
 *
 * // Test mode disabled
 * getEffectiveRecipient("founder@startup.com", "user@email.com", false)
 * // Returns: { email: "founder@startup.com", isTest: false, originalRecipient: null }
 */
export function getEffectiveRecipient(
  founderEmail: string | null,
  userEmail: string,
  testModeOverride?: boolean
): EffectiveRecipientResult {
  // Determine if test mode should be used
  const isTest = testModeOverride !== undefined ? testModeOverride : isTestModeEnabled();

  if (isTest) {
    // In test mode, redirect to user's email
    return {
      email: userEmail,
      isTest: true,
      originalRecipient: founderEmail,
    };
  }

  // In production mode, send to founder's email
  // If founder email is null/missing, fall back to user email with a warning
  if (!founderEmail) {
    console.warn(
      "Founder email is missing, falling back to user email. This should be treated as an error in production."
    );
    return {
      email: userEmail,
      isTest: false,
      originalRecipient: null,
    };
  }

  return {
    email: founderEmail,
    isTest: false,
    originalRecipient: null,
  };
}

/**
 * Transform an email payload for test mode
 *
 * Convenience function that applies all test mode transformations:
 * - Redirects recipient to user email
 * - Modifies subject line to indicate test mode
 *
 * @param founderEmail - The founder's email (original recipient)
 * @param userEmail - The user's email (redirect target in test mode)
 * @param subject - The original email subject
 * @param testModeOverride - Optional override for test mode
 * @returns Object with transformed to and subject fields
 */
export function applyTestModeTransform(
  founderEmail: string | null,
  userEmail: string,
  subject: string,
  testModeOverride?: boolean
): { to: string; subject: string; isTest: boolean } {
  const recipient = getEffectiveRecipient(founderEmail, userEmail, testModeOverride);

  if (recipient.isTest && recipient.originalRecipient) {
    return {
      to: recipient.email,
      subject: formatTestModeSubject(subject, recipient.originalRecipient),
      isTest: true,
    };
  }

  return {
    to: recipient.email,
    subject: subject,
    isTest: recipient.isTest,
  };
}

/**
 * Get a human-readable test mode status message
 *
 * @returns A message describing the current test mode status
 */
export function getTestModeStatusMessage(): string {
  if (isTestModeEnabled()) {
    return "Test mode is ENABLED. Emails will be sent to your email address instead of founders.";
  }
  return "Test mode is DISABLED. Emails will be sent to actual founder email addresses.";
}
