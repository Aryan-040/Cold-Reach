'use client';

import { cn } from '@/lib/utils';

export type SkeletonVariant = 'text' | 'circle' | 'rect';

export interface SkeletonProps {
  /**
   * The variant of the skeleton
   * - text: rounded rectangle suitable for text lines
   * - circle: circular shape suitable for avatars
   * - rect: rectangular shape suitable for images/cards
   */
  variant?: SkeletonVariant;
  /**
   * Width of the skeleton. Can be a Tailwind class or a CSS value.
   * @default 'w-full' for text/rect, 'w-10' for circle
   */
  width?: string;
  /**
   * Height of the skeleton. Can be a Tailwind class or a CSS value.
   * @default 'h-4' for text, 'h-10' for circle, 'h-20' for rect
   */
  height?: string;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Number of skeleton lines to render (for text variant)
   * @default 1
   */
  lines?: number;
  /**
   * Whether to animate the skeleton
   * @default true
   */
  animate?: boolean;
}

/**
 * Skeleton component for loading states
 * 
 * Uses a subtle shimmer animation that respects reduced motion preferences.
 * 
 * @example
 * // Single line text skeleton
 * <Skeleton variant="text" width="w-3/4" />
 * 
 * // Avatar skeleton
 * <Skeleton variant="circle" width="w-12" height="h-12" />
 * 
 * // Multiple text lines
 * <Skeleton variant="text" lines={3} />
 */
export function Skeleton({
  variant = 'text',
  width,
  height,
  className,
  lines = 1,
  animate = true,
}: SkeletonProps) {
  // Default dimensions based on variant
  const defaultDimensions = {
    text: { width: 'w-full', height: 'h-4' },
    circle: { width: 'w-10', height: 'h-10' },
    rect: { width: 'w-full', height: 'h-20' },
  };

  const resolvedWidth = width || defaultDimensions[variant].width;
  const resolvedHeight = height || defaultDimensions[variant].height;

  // Shape classes based on variant
  const shapeClasses = {
    text: 'rounded',
    circle: 'rounded-full',
    rect: 'rounded-md',
  };

  const baseClasses = cn(
    // Base skeleton styling
    'bg-slate-200 dark:bg-slate-700',
    // Shimmer animation
    animate && 'animate-shimmer bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-700 dark:via-slate-600 dark:to-slate-700 bg-[length:200%_100%]',
    // Shape
    shapeClasses[variant],
    // Dimensions
    resolvedWidth,
    resolvedHeight,
    className
  );

  // For multiple text lines
  if (variant === 'text' && lines > 1) {
    return (
      <div className="space-y-2" role="status" aria-label="Loading">
        {Array.from({ length: lines }).map((_, index) => (
          <div
            key={index}
            className={cn(
              baseClasses,
              // Make last line shorter for natural appearance
              index === lines - 1 && 'w-3/4'
            )}
            aria-hidden="true"
          />
        ))}
        <span className="sr-only">Loading...</span>
      </div>
    );
  }

  return (
    <div
      className={baseClasses}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
}
