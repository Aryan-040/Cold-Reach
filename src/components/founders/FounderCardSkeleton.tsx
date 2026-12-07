'use client';

import { Skeleton } from '@/components/ui';

// =============================================================================
// FounderCardSkeleton Component
// Loading skeleton for FounderCard
// Requirements Reference: 8.4 - Loading states and skeleton screens
// =============================================================================

export interface FounderCardSkeletonProps {
  /** Additional CSS classes */
  className?: string;
  /** Whether to show in compact mode */
  compact?: boolean;
}

/**
 * FounderCardSkeleton Component
 * 
 * Displays a loading skeleton that matches the layout of FounderCard.
 * Used during data fetching to maintain layout stability.
 * 
 * @example
 * ```tsx
 * // Single skeleton
 * <FounderCardSkeleton />
 * 
 * // Grid of skeletons
 * {Array.from({ length: 6 }).map((_, i) => (
 *   <FounderCardSkeleton key={i} />
 * ))}
 * ```
 */
export function FounderCardSkeleton({ className = '', compact = false }: FounderCardSkeletonProps) {
  return (
    <div
      className={`
        relative rounded-lg border border-slate-200 bg-white overflow-hidden
        ${className}
      `}
      role="status"
      aria-label="Loading founder card"
    >
      <div className={compact ? 'p-3' : 'p-4'}>
        {/* Match score badge skeleton */}
        <div className="absolute top-3 right-3">
          <Skeleton variant="rect" width="w-14" height="h-6" className="rounded-full" />
        </div>

        {/* Header: Avatar + Name */}
        <div className="flex items-start gap-3 mb-3 pr-20">
          <Skeleton 
            variant="circle" 
            width={compact ? 'w-10' : 'w-12'} 
            height={compact ? 'h-10' : 'h-12'} 
          />
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" width="w-32" height="h-5" />
            <Skeleton variant="text" width="w-24" height="h-4" />
          </div>
        </div>

        {/* Company info skeleton */}
        <div className="flex items-center gap-2 mb-2">
          <Skeleton variant="rect" width="w-4" height="h-4" className="rounded flex-shrink-0" />
          <Skeleton variant="text" width="w-36" height="h-4" />
        </div>

        {/* Location skeleton */}
        <div className="flex items-center gap-2 mb-3">
          <Skeleton variant="rect" width="w-4" height="h-4" className="rounded flex-shrink-0" />
          <Skeleton variant="text" width="w-28" height="h-4" />
        </div>

        {/* Badges skeleton */}
        <div className="flex gap-2 mb-3">
          <Skeleton variant="rect" width="w-16" height="h-5" className="rounded" />
          <Skeleton variant="rect" width="w-20" height="h-5" className="rounded" />
        </div>

        {/* Commonality skeleton */}
        <div className="mt-3 p-2.5 bg-slate-50 rounded-md">
          <div className="flex items-start gap-2">
            <Skeleton variant="rect" width="w-4" height="h-4" className="flex-shrink-0" />
            <div className="flex-1 space-y-1">
              <Skeleton variant="text" width="w-full" height="h-3" />
              <Skeleton variant="text" width="w-3/4" height="h-3" />
            </div>
          </div>
        </div>

        {/* Action buttons skeleton */}
        <div className="mt-4 flex items-center justify-end gap-2">
          <Skeleton variant="rect" width="w-8" height="h-8" className="rounded-md" />
          <Skeleton variant="rect" width="w-32" height="h-8" className="rounded-md" />
        </div>
      </div>

      <span className="sr-only">Loading...</span>
    </div>
  );
}

export default FounderCardSkeleton;
