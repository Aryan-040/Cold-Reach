'use client';

import React, { forwardRef, useId, useMemo } from 'react';
import { Input } from '../ui/Input';

// =============================================================================
// EmailEditor Component
// A complete email editor with subject line, body textarea, and auto-save status
// Requirements Reference:
// - 3.4: WHEN displaying the generated email, THE system SHALL show it in an editable
//        text area where the user can modify any part before sending.
// - 3.6: THE system SHALL save drafts automatically every 30 seconds while the user is editing.
// - 8.7: THE system SHALL ensure all interactive elements have visible focus states for
//        keyboard navigation.
// =============================================================================

/**
 * Auto-save status information
 * Corresponds to the status provided by useDraftAutoSave hook
 */
export interface AutoSaveStatus {
  /** Whether the draft is currently being saved */
  isSaving: boolean;
  /** Timestamp of the last successful save */
  lastSaved: Date | null;
  /** Whether there are unsaved changes */
  hasUnsavedChanges: boolean;
}

/**
 * Props for the EmailEditor component
 */
export interface EmailEditorProps {
  /** Email subject line value */
  subject: string;
  /** Email body content value */
  body: string;
  /** Handler called when subject changes */
  onSubjectChange: (subject: string) => void;
  /** Handler called when body changes */
  onBodyChange: (body: string) => void;
  /** Whether the editor is disabled (e.g., during send) */
  disabled?: boolean;
  /** Placeholder text for the email body textarea */
  placeholder?: string;
  /** Auto-save status to display (from useDraftAutoSave hook) */
  autoSaveStatus?: AutoSaveStatus;
  /** Error message to display for subject field */
  subjectError?: string;
  /** Error message to display for body field */
  bodyError?: string;
  /** Additional CSS classes for the container */
  className?: string;
}

/**
 * Helper function to count words in text
 * Splits on whitespace and filters empty strings
 */
function wordCount(text: string): number {
  if (!text || text.trim().length === 0) {
    return 0;
  }
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * AutoSaveIndicator Component
 * Displays the current auto-save status with appropriate styling
 */
interface AutoSaveIndicatorProps extends AutoSaveStatus {
  className?: string;
}

export function AutoSaveIndicator({
  isSaving,
  lastSaved,
  hasUnsavedChanges,
  className = '',
}: AutoSaveIndicatorProps) {
  // Format the last saved time
  const formattedTime = useMemo(() => {
    if (!lastSaved) return null;
    return lastSaved.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [lastSaved]);

  // Determine which state to display
  if (isSaving) {
    return (
      <div
        className={`flex items-center gap-2 text-sm text-muted ${className}`}
        role="status"
        aria-live="polite"
      >
        {/* Spinning indicator */}
        <svg
          className="h-4 w-4 animate-spin text-primary-500"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
        <span>Saving...</span>
      </div>
    );
  }

  if (hasUnsavedChanges) {
    return (
      <div
        className={`flex items-center gap-2 text-sm text-warning-600 ${className}`}
        role="status"
        aria-live="polite"
      >
        {/* Warning dot */}
        <span
          className="h-2 w-2 rounded-full bg-warning-500"
          aria-hidden="true"
        />
        <span>Unsaved changes</span>
      </div>
    );
  }

  if (lastSaved) {
    return (
      <div
        className={`flex items-center gap-2 text-sm text-success-600 ${className}`}
        role="status"
        aria-live="polite"
      >
        {/* Checkmark icon */}
        <svg
          className="h-4 w-4 text-success-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        </svg>
        <span>Saved at {formattedTime}</span>
      </div>
    );
  }

  // No status to show
  return null;
}

/**
 * EmailEditor Component
 *
 * A complete email editor with subject line input, body textarea, character/word
 * counts, and auto-save status indicator.
 *
 * @example
 * ```tsx
 * function EmailComposer() {
 *   const [subject, setSubject] = useState('');
 *   const [body, setBody] = useState('');
 *   const { isSaving, lastSaved, hasUnsavedChanges } = useDraftAutoSave(...);
 *
 *   return (
 *     <EmailEditor
 *       subject={subject}
 *       body={body}
 *       onSubjectChange={setSubject}
 *       onBodyChange={setBody}
 *       autoSaveStatus={{ isSaving, lastSaved, hasUnsavedChanges }}
 *     />
 *   );
 * }
 * ```
 */
export const EmailEditor = forwardRef<HTMLDivElement, EmailEditorProps>(
  (
    {
      subject,
      body,
      onSubjectChange,
      onBodyChange,
      disabled = false,
      placeholder = 'Start writing your email...',
      autoSaveStatus,
      subjectError,
      bodyError,
      className = '',
    },
    ref
  ) => {
    // Generate stable IDs for accessibility
    const subjectId = useId();
    const bodyId = useId();
    const bodyErrorId = `${bodyId}-error`;
    const bodyHelperId = `${bodyId}-helper`;

    // Calculate body statistics
    const bodyWordCount = wordCount(body);
    const bodyCharCount = body.length;

    // Check if body has an error
    const hasBodyError = Boolean(bodyError);

    return (
      <div ref={ref} className={`space-y-4 ${className}`}>
        {/* Subject line input */}
        <div>
          <Input
            id={subjectId}
            label="Subject"
            value={subject}
            onChange={(e) => onSubjectChange(e.target.value)}
            placeholder="Enter email subject..."
            maxLength={100}
            disabled={disabled}
            error={subjectError}
            fullWidth
            className="font-medium"
            aria-describedby={`${subjectId}-counter`}
          />
          <span
            id={`${subjectId}-counter`}
            className="mt-1 block text-xs text-muted"
          >
            {subject.length}/100
          </span>
        </div>

        {/* Email body textarea */}
        <div>
          <label
            htmlFor={bodyId}
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Message
          </label>
          <textarea
            id={bodyId}
            value={body}
            onChange={(e) => onBodyChange(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            rows={12}
            aria-invalid={hasBodyError}
            aria-describedby={
              hasBodyError ? bodyErrorId : bodyHelperId
            }
            className={`
              block w-full rounded-md border text-sm text-slate-900
              placeholder:text-slate-400
              transition-colors duration-150 ease-in-out
              focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-0
              resize-y min-h-[200px]
              px-3 py-2
              ${
                hasBodyError
                  ? 'border-error-500 focus-visible:ring-error-500 focus-visible:border-error-500'
                  : 'border-slate-300 focus-visible:ring-primary-500 focus-visible:border-primary-500'
              }
              ${
                disabled
                  ? 'bg-slate-50 text-slate-400 cursor-not-allowed'
                  : 'bg-white'
              }
            `
              .trim()
              .replace(/\s+/g, ' ')}
          />

          {/* Error message for body */}
          {bodyError && (
            <p
              id={bodyErrorId}
              className="mt-1.5 text-sm text-error-500 flex items-center gap-1"
              role="alert"
            >
              <svg
                className="h-4 w-4 flex-shrink-0"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              {bodyError}
            </p>
          )}

          {/* Word and character count (only show when no error) */}
          {!bodyError && (
            <span
              id={bodyHelperId}
              className="mt-1 block text-xs text-muted"
            >
              {bodyWordCount} words • {bodyCharCount} characters
            </span>
          )}
        </div>

        {/* Auto-save status indicator */}
        {autoSaveStatus && (
          <AutoSaveIndicator
            isSaving={autoSaveStatus.isSaving}
            lastSaved={autoSaveStatus.lastSaved}
            hasUnsavedChanges={autoSaveStatus.hasUnsavedChanges}
          />
        )}
      </div>
    );
  }
);

EmailEditor.displayName = 'EmailEditor';

export default EmailEditor;
