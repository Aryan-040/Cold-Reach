// =============================================================================
// Email Components - Barrel Export
// Components for email composition, editing, generation, and display
// Requirements Reference:
// - 3.1: Generate personalized email within 5 seconds using open-source LLM
// - 3.4: Editable email display with modification capabilities
// - 3.5: Regenerate option for alternative email versions
// - 3.6: Auto-save drafts every 30 seconds
// - 4.1: Test mode support for email sending
// - 4.3: Send email via configured SMTP (Resend)
// - 4.6: Duplicate email prevention and warning display
// =============================================================================

// GenerateEmailButton - Triggers email generation via LLM API
export {
  GenerateEmailButton,
  type GenerateEmailButtonProps,
  type GeneratedEmail,
  type EmailTone,
} from './GenerateEmailButton';

// RegenerateEmailButton - Regenerate email with variation options
export {
  RegenerateEmailButton,
  type RegenerateEmailButtonProps,
} from './RegenerateEmailButton';

// EmailEditor - Main email editing component with subject/body inputs
export { EmailEditor, AutoSaveIndicator } from './EmailEditor';
export type {
  EmailEditorProps,
  AutoSaveStatus,
} from './EmailEditor';

// SendEmailButton - Send email with test mode indicator
export {
  SendEmailButton,
  TestModeBadge,
  RecipientIndicator,
  type SendEmailButtonProps,
  type SendEmailResult,
  type DuplicateWarning as DuplicateWarningData,
} from './SendEmailButton';

// DuplicateWarning - Warning display for duplicate email attempts (Requirement 4.6)
export {
  DuplicateWarning,
  type DuplicateWarningProps,
} from './DuplicateWarning';
