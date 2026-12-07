'use client';

import React, { useState, useCallback, useMemo, useEffect, useRef, useId } from 'react';
import { Button } from '@/components/ui/Button';

// =============================================================================
// OutreachFilters Component
// A filter dropdown component for outreach list filtering by status and date range
// =============================================================================

/**
 * Outreach status values from the database enum
 */
export type OutreachStatus = 'DRAFT' | 'SENT' | 'REPLIED' | 'MEETING_SCHEDULED' | 'NOT_INTERESTED';

/**
 * Status display configuration
 */
interface StatusConfig {
  value: OutreachStatus;
  label: string;
  color: string;
}

const STATUS_OPTIONS: StatusConfig[] = [
  { value: 'DRAFT', label: 'Draft', color: 'bg-slate-100 text-slate-700' },
  { value: 'SENT', label: 'Sent', color: 'bg-blue-100 text-blue-700' },
  { value: 'REPLIED', label: 'Replied', color: 'bg-green-100 text-green-700' },
  { value: 'MEETING_SCHEDULED', label: 'Meeting', color: 'bg-purple-100 text-purple-700' },
  { value: 'NOT_INTERESTED', label: 'Not Interested', color: 'bg-red-100 text-red-700' },
];

/**
 * Filter state interface
 */
export interface OutreachFiltersState {
  status?: string[];
  startDate?: string;
  endDate?: string;
}

/**
 * Props for the OutreachFilters component
 */
export interface OutreachFiltersProps {
  /** Current filter values */
  filters: OutreachFiltersState;
  /** Callback when filters change */
  onFiltersChange: (filters: OutreachFiltersState) => void;
  /** Optional class name for the container */
  className?: string;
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
 * ChevronDownIcon Component
 */
const ChevronDownIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

/**
 * CheckIcon Component
 */
const CheckIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2.5}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

/**
 * CalendarIcon Component
 */
const CalendarIcon: React.FC<{ className?: string }> = ({ className }) => (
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
      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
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
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

/**
 * Custom Checkbox Component
 */
interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  id: string;
}

const Checkbox: React.FC<CheckboxProps> = ({ checked, onChange, label, id }) => (
  <label
    htmlFor={id}
    className="flex items-center gap-2 cursor-pointer py-1.5 px-2 rounded-md hover:bg-slate-50 transition-colors"
  >
    <div className="relative">
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <div
        className={`
          w-4 h-4 rounded border-2 transition-all duration-150
          flex items-center justify-center
          ${checked 
            ? 'bg-primary-600 border-primary-600' 
            : 'bg-white border-slate-300 peer-hover:border-slate-400'
          }
          peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2
        `.trim().replace(/\s+/g, ' ')}
      >
        {checked && <CheckIcon className="w-3 h-3 text-white" />}
      </div>
    </div>
    <span className="text-sm text-slate-700">{label}</span>
  </label>
);

/**
 * OutreachFilters Component
 * 
 * A dropdown filter component for the outreach list with multi-select status filters
 * and date range selection. Shows a badge when filters are active.
 * 
 * Requirements Reference:
 * - 5.4: THE system SHALL allow filtering outreach entries by: status (all, sent, draft) and date range
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 * 
 * Features:
 * - Multi-select status checkboxes
 * - Date range inputs (from/to)
 * - Active filter count badge
 * - Clear all and apply buttons
 * - Keyboard accessible
 * - Click outside to close
 * 
 * @example
 * ```tsx
 * const [filters, setFilters] = useState<OutreachFiltersState>({});
 * 
 * <OutreachFilters 
 *   filters={filters}
 *   onFiltersChange={setFilters}
 * />
 * ```
 */
export const OutreachFilters: React.FC<OutreachFiltersProps> = ({
  filters,
  onFiltersChange,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  
  // Local state for pending changes (before Apply)
  const [localFilters, setLocalFilters] = useState<OutreachFiltersState>(filters);
  
  // Sync local state when filters prop changes
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  // Count active filters for badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.status && filters.status.length > 0) count += filters.status.length;
    if (filters.startDate) count++;
    if (filters.endDate) count++;
    return count;
  }, [filters]);

  // Handle status checkbox changes
  const handleStatusChange = useCallback((status: OutreachStatus, checked: boolean) => {
    setLocalFilters(prev => {
      const currentStatuses = prev.status || [];
      if (checked) {
        return { ...prev, status: [...currentStatuses, status] };
      } else {
        const newStatuses = currentStatuses.filter(s => s !== status);
        return { ...prev, status: newStatuses.length > 0 ? newStatuses : undefined };
      }
    });
  }, []);

  // Handle "All statuses" toggle
  const handleAllStatusesChange = useCallback((checked: boolean) => {
    if (checked) {
      setLocalFilters(prev => ({ ...prev, status: undefined }));
    }
  }, []);

  // Handle date changes
  const handleStartDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalFilters(prev => ({ ...prev, startDate: value || undefined }));
  }, []);

  const handleEndDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalFilters(prev => ({ ...prev, endDate: value || undefined }));
  }, []);

  // Clear all filters
  const handleClear = useCallback(() => {
    setLocalFilters({});
  }, []);

  // Apply filters
  const handleApply = useCallback(() => {
    onFiltersChange(localFilters);
    setIsOpen(false);
  }, [localFilters, onFiltersChange]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Handle click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Check if any status is selected (for "All" checkbox state)
  const isAllStatusesSelected = !localFilters.status || localFilters.status.length === 0;
  const isStatusSelected = (status: OutreachStatus) => 
    localFilters.status?.includes(status) || false;

  // Local filter count for the Clear button
  const localFilterCount = useMemo(() => {
    let count = 0;
    if (localFilters.status && localFilters.status.length > 0) count += localFilters.status.length;
    if (localFilters.startDate) count++;
    if (localFilters.endDate) count++;
    return count;
  }, [localFilters]);

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      {/* Filter button */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-haspopup="true"
        className={`
          inline-flex items-center gap-2 px-4 py-2
          text-sm font-medium rounded-md border
          transition-colors duration-150
          focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
          ${activeFilterCount > 0 
            ? 'bg-primary-50 text-primary-700 border-primary-200 hover:bg-primary-100' 
            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400'
          }
        `.trim().replace(/\s+/g, ' ')}
      >
        <FilterIcon className="h-4 w-4" />
        <span>Filter</span>
        {activeFilterCount > 0 && (
          <span className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-xs font-semibold text-white bg-primary-500 rounded-full">
            {activeFilterCount}
          </span>
        )}
        <ChevronDownIcon 
          className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>

      {/* Dropdown panel */}
      {isOpen && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Filter options"
          className={`
            absolute right-0 mt-2 w-80 z-dropdown
            bg-white rounded-lg border border-slate-200 shadow-lg
            origin-top-right animate-in fade-in-0 zoom-in-95 duration-200
          `.trim().replace(/\s+/g, ' ')}
        >
          {/* Status section */}
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Status</h3>
            
            {/* All statuses checkbox */}
            <Checkbox
              id={`${panelId}-all-statuses`}
              checked={isAllStatusesSelected}
              onChange={handleAllStatusesChange}
              label="All statuses"
            />
            
            {/* Status checkboxes */}
            <div className="mt-2 space-y-0.5">
              {STATUS_OPTIONS.map((status) => (
                <div key={status.value} className="flex items-center gap-2">
                  <Checkbox
                    id={`${panelId}-status-${status.value}`}
                    checked={isStatusSelected(status.value)}
                    onChange={(checked) => handleStatusChange(status.value, checked)}
                    label={status.label}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Date range section */}
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-slate-500" />
              Date Range
            </h3>
            
            <div className="space-y-3">
              {/* From date */}
              <div>
                <label 
                  htmlFor={`${panelId}-start-date`}
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  From
                </label>
                <input
                  type="date"
                  id={`${panelId}-start-date`}
                  value={localFilters.startDate || ''}
                  onChange={handleStartDateChange}
                  max={localFilters.endDate || undefined}
                  className={`
                    w-full px-3 py-2 text-sm
                    border border-slate-300 rounded-md
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:border-primary-500
                    text-slate-900 placeholder:text-slate-400
                  `.trim().replace(/\s+/g, ' ')}
                />
              </div>
              
              {/* To date */}
              <div>
                <label 
                  htmlFor={`${panelId}-end-date`}
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  To
                </label>
                <input
                  type="date"
                  id={`${panelId}-end-date`}
                  value={localFilters.endDate || ''}
                  onChange={handleEndDateChange}
                  min={localFilters.startDate || undefined}
                  className={`
                    w-full px-3 py-2 text-sm
                    border border-slate-300 rounded-md
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:border-primary-500
                    text-slate-900 placeholder:text-slate-400
                  `.trim().replace(/\s+/g, ' ')}
                />
              </div>
            </div>
          </div>

          {/* Footer actions */}
          <div className="p-3 flex items-center justify-between gap-3 bg-slate-50 rounded-b-lg">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={localFilterCount === 0}
              className="text-slate-600"
            >
              Clear{localFilterCount > 0 ? ` (${localFilterCount})` : ''}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleApply}
            >
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Helper function to count active outreach filters
 */
export function countActiveOutreachFilters(filters: OutreachFiltersState): number {
  let count = 0;
  if (filters.status && filters.status.length > 0) count += filters.status.length;
  if (filters.startDate) count++;
  if (filters.endDate) count++;
  return count;
}

/**
 * Active filter chips component for displaying current filters inline
 */
export interface FilterChipsProps {
  filters: OutreachFiltersState;
  onRemoveFilter: (key: 'status' | 'startDate' | 'endDate', value?: string) => void;
  className?: string;
}

export const FilterChips: React.FC<FilterChipsProps> = ({
  filters,
  onRemoveFilter,
  className = '',
}) => {
  const hasFilters = (filters.status && filters.status.length > 0) || 
                     filters.startDate || 
                     filters.endDate;

  if (!hasFilters) return null;

  const getStatusLabel = (status: string) => {
    const config = STATUS_OPTIONS.find(s => s.value === status);
    return config?.label || status;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {/* Status chips */}
      {filters.status?.map((status) => (
        <span
          key={status}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-primary-50 text-primary-700 rounded-full"
        >
          Status: {getStatusLabel(status)}
          <button
            onClick={() => onRemoveFilter('status', status)}
            className="p-0.5 rounded-full hover:bg-primary-100 focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label={`Remove ${getStatusLabel(status)} filter`}
          >
            <CloseIcon className="h-3 w-3" />
          </button>
        </span>
      ))}
      
      {/* Date range chips */}
      {filters.startDate && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded-full">
          From: {formatDate(filters.startDate)}
          <button
            onClick={() => onRemoveFilter('startDate')}
            className="p-0.5 rounded-full hover:bg-slate-200 focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Remove start date filter"
          >
            <CloseIcon className="h-3 w-3" />
          </button>
        </span>
      )}
      
      {filters.endDate && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded-full">
          To: {formatDate(filters.endDate)}
          <button
            onClick={() => onRemoveFilter('endDate')}
            className="p-0.5 rounded-full hover:bg-slate-200 focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Remove end date filter"
          >
            <CloseIcon className="h-3 w-3" />
          </button>
        </span>
      )}
    </div>
  );
};

export default OutreachFilters;
