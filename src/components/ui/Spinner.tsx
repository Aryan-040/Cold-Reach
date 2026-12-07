'use client';

import { cn } from '@/lib/utils';

export type SpinnerSize = 'sm' | 'md' | 'lg';

export interface SpinnerProps {
  /**
   * Size of the spinner
   * - sm: 16px
   * - md: 24px (default)
   * - lg: 40px
   * @default 'md'
   */
  size?: SpinnerSize;
  /**
   * Color of the spinner
   * @default 'primary'
   */
  color?: 'primary' | 'white' | 'muted';
  /**
   * Accessible label for screen readers
   * @default 'Loading'
   */
  label?: string;
  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * Spinner component for indicating loading state
 * 
 * An accessible loading indicator with configurable size and color.
 * Uses CSS animations that respect reduced motion preferences.
 * 
 * @example
 * // Basic spinner
 * <Spinner />
 * 
 * // Large white spinner (for dark backgrounds)
 * <Spinner size="lg" color="white" />
 * 
 * // With custom label
 * <Spinner label="Saving changes" />
 */
export function Spinner({
  size = 'md',
  color = 'primary',
  label = 'Loading',
  className,
}: SpinnerProps) {
  // Size mappings
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-10 h-10',
  };

  // Color mappings
  const colorClasses = {
    primary: 'text-primary-600 dark:text-primary-400',
    white: 'text-white',
    muted: 'text-slate-400 dark:text-slate-500',
  };

  // Border thickness based on size
  const borderWidth = {
    sm: 'border-2',
    md: 'border-2',
    lg: 'border-[3px]',
  };

  return (
    <div
      className={cn('inline-flex items-center justify-center', className)}
      role="status"
      aria-label={label}
    >
      <div
        className={cn(
          // Size
          sizeClasses[size],
          // Circular border
          'rounded-full',
          borderWidth[size],
          // Color: transparent top, colored rest
          'border-current border-t-transparent',
          colorClasses[color],
          // Animation
          'animate-spin'
        )}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
