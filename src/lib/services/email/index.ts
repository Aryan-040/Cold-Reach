/**
 * Email Services Module
 *
 * Provides email generation and management services for cold outreach.
 *
 * Requirements Reference:
 * - 3.1: Generate personalized email within 5 seconds
 * - 3.2: Include subject, greeting, commonality, value prop, CTA
 * - 3.3: 100-200 words
 * - 3.5: Regenerate option for alternative versions
 * - 4.1: Test mode - redirect to user email
 * - 4.2: Test mode - prepend [TEST] to subject
 * - 4.3: Send via Resend SMTP
 * - 4.4: Error handling - save as draft, return structured error
 * - 4.6: Duplicate prevention (7-day window)
 */

// Email generation exports
export {
  // Original exports
  generateEmailPrompt,
  regenerateEmailPrompt,
  parseEmailResponse,
  EMAIL_GENERATION_SYSTEM_PROMPT,
  type EmailGenerationContext,
  type EmailPromptOptions,
  type GeneratedEmail,
  // Task 34 API compatibility exports
  buildEmailPrompt,
  buildEmailPromptVariation,
  type UserContext,
  type FounderContext,
  type EmailPromptInput,
} from "./prompt-template";

// Resend email client exports
export {
  sendEmail,
  isResendConfigured,
  validateResendConnection,
  calculateDaysRemaining as calculateDaysRemainingLegacy,
  type SendEmailPayload,
  type SendEmailResult,
  type DuplicateCheckResult as LegacyDuplicateCheckResult,
} from "./resend-client";

// Duplicate prevention service exports (Task 42 - Requirement 4.6)
export {
  checkDuplicateOutreach,
  hashEmailContent,
  checkExactDuplicate,
  checkAllDuplicates,
  formatDuplicateWarning,
  calculateDaysRemaining,
  DEFAULT_DUPLICATE_WINDOW_DAYS,
  type DuplicateCheckResult,
  type ExactDuplicateResult,
} from "./duplicate-prevention";

// Email error handling exports
export {
  EmailSendError,
  handleResendError,
  isEmailSendError,
  getHttpStatusForEmailError,
  type EmailErrorCode,
  type EmailSendErrorResponse,
} from "./errors";

// Test mode utility exports
export {
  isTestModeEnabled,
  formatTestModeSubject,
  getEffectiveRecipient,
  applyTestModeTransform,
  getTestModeStatusMessage,
  type EffectiveRecipientResult,
} from "./test-mode";
