'use client';

import React, { useMemo, useCallback } from 'react';
import { Skeleton } from '@/components/ui';

// =============================================================================
// OutreachList Component
// A table component for displaying outreach entries with sorting controls
// Requirements Reference:
// - 5.2: Outreach list with founder name, company, subject, date, status
// - 5.3: Sorting by date, founder name, company name, or status
// =============================================================================

/**
 * Outreach status values from the database enum
 */
export type OutreachStatus = 'DRAFT' | 'SENT' | 'REPLIED' | 'MEETING_SCHEDULED' | 'NOT_INTERESTED';

/**
 * Sortable columns for the outreach list
 */
export type SortColumn = 'createdAt' | 'sentAt' | 'status' | 'subject';

/**
 * Sort direction
 */
export type SortOrder = 'asc' | 'desc';

/**
 * Outreach item interface matching the API response structure
 */
export interface OutreachItem {
  id: string;
  subject: string;
  body: string;
  status: OutreachStatus;
  createdAt: string;
  sentAt: string | null;
  founder: {
    id: string;
    name: string;
    email: string | null;
    startup: {
      name: string;
      industry: string;
    };
  };
}

/**
 * Pagination configuration
 */
export interface PaginationConfig {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/**
 * Props for the OutreachList component
 */
export interface OutreachListProps {
  /** Array of outreach items to display */
  outreachItems: OutreachItem[];
  /** Whether the list is currently loading */
  isLoading?: boolean;
  /** Current sort column */
  sortBy: SortColumn;
  /** Current sort direction */
  sortOrder: SortOrder;
  /** Callback when sort changes */
  onSortChange: (sortBy: string, sortOrder: SortOrder) => void;
  /** Callback when an item is clicked */
  onItemClick: (id: string) => void;
  /** Optional pagination configuration */
  pagination?: PaginationConfig;
}

/**
 * Status badge configuration with colors
 */
interface StatusBadgeConfig {
  label: string;
  bgColor: string;
  textColor: string;
}

const STATUS_CONFIG: Record<OutreachStatus, StatusBadgeConfig> = {
  DRAFT: {
    label: 'Draft',
    bgColor: 'bg-slate-100',
    textColor: 'text-slate-700',
  },
  SENT: {
    label: 'Sent',
    bgColor: 'bg-blue-100',
    textColor: 'text-blue-700',
  },
  REPLIED: {
    label: 'Replied',
    bgColor: 'bg-green-100',
    textColor: 'text-green-700',
  },
  MEETING_SCHEDULED: {
    label: 'Meeting',
    bgColor: 'bg-purple-100',
    textColor: 'text-purple-700',
  },
  NOT_INTERESTED: {
    label: 'Not Interested',
    bgColor: 'bg-red-100',
    textColor: 'text-red-700',
  },
};

// =============================================================================
// Icon Components
// =============================================================================

/**
 * Sort ascending icon (arrow up)
 */
const SortAscIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.5}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
  </svg>
);

/**
 * Sort descending icon (arrow down)
 */
const SortDescIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.5}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

/**
 * Chevron left icon for pagination
 */
const ChevronLeftIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

/**
 * Chevron right icon for pagination
 */
const ChevronRightIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
);

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Formats a date string for display
 * Shows "Jan 15" format for dates in the current year,
 * "Jan 15, 2023" for older dates
 */
function formatDate(dateString: string | null): string {
  if (!dateString) return '—';
  
  const date = new Date(dateString);
  const now = new Date();
  const isCurrentYear = date.getFullYear() === now.getFullYear();
  
  const options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    ...(isCurrentYear ? {} : { year: 'numeric' }),
  };
  
  return date.toLocaleDateString('en-US', options);
}

/**
 * Truncates text to a maximum length with ellipsis
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
}

// =============================================================================
// Sub-components
// =============================================================================

/**
 * Status badge component
 */
interface StatusBadgeProps {
  status: OutreachStatus;
}

function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  
  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-0.5
        text-xs font-medium rounded-full
        ${config.bgColor} ${config.textColor}
      `.trim().replace(/\s+/g, ' ')}
    >
      {config.label}
    </span>
  );
}

/**
 * Sortable column header component
 */
interface SortableHeaderProps {
  label: string;
  columnKey: SortColumn;
  currentSortBy: SortColumn;
  currentSortOrder: SortOrder;
  sortable: boolean;
  onSort: (columnKey: SortColumn) => void;
}

function SortableHeader({
  label,
  columnKey,
  currentSortBy,
  currentSortOrder,
  sortable,
  onSort,
}: SortableHeaderProps) {
  const isActive = sortable && currentSortBy === columnKey;
  
  if (!sortable) {
    return (
      <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
        {label}
      </span>
    );
  }
  
  return (
    <button
      type="button"
      onClick={() => onSort(columnKey)}
      className={`
        inline-flex items-center gap-1
        text-xs font-medium uppercase tracking-wider
        transition-colors duration-150
        focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
        rounded-sm
        ${isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'}
      `.trim().replace(/\s+/g, ' ')}
      aria-label={`Sort by ${label}, ${isActive ? (currentSortOrder === 'asc' ? 'ascending' : 'descending') : 'click to sort'}`}
    >
      {label}
      <span className={`w-4 h-4 ${isActive ? 'opacity-100' : 'opacity-0'}`}>
        {isActive && currentSortOrder === 'asc' ? (
          <SortAscIcon className="w-4 h-4" />
        ) : (
          <SortDescIcon className="w-4 h-4" />
        )}
      </span>
    </button>
  );
}

/**
 * Skeleton row for loading state
 */
function SkeletonRow() {
  return (
    <tr className="border-b border-slate-100 last:border-0">
      <td className="py-4 px-4">
        <Skeleton variant="text" width="w-3/4" height="h-5" />
      </td>
      <td className="py-4 px-4">
        <Skeleton variant="rect" width="w-16" height="h-6" className="rounded-full" />
      </td>
      <td className="py-4 px-4">
        <div className="space-y-1">
          <Skeleton variant="text" width="w-24" height="h-4" />
          <Skeleton variant="text" width="w-20" height="h-3" />
        </div>
      </td>
      <td className="py-4 px-4">
        <Skeleton variant="text" width="w-16" height="h-4" />
      </td>
    </tr>
  );
}

/**
 * Empty state component
 */
function EmptyState() {
  return (
    <tr>
      <td colSpan={4} className="py-12 text-center">
        <div className="flex flex-col items-center gap-3">
          <svg
            className="w-12 h-12 text-slate-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
            />
          </svg>
          <p className="text-sm text-slate-500">No outreach emails found</p>
          <p className="text-xs text-slate-400">
            Start reaching out to founders to see your emails here
          </p>
        </div>
      </td>
    </tr>
  );
}

/**
 * Outreach list row component
 */
interface OutreachRowProps {
  item: OutreachItem;
  onClick: (id: string) => void;
}

function OutreachRow({ item, onClick }: OutreachRowProps) {
  const handleClick = useCallback(() => {
    onClick(item.id);
  }, [item.id, onClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick(item.id);
      }
    },
    [item.id, onClick]
  );

  // Determine which date to show (sentAt if sent, createdAt otherwise)
  const displayDate = item.sentAt || item.createdAt;

  return (
    <tr
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      className={`
        border-b border-slate-100 last:border-0
        transition-colors duration-150
        cursor-pointer
        hover:bg-slate-50
        focus:outline-none focus-visible:bg-primary-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500
      `.trim().replace(/\s+/g, ' ')}
      aria-label={`View outreach to ${item.founder.name} at ${item.founder.startup.name}: ${item.subject}`}
    >
      {/* Subject */}
      <td className="py-4 px-4">
        <span className="text-sm font-medium text-slate-900 line-clamp-1">
          {truncateText(item.subject, 40)}
        </span>
      </td>

      {/* Status */}
      <td className="py-4 px-4">
        <StatusBadge status={item.status} />
      </td>

      {/* Founder */}
      <td className="py-4 px-4">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-slate-900 line-clamp-1">
            {item.founder.name}
          </span>
          <span className="text-xs text-slate-500 line-clamp-1">
            @ {item.founder.startup.name}
          </span>
        </div>
      </td>

      {/* Date */}
      <td className="py-4 px-4">
        <span className="text-sm text-slate-500">
          {formatDate(displayDate)}
        </span>
      </td>
    </tr>
  );
}

/**
 * Pagination controls component
 */
interface PaginationControlsProps {
  pagination: PaginationConfig;
  isLoading?: boolean;
}

function PaginationControls({ pagination, isLoading }: PaginationControlsProps) {
  const { page, totalPages, onPageChange } = pagination;

  const goToPreviousPage = useCallback(() => {
    if (page > 1 && !isLoading) {
      onPageChange(page - 1);
    }
  }, [page, isLoading, onPageChange]);

  const goToNextPage = useCallback(() => {
    if (page < totalPages && !isLoading) {
      onPageChange(page + 1);
    }
  }, [page, totalPages, isLoading, onPageChange]);

  if (totalPages <= 1) return null;

  const buttonBase = `
    inline-flex items-center justify-center
    px-3 py-1.5
    text-sm font-medium rounded-md
    transition-colors duration-150
    focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
  `;

  const enabledButton = `
    ${buttonBase}
    text-slate-600 bg-white border border-slate-300
    hover:bg-slate-50 hover:text-slate-900
  `;

  const disabledButton = `
    ${buttonBase}
    text-slate-300 bg-slate-50 border border-slate-200
    cursor-not-allowed
  `;

  return (
    <div className="flex items-center justify-center gap-4 pt-4 border-t border-slate-200">
      {/* Previous button */}
      <button
        type="button"
        onClick={goToPreviousPage}
        disabled={page === 1 || isLoading}
        className={page === 1 || isLoading ? disabledButton : enabledButton}
        aria-label="Go to previous page"
      >
        <ChevronLeftIcon className="w-4 h-4 mr-1" />
        Prev
      </button>

      {/* Page indicator */}
      <span className="text-sm text-slate-600">
        Page <span className="font-medium">{page}</span> of{' '}
        <span className="font-medium">{totalPages}</span>
      </span>

      {/* Next button */}
      <button
        type="button"
        onClick={goToNextPage}
        disabled={page === totalPages || isLoading}
        className={page === totalPages || isLoading ? disabledButton : enabledButton}
        aria-label="Go to next page"
      >
        Next
        <ChevronRightIcon className="w-4 h-4 ml-1" />
      </button>
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

/**
 * OutreachList Component
 *
 * Displays a table of outreach entries with sortable columns, status badges,
 * and pagination. Includes loading skeleton states and empty state handling.
 *
 * Requirements Reference:
 * - 5.2: Outreach list with founder name, company, subject, date, status
 * - 5.3: Sorting by date, founder name, company name, or status
 * - 8.4: Loading states and skeleton screens
 * - 8.7: Visible focus states for keyboard navigation
 *
 * @example
 * ```tsx
 * <OutreachList
 *   outreachItems={items}
 *   isLoading={isLoading}
 *   sortBy="createdAt"
 *   sortOrder="desc"
 *   onSortChange={(sortBy, sortOrder) => setSorting({ sortBy, sortOrder })}
 *   onItemClick={(id) => openDetail(id)}
 *   pagination={{
 *     page: 1,
 *     totalPages: 5,
 *     onPageChange: (page) => setPage(page),
 *   }}
 * />
 * ```
 */
export function OutreachList({
  outreachItems,
  isLoading = false,
  sortBy,
  sortOrder,
  onSortChange,
  onItemClick,
  pagination,
}: OutreachListProps) {
  /**
   * Handle column header click for sorting
   */
  const handleSort = useCallback(
    (columnKey: SortColumn) => {
      if (columnKey === sortBy) {
        // Toggle sort order if same column
        onSortChange(columnKey, sortOrder === 'asc' ? 'desc' : 'asc');
      } else {
        // Default to descending for new column
        onSortChange(columnKey, 'desc');
      }
    },
    [sortBy, sortOrder, onSortChange]
  );

  /**
   * Determine if the table is empty
   */
  const isEmpty = !isLoading && outreachItems.length === 0;

  /**
   * Generate skeleton rows for loading state
   */
  const skeletonRows = useMemo(
    () =>
      Array.from({ length: 5 }).map((_, index) => <SkeletonRow key={`skeleton-${index}`} />),
    []
  );

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          {/* Header */}
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {/* Subject column - sortable */}
              <th className="py-3 px-4 text-left w-[35%]">
                <SortableHeader
                  label="Subject"
                  columnKey="subject"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  sortable={true}
                  onSort={handleSort}
                />
              </th>

              {/* Status column - sortable */}
              <th className="py-3 px-4 text-left w-[15%]">
                <SortableHeader
                  label="Status"
                  columnKey="status"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  sortable={true}
                  onSort={handleSort}
                />
              </th>

              {/* Founder column - not sortable (sorting by founder requires backend changes) */}
              <th className="py-3 px-4 text-left w-[30%]">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Founder
                </span>
              </th>

              {/* Date column - sortable by createdAt */}
              <th className="py-3 px-4 text-left w-[20%]">
                <SortableHeader
                  label="Date"
                  columnKey="createdAt"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  sortable={true}
                  onSort={handleSort}
                />
              </th>
            </tr>
          </thead>

          {/* Body */}
          <tbody>
            {isLoading ? (
              skeletonRows
            ) : isEmpty ? (
              <EmptyState />
            ) : (
              outreachItems.map((item) => (
                <OutreachRow key={item.id} item={item} onClick={onItemClick} />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && !isEmpty && (
        <div className="px-4 pb-4">
          <PaginationControls pagination={pagination} isLoading={isLoading} />
        </div>
      )}
    </div>
  );
}

export default OutreachList;
