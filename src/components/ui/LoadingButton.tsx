'use client';

import { forwardRef, ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Spinner, SpinnerSize } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface LoadingButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Whether the button is in a loading state
   * @default false
   */
  isLoading?: boolean;
  /**
   * Text to show while loading (replaces children)
   * If not provided, children are hidden but space is preserved
   */
  loadingText?: string;
  /**
   * Visual style variant
   * @default 'primary'
   */
  variant?: ButtonVariant;
  /**
   * Size of the button
   * @default 'md'
   */
  size?: ButtonSize;
  /**
   * Icon to show before the text
   */
  leftIcon?: ReactNode;
  /**
   * Icon to show after the text
   */
  rightIcon?: ReactNode;
  /**
   * Whether the button takes the full width of its container
   * @default false
   */
  fullWidth?: boolean;
}

/**
 * LoadingButton component - Button with integrated loading state
 * 
 * Extends a standard button with loading indicator support.
 * When loading, the button is disabled and shows a spinner.
 * 
 * @example
 * // Basic usage
 * <LoadingButton isLoading={isSaving} onClick={handleSave}>
 *   Save Changes
 * </LoadingButton>
 * 
 * // With loading text
 * <LoadingButton 
 *   isLoading={isSubmitting} 
 *   loadingText="Submitting..."
 *   onClick={handleSubmit}
 * >
 *   Submit
 * </LoadingButton>
 * 
 * // Different variants
 * <LoadingButton variant="outline" size="sm">Small Outline</LoadingButton>
 * <LoadingButton variant="danger" isLoading>Deleting...</LoadingButton>
 */
export const LoadingButton = forwardRef<HTMLButtonElement, LoadingButtonProps>(
  (
    {
      isLoading = false,
      loadingText,
      variant = 'primary',
      size = 'md',
      leftIcon,
      rightIcon,
      fullWidth = false,
      className,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    // Size mappings
    const sizeClasses = {
      sm: 'px-3 py-1.5 text-sm gap-1.5 min-h-[32px]',
      md: 'px-4 py-2 text-sm gap-2 min-h-[40px]',
      lg: 'px-6 py-3 text-base gap-2.5 min-h-[48px]',
    };

    // Spinner size mappings
    const spinnerSizes: Record<ButtonSize, SpinnerSize> = {
      sm: 'sm',
      md: 'sm',
      lg: 'md',
    };

    // Variant style mappings
    const variantClasses = {
      primary: cn(
        'bg-primary-600 text-white',
        'hover:bg-primary-700',
        'active:bg-primary-800',
        'focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
        'disabled:bg-primary-300 dark:disabled:bg-primary-800'
      ),
      secondary: cn(
        'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100',
        'hover:bg-slate-200 dark:hover:bg-slate-700',
        'active:bg-slate-300 dark:active:bg-slate-600',
        'focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2',
        'disabled:bg-slate-100 dark:disabled:bg-slate-800'
      ),
      outline: cn(
        'border border-slate-300 dark:border-slate-600 bg-transparent text-slate-700 dark:text-slate-200',
        'hover:bg-slate-50 dark:hover:bg-slate-800',
        'active:bg-slate-100 dark:active:bg-slate-700',
        'focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2',
        'disabled:border-slate-200 dark:disabled:border-slate-700'
      ),
      ghost: cn(
        'bg-transparent text-slate-700 dark:text-slate-200',
        'hover:bg-slate-100 dark:hover:bg-slate-800',
        'active:bg-slate-200 dark:active:bg-slate-700',
        'focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2'
      ),
      danger: cn(
        'bg-error-600 text-white',
        'hover:bg-error-700',
        'active:bg-error-800',
        'focus-visible:ring-2 focus-visible:ring-error-500 focus-visible:ring-offset-2',
        'disabled:bg-error-300 dark:disabled:bg-error-800'
      ),
    };

    // Spinner color based on variant
    const spinnerColor = variant === 'primary' || variant === 'danger' ? 'white' : 'primary';

    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={cn(
          // Base styles
          'relative inline-flex items-center justify-center font-medium',
          'rounded-md transition-colors duration-150',
          // Disabled state
          'disabled:cursor-not-allowed disabled:opacity-60',
          // Size
          sizeClasses[size],
          // Variant
          variantClasses[variant],
          // Full width
          fullWidth && 'w-full',
          className
        )}
        aria-busy={isLoading}
        aria-disabled={isDisabled}
        {...props}
      >
        {/* Loading spinner */}
        {isLoading && (
          <Spinner
            size={spinnerSizes[size]}
            color={spinnerColor}
            label={loadingText || 'Loading'}
            className="absolute"
          />
        )}

        {/* Button content */}
        <span
          className={cn(
            'inline-flex items-center gap-inherit',
            // Hide content (but preserve space) when loading without loadingText
            isLoading && !loadingText && 'invisible'
          )}
        >
          {leftIcon && !isLoading && (
            <span className="flex-shrink-0">{leftIcon}</span>
          )}
          
          {isLoading && loadingText ? loadingText : children}
          
          {rightIcon && !isLoading && (
            <span className="flex-shrink-0">{rightIcon}</span>
          )}
        </span>
      </button>
    );
  }
);

LoadingButton.displayName = 'LoadingButton';
