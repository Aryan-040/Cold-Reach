'use client';

import React from 'react';
import { Button } from '../ui/Button';

// =============================================================================
// DuplicateWarning Component
// Displays a warning when attempting to send a duplicate email to a founder
// Requirements Reference:
// - 4.6: THE system SHALL prevent sending duplicate emails to the same founder
//        within a 7-day period, displaying a warning if attempted
// - 8.5: THE system SHALL display toast notifications for success/error states
// - 8.7: All interactive elements have visible focus states for keyboard navigation
// =============================================================================

/**
 * Props for the DuplicateWarning component
 */
export interface DuplicateWarningProps {
  /** Name of the founder who was recently emailed */
  founderName: string;
  /** Date when the last email was sent */
  lastSentAt: Date;
  /** Number of days remaining before another email is recommended */
  daysRemaining: number;
  /** ID of the previous outreach record (for viewing) */
  previousOutreachId?: string;
  /** Callback when user wants to send anyway (bypass duplicate check) */
  onProceedAnyway?: () => void;
  /** Callback when user wants to view the previous email */
  onViewPrevious?: () => void;
  /** Callback when user dismisses the warning */
  onDismiss?: () => void;
  /** Additional CSS classes */
  className?: string;
}

/**
 * AlertTriangle Icon from Lucide React design
 * Yellow warning triangle icon
 */
function AlertTriangleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

/**
 * Mail Icon for view previous action
 */
function MailIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

/**
 * X Icon for dismiss action
 */
function XIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

/**
 * ArrowRight Icon for send anyway action
 */
function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

/**
 * Format a date to a human-readable string
 * e.g., "Jan 15, 2024"
 */
function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * DuplicateWarning Component
 *
 * Displays a warning alert when the user attempts to send an email to a founder
 * who was already emailed within the 7-day duplicate prevention window.
 *
 * The component provides three actions:
 * 1. View Previous Email - Opens the previous outreach record
 * 2. Dismiss - Closes the warning without action
 * 3. Send Anyway - Bypasses the duplicate check and sends the email
 *
 * UI follows the warning/alert style with amber/yellow colors to indicate
 * a non-blocking but important notification.
 *
 * @example
 * ```tsx
 * function EmailComposer() {
 *   const [showWarning, setShowWarning] = useState(false);
 *   const [duplicateInfo, setDuplicateInfo] = useState<DuplicateWarning | null>(null);
 *
 *   return (
 *     <>
 *       {showWarning && duplicateInfo && (
 *         <DuplicateWarning
 *           founderName={duplicateInfo.founderName}
 *           lastSentAt={new Date(duplicateInfo.lastSentAt)}
 *           daysRemaining={duplicateInfo.daysRemaining}
 *           onProceedAnyway={() => handleForceSend()}
 *           onViewPrevious={() => router.push(`/outreach/${duplicateInfo.previousOutreachId}`)}
 *           onDismiss={() => setShowWarning(false)}
 *         />
 *       )}
 *       <SendEmailButton ... />
 *     </>
 *   );
 * }
 * ```
 */
export function DuplicateWarning({
  founderName,
  lastSentAt,
  daysRemaining,
  previousOutreachId,
  onProceedAnyway,
  onViewPrevious,
  onDismiss,
  className = '',
}: DuplicateWarningProps) {
  const formattedDate = formatDate(lastSentAt);

  return (
    <div
      className={`
        rounded-lg border-2 border-amber-300 bg-amber-50 p-4
        shadow-sm
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      role="alert"
      aria-live="polite"
    >
      {/* Header with icon and title */}
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <AlertTriangleIcon className="h-6 w-6 text-amber-500" />
        </div>

        <div className="flex-1 min-w-0">
          {/* Title */}
          <h3 className="text-base font-semibold text-amber-800">
            You recently emailed {founderName}
          </h3>

          {/* Description */}
          <p className="mt-1.5 text-sm text-amber-700 leading-relaxed">
            An email was sent on <span className="font-medium">{formattedDate}</span>.
            It&apos;s recommended to wait{' '}
            <span className="font-semibold">
              {daysRemaining} more {daysRemaining === 1 ? 'day' : 'days'}
            </span>{' '}
            before sending another email to avoid appearing spammy.
          </p>

          {/* Action buttons */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {/* View Previous Email button */}
            {onViewPrevious && previousOutreachId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onViewPrevious}
                icon={<MailIcon className="h-4 w-4" />}
                className="text-amber-700 hover:bg-amber-100 hover:text-amber-800"
              >
                View Previous Email
              </Button>
            )}

            {/* Dismiss button */}
            {onDismiss && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onDismiss}
                icon={<XIcon className="h-4 w-4" />}
                className="text-amber-700 hover:bg-amber-100 hover:text-amber-800"
              >
                Dismiss
              </Button>
            )}

            {/* Send Anyway button - secondary/outline style to discourage */}
            {onProceedAnyway && (
              <Button
                variant="outline"
                size="sm"
                onClick={onProceedAnyway}
                iconAfter={<ArrowRightIcon className="h-4 w-4" />}
                className="
                  ml-auto
                  border-amber-400 text-amber-700
                  hover:bg-amber-100 hover:border-amber-500 hover:text-amber-800
                  focus-visible:ring-amber-500
                "
              >
                Send Anyway
              </Button>
            )}
          </div>
        </div>

        {/* Close button in corner */}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="
              flex-shrink-0 p-1 rounded-md
              text-amber-500 hover:text-amber-700 hover:bg-amber-100
              focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2
              transition-colors
            "
            aria-label="Dismiss warning"
          >
            <XIcon className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default DuplicateWarning;
