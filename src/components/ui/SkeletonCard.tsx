'use client';

import { cn } from '@/lib/utils';
import { Skeleton } from './Skeleton';

export interface SkeletonCardProps {
  /**
   * Whether to show a header area (avatar + title + subtitle)
   * @default true
   */
  showHeader?: boolean;
  /**
   * Whether to show avatar in the header
   * @default true
   */
  showAvatar?: boolean;
  /**
   * Number of content lines to show
   * @default 3
   */
  contentLines?: number;
  /**
   * Whether to show footer area (action buttons)
   * @default false
   */
  showFooter?: boolean;
  /**
   * Whether to show an image placeholder at the top
   * @default false
   */
  showImage?: boolean;
  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * SkeletonCard component for card-shaped loading states
 * 
 * Mimics the structure of a typical card component with optional
 * image, header (avatar + text), content, and footer areas.
 * 
 * @example
 * // Basic card skeleton
 * <SkeletonCard />
 * 
 * // Card with image and footer
 * <SkeletonCard showImage showFooter />
 * 
 * // List of card skeletons
 * {Array.from({ length: 3 }).map((_, i) => (
 *   <SkeletonCard key={i} />
 * ))}
 */
export function SkeletonCard({
  showHeader = true,
  showAvatar = true,
  contentLines = 3,
  showFooter = false,
  showImage = false,
  className,
}: SkeletonCardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-surface-elevated p-4 shadow-sm',
        className
      )}
      role="status"
      aria-label="Loading card"
    >
      {/* Image placeholder */}
      {showImage && (
        <Skeleton
          variant="rect"
          height="h-40"
          className="mb-4 -mx-4 -mt-4 rounded-t-lg rounded-b-none"
        />
      )}

      {/* Header with avatar and text */}
      {showHeader && (
        <div className="flex items-center gap-3 mb-4">
          {showAvatar && (
            <Skeleton variant="circle" width="w-10" height="h-10" />
          )}
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" width="w-32" height="h-4" />
            <Skeleton variant="text" width="w-24" height="h-3" />
          </div>
        </div>
      )}

      {/* Content lines */}
      {contentLines > 0 && (
        <div className="space-y-2">
          {Array.from({ length: contentLines }).map((_, index) => (
            <Skeleton
              key={index}
              variant="text"
              height="h-3"
              width={index === contentLines - 1 ? 'w-2/3' : 'w-full'}
            />
          ))}
        </div>
      )}

      {/* Footer with action buttons */}
      {showFooter && (
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
          <Skeleton variant="rect" width="w-20" height="h-8" className="rounded-md" />
          <Skeleton variant="rect" width="w-20" height="h-8" className="rounded-md" />
        </div>
      )}

      <span className="sr-only">Loading...</span>
    </div>
  );
}
