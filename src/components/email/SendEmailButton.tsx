'use client';

import React, { forwardRef, useState, useId, useCallback } from 'react';
import { Button } from '../ui/Button';

// =============================================================================
// SendEmailButton Component
// A button to send emails with test mode support and duplicate warning handling
// Requirements Reference:
// - 4.1: WHEN in test mode, redirect all emails to user's own email
// - 4.2: WHEN sending in test mode, prepend "[TEST]" to subject line
// - 4.3: WHEN the user clicks "Send Email", send via configured SMTP (Resend)
// - 4.6: Prevent sending duplicate emails to same founder within 7-day period
// - 8.5: Display toast notifications for success/error states
// - 8.7: All interactive elements have visible focus states
// =============================================================================

/**
 * Duplicate warning response from the API (429 status)
 */
export interface DuplicateWarning {
  warning: string;
  lastSentAt: string;
  daysRemaining: number;
  founderId: string;
  founderName: string;
  previousOutreachId?: string;
}

/**
 * Result returned when email is successfully sent
 * Matches the API response format from POST /api/email/send
 */
export interface SendEmailResult {
  outreachId: string;
  messageId: string | undefined;
  sentTo: string;
  isTestMode: boolean;
  sentAt: string;
  founder: {
    id: string;
    name: string;
    startup: {
      name: string;
    };
  };
}

/**
 * Props for the SendEmailButton component
 */
export interface SendEmailButtonProps {
  /** ID of existing outreach draft (if draft already exists) */
  outreachId?: string;
  /** ID of the founder to send email to */
  founderId: string;
  /** Founder's email address (null if not available) */
  founderEmail: string | null;
  /** Email subject line */
  subject: string;
  /** Email body content */
  body: string;
  /** Override test mode setting (defaults to environment variable) */
  testMode?: boolean;
  /** Callback when email is sent successfully */
  onSent: (result: SendEmailResult) => void;
  /** Callback when an error occurs */
  onError?: (error: string) => void;
  /** Callback when duplicate warning is received */
  onDuplicateWarning?: (warning: DuplicateWarning) => void;
  /** Whether the button is disabled */
  disabled?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * API Response type matching the backend format
 */
interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/**
 * Draft creation response from POST /api/outreach/drafts
 */
interface DraftResponse {
  id: string;
  subject: string;
  body: string;
  status: 'DRAFT';
  createdAt: string;
  updatedAt: string;
  founder: {
    id: string;
    name: string;
    email: string | null;
    startup: {
      name: string;
      industry: string;
    };
  };
}

/**
 * TestModeBadge Component
 * Visual indicator showing that test mode is active
 * Requirement 4.1, 4.2: Test mode support
 */
interface TestModeBadgeProps {
  className?: string;
}

export function TestModeBadge({ className = '' }: TestModeBadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center gap-1
        px-2 py-0.5 rounded-full
        text-xs font-semibold
        bg-warning-100 text-warning-700
        border border-warning-300
        ${className}
      `
        .trim()
        .replace(/\s+/g, ' ')}
      title="Emails will be sent to your address for testing"
    >
      <svg
        className="h-3 w-3"
        fill="currentColor"
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
          clipRule="evenodd"
        />
      </svg>
      TEST MODE
    </span>
  );
}

/**
 * RecipientIndicator Component
 * Shows who the email will be sent to
 */
interface RecipientIndicatorProps {
  email: string | null;
  testMode: boolean;
  userEmail?: string;
  className?: string;
}

export function RecipientIndicator({
  email,
  testMode,
  userEmail,
  className = '',
}: RecipientIndicatorProps) {
  const displayEmail = testMode ? (userEmail || 'your email') : email;

  if (!displayEmail) {
    return (
      <p className={`text-sm text-error-500 ${className}`}>
        <span className="font-medium">No email address:</span> Founder has no email configured
      </p>
    );
  }

  return (
    <p className={`text-sm text-muted ${className}`}>
      <span className="font-medium">Will send to:</span>{' '}
      <span className={testMode ? 'text-warning-600' : 'text-slate-700'}>
        {displayEmail}
      </span>
      {testMode && email && (
        <span className="text-slate-400 ml-1">
          (original: {email})
        </span>
      )}
    </p>
  );
}

/**
 * SendIcon Component
 * Paper airplane icon for the send button
 */
function SendIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
      />
    </svg>
  );
}

/**
 * SendEmailButton Component
 *
 * A button for sending emails with test mode support. When clicked:
 * 1. If no outreachId exists, first saves the email as a draft
 * 2. Sends the email via POST /api/email/send
 * 3. Handles duplicate warnings (429 status)
 * 4. Shows test mode indicator when test mode is active
 *
 * @example
 * ```tsx
 * function EmailComposer() {
 *   const [subject, setSubject] = useState('');
 *   const [body, setBody] = useState('');
 *
 *   return (
 *     <SendEmailButton
 *       founderId="founder-123"
 *       founderEmail="founder@startup.com"
 *       subject={subject}
 *       body={body}
 *       testMode={true}
 *       onSent={(result) => console.log('Sent!', result)}
 *       onError={(error) => console.error(error)}
 *       onDuplicateWarning={(warning) => alert(warning.warning)}
 *     />
 *   );
 * }
 * ```
 */
export const SendEmailButton = forwardRef<HTMLButtonElement, SendEmailButtonProps>(
  (
    {
      outreachId: initialOutreachId,
      founderId,
      founderEmail,
      subject,
      body,
      testMode,
      onSent,
      onError,
      onDuplicateWarning,
      disabled = false,
      className = '',
    },
    ref
  ) => {
    const [isSending, setIsSending] = useState(false);
    const tooltipId = useId();

    // Determine if test mode is active
    // If testMode prop is undefined, we default to true (test mode is default)
    // In a real app, this might come from user settings or environment
    const isTestMode = testMode ?? true;

    // Check if we can send (need email or test mode, and need subject/body)
    const canSend =
      !disabled &&
      subject.trim().length > 0 &&
      body.trim().length > 0 &&
      (founderEmail || isTestMode);

    /**
     * Create a draft via POST /api/outreach/drafts
     */
    const createDraft = useCallback(async (): Promise<string | null> => {
      try {
        const response = await fetch('/api/outreach/drafts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            founderId,
            subject,
            body,
          }),
        });

        const data: APIResponse<DraftResponse> = await response.json();

        if (!response.ok || !data.success) {
          const errorMessage =
            data.error?.message || 'Failed to save draft before sending';
          onError?.(errorMessage);
          return null;
        }

        return data.data?.id ?? null;
      } catch (error) {
        console.error('Error creating draft:', error);
        onError?.('Failed to save draft before sending');
        return null;
      }
    }, [founderId, subject, body, onError]);

    /**
     * Send email via POST /api/email/send
     */
    const sendEmail = useCallback(
      async (outreachId: string) => {
        try {
          const response = await fetch('/api/email/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              outreachId,
              testMode: isTestMode,
            }),
          });

          const data: APIResponse<SendEmailResult | DuplicateWarning> =
            await response.json();

          // Handle duplicate warning (429 status)
          if (response.status === 429) {
            const warningData = data.data as DuplicateWarning;
            onDuplicateWarning?.(warningData);
            return;
          }

          if (!response.ok || !data.success) {
            const errorMessage = data.error?.message || 'Failed to send email';
            onError?.(errorMessage);
            return;
          }

          // Success!
          const result = data.data as SendEmailResult;
          onSent(result);
        } catch (error) {
          console.error('Error sending email:', error);
          onError?.('An unexpected error occurred while sending the email');
        }
      },
      [isTestMode, onSent, onError, onDuplicateWarning]
    );

    /**
     * Handle send button click
     */
    const handleSend = useCallback(async () => {
      if (!canSend || isSending) return;

      setIsSending(true);

      try {
        let outreachIdToSend: string | undefined = initialOutreachId;

        // If no outreachId, first create a draft
        if (!outreachIdToSend) {
          const newDraftId = await createDraft();
          if (!newDraftId) {
            setIsSending(false);
            return;
          }
          outreachIdToSend = newDraftId;
        }

        // Send the email
        await sendEmail(outreachIdToSend);
      } finally {
        setIsSending(false);
      }
    }, [canSend, isSending, initialOutreachId, createDraft, sendEmail]);

    // Determine button text
    const buttonText = isSending
      ? 'Sending...'
      : isTestMode
        ? 'Send Test Email'
        : 'Send Email';

    // Determine button variant based on test mode
    const buttonVariant = isTestMode ? 'outline' : 'primary';

    return (
      <div className={`space-y-2 ${className}`}>
        {/* Test mode badge */}
        {isTestMode && (
          <div className="flex items-center gap-2">
            <TestModeBadge />
            <span
              id={tooltipId}
              className="text-xs text-muted"
              role="tooltip"
            >
              Emails will be sent to your address for testing
            </span>
          </div>
        )}

        {/* Recipient indicator */}
        <RecipientIndicator
          email={founderEmail}
          testMode={isTestMode}
        />

        {/* Send button */}
        <Button
          ref={ref}
          variant={buttonVariant}
          onClick={handleSend}
          disabled={!canSend}
          loading={isSending}
          icon={<SendIcon className="h-4 w-4" />}
          aria-describedby={isTestMode ? tooltipId : undefined}
          className={isTestMode ? 'border-warning-400 text-warning-700 hover:bg-warning-50' : ''}
        >
          {buttonText}
        </Button>

        {/* Validation messages */}
        {!founderEmail && !isTestMode && (
          <p className="text-sm text-error-500" role="alert">
            Cannot send: Founder has no email address. Enable test mode to test.
          </p>
        )}
        {subject.trim().length === 0 && (
          <p className="text-sm text-error-500" role="alert">
            Please enter a subject line
          </p>
        )}
        {body.trim().length === 0 && (
          <p className="text-sm text-error-500" role="alert">
            Please enter an email body
          </p>
        )}
      </div>
    );
  }
);

SendEmailButton.displayName = 'SendEmailButton';

export default SendEmailButton;
