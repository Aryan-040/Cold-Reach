'use client';

import { cn } from '@/lib/utils';
import { Skeleton } from './Skeleton';

export interface SkeletonProfileProps {
  /**
   * Size of the avatar
   * @default 'lg'
   */
  avatarSize?: 'sm' | 'md' | 'lg' | 'xl';
  /**
   * Whether to show the bio/description area
   * @default true
   */
  showBio?: boolean;
  /**
   * Number of detail rows (key-value pairs) to show
   * @default 4
   */
  detailRows?: number;
  /**
   * Whether to show action buttons
   * @default false
   */
  showActions?: boolean;
  /**
   * Layout orientation
   * @default 'vertical'
   */
  layout?: 'vertical' | 'horizontal';
  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * SkeletonProfile component for profile page loading states
 * 
 * Renders a skeleton representation of a user/founder profile with
 * avatar, name, details, and optional bio and action areas.
 * 
 * @example
 * // Basic profile skeleton
 * <SkeletonProfile />
 * 
 * // Horizontal layout with actions
 * <SkeletonProfile layout="horizontal" showActions />
 * 
 * // Compact profile
 * <SkeletonProfile avatarSize="sm" detailRows={2} showBio={false} />
 */
export function SkeletonProfile({
  avatarSize = 'lg',
  showBio = true,
  detailRows = 4,
  showActions = false,
  layout = 'vertical',
  className,
}: SkeletonProfileProps) {
  // Avatar size mappings
  const avatarSizes = {
    sm: 'w-12 h-12',
    md: 'w-16 h-16',
    lg: 'w-20 h-20',
    xl: 'w-28 h-28',
  };

  const avatarDimension = avatarSizes[avatarSize];

  const isHorizontal = layout === 'horizontal';

  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-surface-elevated p-6',
        className
      )}
      role="status"
      aria-label="Loading profile"
    >
      <div className={cn(
        'flex gap-6',
        isHorizontal ? 'flex-row items-start' : 'flex-col items-center text-center'
      )}>
        {/* Avatar */}
        <Skeleton
          variant="circle"
          className={cn(avatarDimension, 'flex-shrink-0')}
        />

        {/* Main content */}
        <div className={cn(
          'flex-1 w-full',
          !isHorizontal && 'flex flex-col items-center'
        )}>
          {/* Name and subtitle */}
          <div className={cn(
            'space-y-2 mb-4',
            !isHorizontal && 'flex flex-col items-center'
          )}>
            <Skeleton
              variant="text"
              width="w-48"
              height="h-6"
            />
            <Skeleton
              variant="text"
              width="w-32"
              height="h-4"
            />
          </div>

          {/* Bio/description */}
          {showBio && (
            <div className={cn(
              'space-y-2 mb-6',
              !isHorizontal && 'max-w-md'
            )}>
              <Skeleton variant="text" width="w-full" height="h-3" />
              <Skeleton variant="text" width="w-full" height="h-3" />
              <Skeleton variant="text" width="w-3/4" height="h-3" />
            </div>
          )}

          {/* Detail rows (like education, experience, location, etc.) */}
          {detailRows > 0 && (
            <div className={cn(
              'space-y-3',
              !isHorizontal && 'w-full max-w-sm'
            )}>
              {Array.from({ length: detailRows }).map((_, index) => (
                <div
                  key={index}
                  className={cn(
                    'flex items-center gap-3',
                    !isHorizontal && 'justify-center'
                  )}
                >
                  {/* Icon placeholder */}
                  <Skeleton
                    variant="rect"
                    width="w-5"
                    height="h-5"
                    className="rounded flex-shrink-0"
                  />
                  {/* Label */}
                  <Skeleton
                    variant="text"
                    width="w-20"
                    height="h-3"
                    className="flex-shrink-0"
                  />
                  {/* Value */}
                  <Skeleton
                    variant="text"
                    width="w-32"
                    height="h-3"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Action buttons */}
          {showActions && (
            <div className={cn(
              'flex gap-3 mt-6',
              !isHorizontal && 'justify-center'
            )}>
              <Skeleton
                variant="rect"
                width="w-28"
                height="h-10"
                className="rounded-md"
              />
              <Skeleton
                variant="rect"
                width="w-28"
                height="h-10"
                className="rounded-md"
              />
            </div>
          )}
        </div>
      </div>

      <span className="sr-only">Loading profile...</span>
    </div>
  );
}
