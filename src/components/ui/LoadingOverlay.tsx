'use client';

import { cn } from '@/lib/utils';
import { Spinner, SpinnerSize } from './Spinner';

export interface LoadingOverlayProps {
  /**
   * Whether the overlay is visible
   * @default true
   */
  isLoading?: boolean;
  /**
   * Whether the overlay covers the full page or just its container
   * @default false
   */
  fullPage?: boolean;
  /**
   * Size of the spinner
   * @default 'lg'
   */
  spinnerSize?: SpinnerSize;
  /**
   * Optional message to display below the spinner
   */
  message?: string;
  /**
   * Background opacity level
   * @default 'medium'
   */
  opacity?: 'light' | 'medium' | 'heavy';
  /**
   * Whether to blur the content behind the overlay
   * @default true
   */
  blur?: boolean;
  /**
   * Additional CSS classes for the overlay container
   */
  className?: string;
  /**
   * Children to render (useful for wrapper pattern)
   */
  children?: React.ReactNode;
}

/**
 * LoadingOverlay component for full-page or container overlay loading states
 * 
 * Can be used as a wrapper around content or as an absolute positioned overlay.
 * When used as a wrapper, the overlay appears over the children when loading.
 * 
 * @example
 * // Container overlay
 * <div className="relative">
 *   <MyContent />
 *   <LoadingOverlay isLoading={isLoading} message="Saving..." />
 * </div>
 * 
 * // Full page overlay
 * <LoadingOverlay isLoading={isSaving} fullPage message="Processing your request..." />
 * 
 * // As a wrapper
 * <LoadingOverlay isLoading={loading}>
 *   <MyContent />
 * </LoadingOverlay>
 */
export function LoadingOverlay({
  isLoading = true,
  fullPage = false,
  spinnerSize = 'lg',
  message,
  opacity = 'medium',
  blur = true,
  className,
  children,
}: LoadingOverlayProps) {
  // Opacity mappings
  const opacityClasses = {
    light: 'bg-background/50 dark:bg-slate-900/50',
    medium: 'bg-background/75 dark:bg-slate-900/75',
    heavy: 'bg-background/90 dark:bg-slate-900/90',
  };

  // If not loading, just render children (if any)
  if (!isLoading) {
    return children ? <>{children}</> : null;
  }

  const overlayContent = (
    <div
      className={cn(
        // Positioning
        fullPage ? 'fixed inset-0 z-[1400]' : 'absolute inset-0 z-10',
        // Flexbox centering
        'flex flex-col items-center justify-center',
        // Background
        opacityClasses[opacity],
        // Blur effect
        blur && 'backdrop-blur-sm',
        // Transitions
        'transition-opacity duration-200',
        className
      )}
      role="alert"
      aria-busy="true"
      aria-live="polite"
    >
      <Spinner size={spinnerSize} />
      
      {message && (
        <p className="mt-4 text-sm font-medium text-foreground/80 animate-pulse">
          {message}
        </p>
      )}
    </div>
  );

  // If used as a wrapper with children
  if (children) {
    return (
      <div className="relative">
        {children}
        {overlayContent}
      </div>
    );
  }

  return overlayContent;
}
