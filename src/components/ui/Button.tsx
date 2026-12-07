'use client';

import React, { forwardRef, ButtonHTMLAttributes, ReactNode } from 'react';

// =============================================================================
// Button Component
// A versatile button component with multiple variants, sizes, and states
// =============================================================================

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual style variant */
  variant?: ButtonVariant;
  /** Button size */
  size?: ButtonSize;
  /** Loading state - shows spinner and disables interactions */
  loading?: boolean;
  /** Icon to display before button text */
  icon?: ReactNode;
  /** Icon to display after button text */
  iconAfter?: ReactNode;
  /** Full width button */
  fullWidth?: boolean;
  /** Button content */
  children: ReactNode;
}

// Variant styles using design tokens from globals.css
const variantStyles: Record<ButtonVariant, string> = {
  primary: `
    bg-primary-600 text-white
    hover:bg-primary-700
    active:bg-primary-800
    disabled:bg-primary-300 disabled:cursor-not-allowed
  `,
  secondary: `
    bg-slate-100 text-slate-900
    hover:bg-slate-200
    active:bg-slate-300
    disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed
  `,
  outline: `
    bg-transparent text-slate-700 border border-slate-300
    hover:bg-slate-50 hover:border-slate-400
    active:bg-slate-100
    disabled:bg-transparent disabled:text-slate-300 disabled:border-slate-200 disabled:cursor-not-allowed
  `,
  ghost: `
    bg-transparent text-slate-700
    hover:bg-slate-100
    active:bg-slate-200
    disabled:bg-transparent disabled:text-slate-300 disabled:cursor-not-allowed
  `,
  danger: `
    bg-error-500 text-white
    hover:bg-error-600
    active:bg-error-700
    disabled:bg-error-300 disabled:cursor-not-allowed
  `,
};

// Size styles
const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2.5',
};

// Icon size classes based on button size
const iconSizeStyles: Record<ButtonSize, string> = {
  sm: 'h-4 w-4',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

// Loading spinner component
const LoadingSpinner: React.FC<{ size: ButtonSize }> = ({ size }) => {
  const spinnerSize = iconSizeStyles[size];
  return (
    <svg
      className={`animate-spin ${spinnerSize}`}
      xmlns="http://www.w3.org/2000/svg"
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
  );
};

/**
 * Button Component
 * 
 * A flexible button component that supports multiple variants, sizes, loading states,
 * and icons. All interactive states include visible focus rings for keyboard navigation
 * (Requirement 8.7).
 * 
 * @example
 * // Primary button
 * <Button variant="primary">Click me</Button>
 * 
 * // With loading state
 * <Button loading>Saving...</Button>
 * 
 * // With icon
 * <Button icon={<PlusIcon />}>Add item</Button>
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      icon,
      iconAfter,
      fullWidth = false,
      className = '',
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`
          inline-flex items-center justify-center
          font-medium rounded-md
          transition-colors duration-150 ease-in-out
          focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${fullWidth ? 'w-full' : ''}
          ${className}
        `.trim().replace(/\s+/g, ' ')}
        aria-busy={loading}
        aria-disabled={isDisabled}
        {...props}
      >
        {loading ? (
          <LoadingSpinner size={size} />
        ) : icon ? (
          <span className={`flex-shrink-0 ${iconSizeStyles[size]}`} aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span>{children}</span>
        {!loading && iconAfter && (
          <span className={`flex-shrink-0 ${iconSizeStyles[size]}`} aria-hidden="true">
            {iconAfter}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
