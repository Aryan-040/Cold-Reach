'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';

/**
 * RegenerateEmailButton Component
 *
 * A button with dropdown menu for regenerating email with different variations.
 * Calls POST /api/email/regenerate with the selected variation hint.
 *
 * Requirements Reference:
 * - 3.5: Regenerate option that creates alternative version while maintaining commonality focus
 * - 8.4: Loading states for async operations
 * - 8.7: Visible focus states for keyboard navigation
 */

// =============================================================================
// Types
// =============================================================================

export interface RegenerateEmailButtonProps {
  /** ID of the founder the email is for */
  founderId: string;
  /** Current email subject to vary from */
  currentSubject: string;
  /** Current email body to vary from */
  currentBody: string;
  /** Callback when email is successfully regenerated */
  onRegenerated: (email: { subject: string; body: string }) => void;
  /** Optional callback for error handling */
  onError?: (error: string) => void;
  /** Whether the button is disabled */
  disabled?: boolean;
  /** Additional class names */
  className?: string;
}

/** Variation options for email regeneration */
interface VariationOption {
  value: string;
  label: string;
  description?: string;
}

// =============================================================================
// Variation Options
// =============================================================================

const VARIATION_OPTIONS: VariationOption[] = [
  { value: 'more-casual', label: 'More casual', description: 'Friendly, conversational tone' },
  { value: 'more-professional', label: 'More professional', description: 'Formal, business tone' },
  { value: 'shorter', label: 'Shorter', description: 'Concise and to the point' },
  { value: 'longer', label: 'Longer', description: 'More detailed with context' },
  { value: 'different-opening', label: 'Different opening', description: 'New hook or intro' },
  { value: 'different-angle', label: 'Different angle', description: 'Fresh perspective' },
  { value: 'emphasize-skills', label: 'Emphasize skills', description: 'Focus on technical abilities' },
  { value: 'emphasize-connection', label: 'Emphasize shared connection', description: 'Focus on commonalities' },
];

// =============================================================================
// Icons
// =============================================================================

/** RefreshCw icon from lucide-react style */
const RefreshIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 2v6h-6" />
    <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
    <path d="M3 22v-6h6" />
    <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
  </svg>
);

/** Chevron down icon for dropdown indicator */
const ChevronDownIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/** Loading spinner */
const LoadingSpinner = ({ className }: { className?: string }) => (
  <svg
    className={cn('animate-spin', className)}
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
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
);

// =============================================================================
// Component
// =============================================================================

/**
 * RegenerateEmailButton
 *
 * Button with dropdown menu for regenerating emails with variation hints.
 * Shows a loading state during regeneration and handles API errors gracefully.
 *
 * @example
 * ```tsx
 * <RegenerateEmailButton
 *   founderId="founder-123"
 *   currentSubject="Let's connect"
 *   currentBody="Hi, I noticed we both..."
 *   onRegenerated={(email) => setEmail(email)}
 *   onError={(error) => toast.error(error)}
 * />
 * ```
 */
export function RegenerateEmailButton({
  founderId,
  currentSubject,
  currentBody,
  onRegenerated,
  onError,
  disabled = false,
  className,
}: RegenerateEmailButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingHint, setLoadingHint] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Close dropdown on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen]);

  /**
   * Regenerate email with optional variation hint
   */
  const handleRegenerate = useCallback(async (variationHint?: string) => {
    if (isLoading || disabled) return;

    setIsLoading(true);
    setLoadingHint(variationHint || null);
    setIsOpen(false);

    try {
      const response = await fetch('/api/email/regenerate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          founderId,
          previousSubject: currentSubject,
          previousBody: currentBody,
          variationHint,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        const errorMessage = result.error?.message || 'Failed to regenerate email';
        onError?.(errorMessage);
        return;
      }

      // Call success callback with new email data
      onRegenerated({
        subject: result.data.subject,
        body: result.data.body,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error occurred';
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
      setLoadingHint(null);
    }
  }, [founderId, currentSubject, currentBody, onRegenerated, onError, isLoading, disabled]);

  /**
   * Handle keyboard navigation in dropdown
   */
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setIsOpen(!isOpen);
    } else if (event.key === 'ArrowDown' && !isOpen) {
      event.preventDefault();
      setIsOpen(true);
    }
  };

  /**
   * Handle option selection via keyboard
   */
  const handleOptionKeyDown = (event: React.KeyboardEvent, variationHint: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleRegenerate(variationHint);
    }
  };

  const isDisabled = disabled || isLoading;

  return (
    <div className={cn('relative inline-block', className)} ref={dropdownRef}>
      {/* Main button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => !isDisabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        disabled={isDisabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-busy={isLoading}
        className={cn(
          // Base styles
          'inline-flex items-center justify-center gap-2',
          'px-4 py-2 text-sm font-medium rounded-md',
          'transition-colors duration-150 ease-in-out',
          // Outline variant styling
          'border border-slate-300 bg-transparent text-slate-700',
          'hover:bg-slate-50 hover:border-slate-400',
          'active:bg-slate-100',
          // Focus states (Requirement 8.7)
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
          // Disabled state
          'disabled:bg-transparent disabled:text-slate-400 disabled:border-slate-200',
          'disabled:cursor-not-allowed disabled:opacity-60'
        )}
      >
        {isLoading ? (
          <LoadingSpinner className="h-4 w-4" />
        ) : (
          <RefreshIcon className="h-4 w-4" />
        )}
        <span>{isLoading ? 'Regenerating...' : 'Regenerate'}</span>
        {!isLoading && (
          <ChevronDownIcon
            className={cn(
              'h-4 w-4 transition-transform duration-200',
              isOpen && 'rotate-180'
            )}
          />
        )}
      </button>

      {/* Dropdown menu */}
      {isOpen && !isLoading && (
        <div
          className={cn(
            'absolute z-50 mt-1 w-64',
            'bg-white border border-slate-200 rounded-md shadow-lg',
            'py-1 max-h-80 overflow-y-auto',
            // Animation
            'animate-in fade-in-0 zoom-in-95 duration-100'
          )}
          role="listbox"
          aria-label="Email variation options"
        >
          {/* Quick regenerate option (no specific variation) */}
          <button
            type="button"
            onClick={() => handleRegenerate()}
            onKeyDown={(e) => handleOptionKeyDown(e, '')}
            className={cn(
              'w-full px-4 py-2.5 text-left',
              'text-sm font-medium text-slate-900',
              'hover:bg-slate-50 focus:bg-slate-50',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
              'border-b border-slate-100'
            )}
            role="option"
            aria-selected={false}
          >
            <div className="flex items-center gap-2">
              <RefreshIcon className="h-4 w-4 text-slate-500" />
              <span>Quick regenerate</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 ml-6">
              Generate a new version without specific direction
            </p>
          </button>

          {/* Variation options */}
          <div className="py-1">
            <div className="px-4 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Variations
            </div>
            {VARIATION_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleRegenerate(option.value)}
                onKeyDown={(e) => handleOptionKeyDown(e, option.value)}
                className={cn(
                  'w-full px-4 py-2 text-left',
                  'text-sm text-slate-700',
                  'hover:bg-slate-50 focus:bg-slate-50',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500'
                )}
                role="option"
                aria-selected={false}
              >
                <span className="font-medium">{option.label}</span>
                {option.description && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    {option.description}
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading indicator tooltip */}
      {isLoading && loadingHint && (
        <div
          className={cn(
            'absolute left-0 top-full mt-1 z-50',
            'px-2 py-1 text-xs text-slate-600 bg-slate-100 rounded',
            'whitespace-nowrap'
          )}
        >
          Applying: {VARIATION_OPTIONS.find((o) => o.value === loadingHint)?.label || loadingHint}
        </div>
      )}
    </div>
  );
}

export default RegenerateEmailButton;
