'use client';

import React from 'react';

/**
 * FormError Component
 * 
 * Displays a list of validation errors at the form level.
 * Red styling with error icon for critical validation issues.
 * 
 * Requirements Reference:
 * - 1.4: WHEN the user submits their profile, THE system SHALL validate that at least
 *        one education entry and either work experience or skills are present.
 * - 8.5: THE system SHALL display toast notifications for success/error states
 */

export interface FormErrorProps {
  /** Title text for the error box */
  title?: string;
  /** Array of error messages to display */
  errors: string[];
  /** Additional CSS classes */
  className?: string;
  /** Whether to show as compact inline style */
  compact?: boolean;
}

/**
 * ErrorIcon - SVG icon for error state
 */
function ErrorIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="currentColor"
      viewBox="0 0 20 20"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/**
 * FormError Component
 * 
 * @example
 * // Basic usage
 * <FormError errors={['Email is required', 'Password must be at least 8 characters']} />
 * 
 * // With custom title
 * <FormError 
 *   title="Please fix the following issues:"
 *   errors={['At least one education entry is required']}
 * />
 * 
 * // Compact mode for inline display
 * <FormError 
 *   errors={['Invalid input']}
 *   compact
 * />
 */
export function FormError({
  title = 'Please fix the following errors:',
  errors,
  className = '',
  compact = false,
}: FormErrorProps) {
  // Don't render if there are no errors
  if (!errors || errors.length === 0) {
    return null;
  }

  // Compact mode for single-line display
  if (compact && errors.length === 1) {
    return (
      <div
        className={`flex items-center gap-2 text-sm text-error-600 ${className}`}
        role="alert"
        aria-live="polite"
      >
        <ErrorIcon className="h-4 w-4 flex-shrink-0" />
        <span>{errors[0]}</span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border border-error-200 bg-error-50 p-4 ${className}`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <ErrorIcon className="h-5 w-5 text-error-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-medium text-error-800">{title}</p>
          {errors.length === 1 ? (
            <p className="mt-1 text-sm text-error-700">{errors[0]}</p>
          ) : (
            <ul className="mt-2 text-sm text-error-700 list-disc list-inside space-y-1">
              {errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default FormError;
