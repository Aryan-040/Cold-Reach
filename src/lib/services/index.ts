/**
 * Services Module
 *
 * Re-exports all service modules for convenient importing
 */

export * from "./cv-parser";
export * from "./llm";

// Email services - exported with named exports to avoid conflicts
export {
  // Original email generation exports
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
  // Resend email client exports
  sendEmail,
  isResendConfigured,
  validateResendConnection,
  calculateDaysRemaining,
  type SendEmailPayload,
  type SendEmailResult,
  type DuplicateCheckResult,
} from "./email";
