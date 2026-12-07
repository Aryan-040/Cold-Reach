'use client';

import React, { forwardRef, HTMLAttributes, ReactNode } from 'react';

// =============================================================================
// Card Component
// A container component with header, body, and footer subcomponents
// =============================================================================

export type CardVariant = 'default' | 'elevated' | 'bordered';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Visual style variant */
  variant?: CardVariant;
  /** Whether the card is interactive (hover effects) */
  interactive?: boolean;
  /** Card content */
  children: ReactNode;
}

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  /** Optional title for the card header */
  title?: string;
  /** Optional subtitle/description */
  subtitle?: string;
  /** Optional action element (e.g., button, menu) */
  action?: ReactNode;
  children?: ReactNode;
}

export interface CardBodyProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** Align footer content */
  align?: 'left' | 'center' | 'right' | 'between';
  children: ReactNode;
}

// Variant styles
const variantStyles: Record<CardVariant, string> = {
  default: 'bg-white border border-slate-200',
  elevated: 'bg-white shadow-md',
  bordered: 'bg-white border-2 border-slate-200',
};

/**
 * Card Component
 * 
 * A flexible container component that supports multiple variants and can
 * optionally be interactive with hover effects. Use with Card.Header,
 * Card.Body, and Card.Footer for structured layouts.
 * 
 * @example
 * // Basic card
 * <Card>
 *   <Card.Header title="Card Title" subtitle="Optional subtitle" />
 *   <Card.Body>Content goes here</Card.Body>
 *   <Card.Footer>
 *     <Button>Action</Button>
 *   </Card.Footer>
 * </Card>
 */
const CardRoot = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      variant = 'default',
      interactive = false,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={`
          rounded-lg overflow-hidden
          ${variantStyles[variant]}
          ${interactive
            ? 'transition-all duration-150 ease-in-out cursor-pointer hover:shadow-lg focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2'
            : ''
          }
          ${className}
        `.trim().replace(/\s+/g, ' ')}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardRoot.displayName = 'Card';

/**
 * Card.Header Component
 * 
 * Header section of a card, typically containing a title, subtitle, and optional action.
 */
const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(
  (
    {
      title,
      subtitle,
      action,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    // If children are provided, render them directly
    if (children) {
      return (
        <div
          ref={ref}
          className={`px-4 py-3 border-b border-slate-100 ${className}`.trim()}
          {...props}
        >
          {children}
        </div>
      );
    }

    // Otherwise, render structured header
    return (
      <div
        ref={ref}
        className={`px-4 py-3 border-b border-slate-100 flex items-start justify-between gap-4 ${className}`.trim()}
        {...props}
      >
        <div className="flex-1 min-w-0">
          {title && (
            <h3 className="text-base font-semibold text-slate-900 truncate">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="mt-0.5 text-sm text-slate-500 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {action && (
          <div className="flex-shrink-0">
            {action}
          </div>
        )}
      </div>
    );
  }
);

CardHeader.displayName = 'Card.Header';

/**
 * Card.Body Component
 * 
 * Main content area of a card.
 */
const CardBody = forwardRef<HTMLDivElement, CardBodyProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`px-4 py-4 ${className}`.trim()}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardBody.displayName = 'Card.Body';

/**
 * Card.Footer Component
 * 
 * Footer section of a card, typically containing actions.
 */
const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(
  (
    {
      align = 'right',
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const alignStyles: Record<typeof align, string> = {
      left: 'justify-start',
      center: 'justify-center',
      right: 'justify-end',
      between: 'justify-between',
    };

    return (
      <div
        ref={ref}
        className={`
          px-4 py-3 border-t border-slate-100 bg-slate-50
          flex items-center gap-3
          ${alignStyles[align]}
          ${className}
        `.trim().replace(/\s+/g, ' ')}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardFooter.displayName = 'Card.Footer';

// Compose the Card component with its subcomponents
export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
});

export default Card;
