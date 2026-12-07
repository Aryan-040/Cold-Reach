'use client';

import React from 'react';

/**
 * FormWarning Component
 * 
 * Displays warnings that are informational but not blocking.
 * Yellow/orange styling with warning icon for non-critical issues.
 * 
 * Requirements Reference:
 * - 1.3: WHEN CV parsing fails to extract a required field, THE system SHALL highlight
 *        the missing field and allow the user to manually enter or correct it.
 * - 8.5: THE system SHALL display toast notifications for success/error states
 */

export interface FormWarningProps {
  /** Title text for the warning box */
  title?: string;
  /** Array of warning messages to display, or a single message string */
  warnings: string | string[];
  /** Additional CSS classes */
  className?: string;
  /** Whether to show as compact inline style */
  compact?: boolean;
  /** Additional action element (e.g., button) */
  action?: React.ReactNode;
}

/**
 * WarningIcon - SVG icon for warning state
 */
function WarningIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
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
  );
}

/**
 * FormWarning Component
 * 
 * @example
 * // Basic usage with array
 * <FormWarning warnings={['Name field could not be extracted', 'Skills field is empty']} />
 * 
 * // With single string message
 * <FormWarning warnings="Some fields couldn't be extracted from your CV" />
 * 
 * // With custom title
 * <FormWarning 
 *   title="Missing fields detected"
 *   warnings={['Please fill in the highlighted fields manually']}
 * />
 * 
 * // Compact mode for inline display
 * <FormWarning 
 *   warnings="This field couldn't be extracted"
 *   compact
 * />
 * 
 * // With action button
 * <FormWarning 
 *   warnings="Your profile is incomplete"
 *   action={<Button size="sm">Complete Profile</Button>}
 * />
 */
export function FormWarning({
  title,
  warnings,
  className = '',
  compact = false,
  action,
}: FormWarningProps) {
  // Normalize warnings to array
  const warningList = Array.isArray(warnings) ? warnings : [warnings];

  // Don't render if there are no warnings
  if (!warningList || warningList.length === 0) {
    return null;
  }

  // Compact mode for single-line display
  if (compact && warningList.length === 1 && !action) {
    return (
      <div
        className={`flex items-center gap-2 text-sm text-warning-600 ${className}`}
        role="status"
        aria-live="polite"
      >
        <WarningIcon className="h-4 w-4 flex-shrink-0" />
        <span>{warningList[0]}</span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border border-warning-200 bg-warning-50 p-4 ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <WarningIcon className="h-5 w-5 text-warning-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          {title && (
            <p className="text-sm font-medium text-warning-800">{title}</p>
          )}
          {warningList.length === 1 ? (
            <p className={`text-sm text-warning-700 ${title ? 'mt-1' : ''}`}>
              {warningList[0]}
            </p>
          ) : (
            <ul className={`text-sm text-warning-700 list-disc list-inside space-y-1 ${title ? 'mt-2' : ''}`}>
              {warningList.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          )}
          {action && (
            <div className="mt-3">
              {action}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default FormWarning;
