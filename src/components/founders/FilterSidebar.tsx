'use client';

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useFilterOptions } from '@/hooks/useFilterOptions';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { Skeleton } from '@/components/ui/Skeleton';
import type { FounderFilters } from '@/lib/query-client';

// =============================================================================
// FilterSidebar Component
// A filter sidebar for the founders list with industry, stage, location, and score filters
// =============================================================================

/**
 * Props for the FilterSidebar component
 */
export interface FilterSidebarProps {
  /** Current filter values */
  filters: FounderFilters;
  /** Callback when filters change */
  onFiltersChange: (filters: FounderFilters) => void;
  /** Optional class name for the container */
  className?: string;
  /** Whether to use compact mobile mode (bottom sheet behavior) */
  mobileMode?: boolean;
  /** Callback when mobile filter panel should close */
  onMobileClose?: () => void;
}

/**
 * FilterIcon Component
 */
const FilterIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
    />
  </svg>
);

/**
 * CloseIcon Component
 */
const CloseIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6 18L18 6M6 6l12 12"
    />
  </svg>
);

/**
 * ClearIcon Component
 */
const ClearIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
    />
  </svg>
);

/**
 * ChevronIcon Component
 */
const ChevronIcon: React.FC<{ className?: string; direction?: 'up' | 'down' }> = ({ 
  className, 
  direction = 'down' 
}) => (
  <svg
    className={`${className} transition-transform duration-200 ${direction === 'up' ? 'rotate-180' : ''}`}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

/**
 * FilterSkeleton Component
 * Loading skeleton for the filter sidebar
 */
const FilterSkeleton: React.FC = () => (
  <div className="space-y-6">
    {/* Header skeleton */}
    <div className="flex items-center justify-between">
      <Skeleton variant="text" width="w-24" height="h-6" />
      <Skeleton variant="rect" width="w-16" height="h-6" className="rounded-full" />
    </div>
    
    {/* Filter fields skeleton */}
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="space-y-2">
        <Skeleton variant="text" width="w-20" height="h-4" />
        <Skeleton variant="rect" width="w-full" height="h-10" className="rounded-md" />
      </div>
    ))}
    
    {/* Buttons skeleton */}
    <div className="flex gap-2">
      <Skeleton variant="rect" width="w-full" height="h-10" className="rounded-md" />
    </div>
  </div>
);

/**
 * FilterSidebar Component
 * 
 * A responsive sidebar component for filtering founders by industry, stage, location,
 * and minimum match score. Supports both desktop sidebar and mobile bottom sheet modes.
 * 
 * Requirements Reference:
 * - 2.5: THE system SHALL allow filtering founders by: industry, company stage, location, and minimum match score
 * - 8.1: THE system SHALL provide a responsive web interface that works on desktop (1024px+) and tablet (768px+) viewports
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 * 
 * Features:
 * - Fetches filter options from GET /api/founders/filters
 * - Clear all filters button
 * - Active filter count badge
 * - Collapsible on mobile
 * - Responsive design: sidebar on desktop, bottom sheet behavior on mobile
 * 
 * @example
 * // Desktop usage with state management
 * ```tsx
 * function FoundersPage() {
 *   const [filters, setFilters] = useState<FounderFilters>({});
 *   
 *   return (
 *     <div className="flex">
 *       <FilterSidebar 
 *         filters={filters} 
 *         onFiltersChange={setFilters} 
 *       />
 *       <FoundersList filters={filters} />
 *     </div>
 *   );
 * }
 * ```
 * 
 * @example
 * // Mobile usage with modal/sheet
 * ```tsx
 * function FoundersPageMobile() {
 *   const [showFilters, setShowFilters] = useState(false);
 *   const [filters, setFilters] = useState<FounderFilters>({});
 *   
 *   return (
 *     <>
 *       <Button onClick={() => setShowFilters(true)}>
 *         Filters ({activeFilterCount(filters)})
 *       </Button>
 *       {showFilters && (
 *         <FilterSidebar 
 *           filters={filters} 
 *           onFiltersChange={setFilters}
 *           mobileMode
 *           onMobileClose={() => setShowFilters(false)}
 *         />
 *       )}
 *     </>
 *   );
 * }
 * ```
 */
export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filters,
  onFiltersChange,
  className = '',
  mobileMode = false,
  onMobileClose,
}) => {
  // Fetch filter options from API
  const { data: filterOptions, isLoading, error } = useFilterOptions();
  
  // Track if filters section is collapsed (mobile only)
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Count active filters for the badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.industry) count++;
    if (filters.stage) count++;
    if (filters.location) count++;
    if (filters.minScore !== undefined && filters.minScore > 0) count++;
    return count;
  }, [filters]);

  // Handle individual filter changes
  const handleIndustryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onFiltersChange({
      ...filters,
      industry: value || undefined,
      page: 1, // Reset to first page when filter changes
    });
  }, [filters, onFiltersChange]);

  const handleStageChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onFiltersChange({
      ...filters,
      stage: value || undefined,
      page: 1,
    });
  }, [filters, onFiltersChange]);

  const handleLocationChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onFiltersChange({
      ...filters,
      location: value || undefined,
      page: 1,
    });
  }, [filters, onFiltersChange]);

  const handleMinScoreChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    onFiltersChange({
      ...filters,
      minScore: value > 0 ? value : undefined,
      page: 1,
    });
  }, [filters, onFiltersChange]);

  // Clear all filters
  const handleClearFilters = useCallback(() => {
    onFiltersChange({
      page: 1,
      limit: filters.limit,
      search: filters.search, // Preserve search if present
    });
  }, [filters.limit, filters.search, onFiltersChange]);

  // Handle escape key for mobile mode
  useEffect(() => {
    if (!mobileMode) return;
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onMobileClose) {
        onMobileClose();
      }
    };
    
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileMode, onMobileClose]);

  // Format stage labels for better readability
  const formatStageLabel = (stage: string): string => {
    const stageLabels: Record<string, string> = {
      'pre-seed': 'Pre-Seed',
      'seed': 'Seed',
      'series-a': 'Series A',
      'series-b': 'Series B',
      'series-c': 'Series C',
      'series-d': 'Series D',
      'series-e': 'Series E',
      'series-f': 'Series F',
      'profitable': 'Profitable',
      'public': 'Public',
      'acquired': 'Acquired',
    };
    return stageLabels[stage.toLowerCase()] || stage;
  };

  // Render loading state
  if (isLoading) {
    return (
      <aside
        className={`
          bg-white rounded-lg border border-slate-200 p-4
          ${mobileMode ? 'w-full' : 'w-72'}
          ${className}
        `.trim().replace(/\s+/g, ' ')}
        aria-label="Loading filters"
      >
        <FilterSkeleton />
      </aside>
    );
  }

  // Render error state
  if (error) {
    return (
      <aside
        className={`
          bg-white rounded-lg border border-slate-200 p-4
          ${mobileMode ? 'w-full' : 'w-72'}
          ${className}
        `.trim().replace(/\s+/g, ' ')}
        aria-label="Filter error"
      >
        <div className="text-center py-4">
          <p className="text-sm text-error-500">Failed to load filter options</p>
          <p className="text-xs text-slate-500 mt-1">Please try refreshing the page</p>
        </div>
      </aside>
    );
  }

  const filterContent = (
    <>
      {/* Industry Filter */}
      <div>
        <Select
          label="Industry"
          options={filterOptions?.industries.map(industry => ({
            value: industry,
            label: industry,
          })) || []}
          value={filters.industry || ''}
          onChange={handleIndustryChange}
          placeholder="All industries"
          fullWidth
        />
      </div>

      {/* Stage Filter */}
      <div>
        <Select
          label="Company Stage"
          options={filterOptions?.stages.map(stage => ({
            value: stage,
            label: formatStageLabel(stage),
          })) || []}
          value={filters.stage || ''}
          onChange={handleStageChange}
          placeholder="All stages"
          fullWidth
        />
      </div>

      {/* Location Filter */}
      <div>
        <Select
          label="Location"
          options={filterOptions?.locations.map(location => ({
            value: location,
            label: location,
          })) || []}
          value={filters.location || ''}
          onChange={handleLocationChange}
          placeholder="All locations"
          fullWidth
        />
      </div>

      {/* Minimum Score Slider */}
      <div>
        <Slider
          label="Minimum Match Score"
          min={0}
          max={100}
          step={5}
          value={filters.minScore || 0}
          onChange={handleMinScoreChange}
          showValue
          formatValue={(v) => `${v}%`}
          fullWidth
          helperText="Filter founders with at least this score"
        />
      </div>
    </>
  );

  // Mobile mode - full width with close button
  if (mobileMode) {
    return (
      <aside
        className={`
          fixed inset-x-0 bottom-0 z-modal bg-white rounded-t-2xl shadow-2xl
          transform transition-transform duration-300 ease-out
          max-h-[85vh] overflow-y-auto
          ${className}
        `.trim().replace(/\s+/g, ' ')}
        role="dialog"
        aria-modal="true"
        aria-label="Filter founders"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-100 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FilterIcon className="h-5 w-5 text-slate-600" />
            <h2 className="text-lg font-semibold text-slate-900">Filters</h2>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-xs font-medium text-white bg-primary-500 rounded-full">
                {activeFilterCount}
              </span>
            )}
          </div>
          <button
            onClick={onMobileClose}
            className="p-2 -mr-2 text-slate-400 hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-primary-500 rounded-md"
            aria-label="Close filters"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Filter content */}
        <div className="p-4 space-y-5">
          {filterContent}
        </div>

        {/* Footer actions */}
        <div className="sticky bottom-0 bg-white border-t border-slate-100 px-4 py-3 flex gap-3">
          {activeFilterCount > 0 && (
            <Button
              variant="outline"
              onClick={handleClearFilters}
              icon={<ClearIcon className="h-4 w-4" />}
              className="flex-1"
            >
              Clear All
            </Button>
          )}
          <Button
            variant="primary"
            onClick={onMobileClose}
            className="flex-1"
          >
            Apply Filters
          </Button>
        </div>
      </aside>
    );
  }

  // Desktop mode - sidebar
  return (
    <aside
      className={`
        bg-white rounded-lg border border-slate-200 overflow-hidden
        w-72 flex-shrink-0
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      aria-label="Filter founders"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-2 text-left flex-1 focus-visible:ring-2 focus-visible:ring-primary-500 rounded-md -ml-1 pl-1"
          aria-expanded={!isCollapsed}
          aria-controls="filter-content"
        >
          <FilterIcon className="h-5 w-5 text-slate-600" />
          <h2 className="text-base font-semibold text-slate-900">Filters</h2>
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-xs font-medium text-white bg-primary-500 rounded-full">
              {activeFilterCount}
            </span>
          )}
          <ChevronIcon 
            className="h-4 w-4 text-slate-400 ml-auto" 
            direction={isCollapsed ? 'down' : 'up'}
          />
        </button>
      </div>

      {/* Collapsible content */}
      <div
        id="filter-content"
        className={`
          transition-all duration-300 ease-in-out overflow-hidden
          ${isCollapsed ? 'max-h-0' : 'max-h-[1000px]'}
        `.trim().replace(/\s+/g, ' ')}
      >
        <div className="p-4 space-y-5">
          {filterContent}
          
          {/* Clear filters button */}
          {activeFilterCount > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <Button
                variant="ghost"
                onClick={handleClearFilters}
                icon={<ClearIcon className="h-4 w-4" />}
                fullWidth
                size="sm"
              >
                Clear All Filters ({activeFilterCount})
              </Button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

/**
 * Helper function to count active filters
 * Useful for showing filter count in mobile trigger buttons
 */
export function countActiveFilters(filters: FounderFilters): number {
  let count = 0;
  if (filters.industry) count++;
  if (filters.stage) count++;
  if (filters.location) count++;
  if (filters.minScore !== undefined && filters.minScore > 0) count++;
  return count;
}

export default FilterSidebar;
