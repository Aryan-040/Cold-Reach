'use client';

import React, { ReactNode } from 'react';
import { Skeleton } from '@/components/ui';

// =============================================================================
// StatsCard Component
// A card component for displaying statistics on the dashboard
// Requirements Reference:
// - 5.1: Dashboard showing total emails sent, emails by status, founders contacted
// - 8.4: Loading states and skeleton screens for async operations
// =============================================================================

export interface StatsCardProps {
  /** Title label for the stat */
  title: string;
  /** The value to display (number or formatted string like "15%") */
  value: number | string;
  /** Optional icon to display */
  icon?: ReactNode;
  /** Optional description text below the value */
  description?: string;
  /** Optional trend indicator */
  trend?: {
    value: number;
    isPositive: boolean;
  };
  /** Whether the card is in loading state */
  isLoading?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Skeleton loading state for StatsCard
 */
export function StatsCardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`
        bg-white rounded-lg border border-slate-200 p-6
        ${className}
      `.trim()}
      role="status"
      aria-label="Loading statistic"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <Skeleton variant="text" width="w-24" height="h-4" className="mb-3" />
          <Skeleton variant="text" width="w-16" height="h-8" className="mb-2" />
          <Skeleton variant="text" width="w-32" height="h-3" />
        </div>
        <Skeleton variant="rect" width="w-10" height="h-10" className="rounded-lg" />
      </div>
    </div>
  );
}

/**
 * StatsCard Component
 *
 * Displays a single statistic with title, value, optional icon, description, and trend.
 * Includes a loading skeleton state for async data fetching.
 *
 * @example
 * // Basic usage
 * <StatsCard title="Total Sent" value={42} />
 *
 * // With icon and description
 * <StatsCard
 *   title="Reply Rate"
 *   value="15%"
 *   icon={<MailIcon />}
 *   description="Based on sent emails"
 * />
 *
 * // With trend indicator
 * <StatsCard
 *   title="Sent This Week"
 *   value={12}
 *   trend={{ value: 20, isPositive: true }}
 * />
 */
export function StatsCard({
  title,
  value,
  icon,
  description,
  trend,
  isLoading = false,
  className = '',
}: StatsCardProps) {
  // Show skeleton when loading
  if (isLoading) {
    return <StatsCardSkeleton className={className} />;
  }

  return (
    <div
      className={`
        bg-white rounded-lg border border-slate-200 p-6
        transition-shadow duration-200
        hover:shadow-md
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          {/* Title */}
          <p className="text-sm font-medium text-slate-500 truncate">
            {title}
          </p>

          {/* Value */}
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>

          {/* Description or Trend */}
          <div className="mt-2 flex items-center gap-2">
            {trend && (
              <span
                className={`
                  inline-flex items-center text-sm font-medium
                  ${trend.isPositive ? 'text-green-600' : 'text-red-600'}
                `}
              >
                {/* Trend arrow */}
                <svg
                  className={`w-4 h-4 mr-0.5 ${!trend.isPositive ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 10l7-7m0 0l7 7m-7-7v18"
                  />
                </svg>
                {trend.value}%
              </span>
            )}
            {description && (
              <span className="text-sm text-slate-500 truncate">
                {description}
              </span>
            )}
          </div>
        </div>

        {/* Icon */}
        {icon && (
          <div className="flex-shrink-0 p-2.5 bg-primary-50 text-primary-600 rounded-lg">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export default StatsCard;
