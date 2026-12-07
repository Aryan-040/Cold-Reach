'use client';

import React, { forwardRef, SelectHTMLAttributes, ReactNode, useId } from 'react';

// =============================================================================
// Select Component
// A form select/dropdown component with label, error, warning, and helper text support
// =============================================================================

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  /** Label text displayed above the select */
  label?: string;
  /** Options for the select - can be array of strings or {value, label} objects */
  options: (string | SelectOption)[];
  /** Placeholder text shown when no option is selected */
  placeholder?: string;
  /** Error message displayed below the select (takes priority over warning) */
  error?: string;
  /** Warning message displayed below the select (shown when no error) */
  warning?: string;
  /** Helper text displayed below the select (hidden when error or warning is present) */
  helperText?: string;
  /** Left addon element (e.g., icon) */
  leftAddon?: ReactNode;
  /** Makes the select take full width of its container */
  fullWidth?: boolean;
}

/**
 * Select Component
 * 
 * A styled select/dropdown field with support for labels, error states, warning states,
 * helper text, and addons. All states include visible focus rings for keyboard 
 * navigation (Requirement 8.7).
 * 
 * Requirements Reference:
 * - 2.5: THE system SHALL allow filtering founders by: industry, company stage, location
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 * 
 * @example
 * // Basic select with label
 * <Select 
 *   label="Industry" 
 *   options={['Fintech', 'HealthTech', 'EdTech']} 
 *   placeholder="Select industry"
 * />
 * 
 * // With option objects for different value/label
 * <Select 
 *   label="Stage" 
 *   options={[
 *     { value: 'seed', label: 'Seed' },
 *     { value: 'series-a', label: 'Series A' },
 *   ]} 
 * />
 * 
 * // With error state
 * <Select label="Location" options={locations} error="Please select a location" />
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      options,
      placeholder,
      error,
      warning,
      helperText,
      leftAddon,
      fullWidth = false,
      disabled = false,
      className = '',
      id,
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref
  ) => {
    // Generate stable IDs for accessibility
    const generatedId = useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;
    const warningId = `${selectId}-warning`;
    const helperId = `${selectId}-helper`;

    // Build aria-describedby based on what's rendered
    const describedByIds: string[] = [];
    if (ariaDescribedBy) describedByIds.push(ariaDescribedBy);
    if (error) describedByIds.push(errorId);
    else if (warning) describedByIds.push(warningId);
    else if (helperText) describedByIds.push(helperId);

    const hasError = Boolean(error);
    const hasWarning = Boolean(warning) && !hasError;

    // Determine border and focus ring colors based on state
    const getStateStyles = () => {
      if (hasError) {
        return 'border-error-500 focus-visible:ring-error-500 focus-visible:border-error-500';
      }
      if (hasWarning) {
        return 'border-warning-500 bg-warning-50 focus-visible:ring-warning-500 focus-visible:border-warning-500';
      }
      return 'border-slate-300 focus-visible:ring-primary-500 focus-visible:border-primary-500';
    };

    // Normalize options to always have value and label
    const normalizedOptions: SelectOption[] = options.map((opt) => 
      typeof opt === 'string' ? { value: opt, label: opt } : opt
    );

    return (
      <div className={`${fullWidth ? 'w-full' : ''}`}>
        {/* Label */}
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            {label}
          </label>
        )}

        {/* Select wrapper for addons */}
        <div className="relative">
          {/* Left addon */}
          {leftAddon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              {leftAddon}
            </div>
          )}

          {/* Select element */}
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            aria-invalid={hasError}
            aria-describedby={describedByIds.length > 0 ? describedByIds.join(' ') : undefined}
            className={`
              block rounded-md border appearance-none
              text-sm text-slate-900
              transition-colors duration-150 ease-in-out
              focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-0
              ${fullWidth ? 'w-full' : ''}
              ${leftAddon ? 'pl-10' : 'pl-3'}
              pr-10
              py-2
              ${getStateStyles()}
              ${disabled
                ? 'bg-slate-50 text-slate-400 cursor-not-allowed'
                : hasWarning
                  ? '' // bg-warning-50 is set in getStateStyles
                  : 'bg-white'
              }
              ${className}
            `.trim().replace(/\s+/g, ' ')}
            {...props}
          >
            {placeholder && (
              <option value="" className="text-slate-400">
                {placeholder}
              </option>
            )}
            {normalizedOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {/* Dropdown arrow icon */}
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </div>

        {/* Error message (highest priority) */}
        {error && (
          <p
            id={errorId}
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
            {error}
          </p>
        )}

        {/* Warning message (shown when no error) */}
        {!error && warning && (
          <p
            id={warningId}
            className="mt-1.5 text-sm text-warning-600 flex items-center gap-1"
            role="status"
          >
            <svg
              className="h-4 w-4 flex-shrink-0"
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
            {warning}
          </p>
        )}

        {/* Helper text (only shown when no error and no warning) */}
        {!error && !warning && helperText && (
          <p
            id={helperId}
            className="mt-1.5 text-sm text-slate-500"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';

export default Select;
