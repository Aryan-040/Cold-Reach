'use client';

import React from 'react';

// =============================================================================
// Pagination Component
// Provides page navigation for large datasets
// Requirements Reference: 8.3 - THE system SHALL use pagination (20 items per page)
// =============================================================================

export interface PaginationProps {
  /** Current page number (1-indexed) */
  currentPage: number;
  /** Total number of pages */
  totalPages: number;
  /** Total number of items */
  totalItems: number;
  /** Items per page (for display purposes) */
  itemsPerPage: number;
  /** Callback when page changes */
  onPageChange: (page: number) => void;
  /** Whether the pagination is in a loading state */
  isLoading?: boolean;
  /** Additional CSS classes */
  className?: string;
}

// Icon components
const ChevronLeftIcon = () => (
  <svg
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 19l-7-7 7-7"
    />
  </svg>
);

const ChevronRightIcon = () => (
  <svg
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 5l7 7-7 7"
    />
  </svg>
);

const ChevronDoubleLeftIcon = () => (
  <svg
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
    />
  </svg>
);

const ChevronDoubleRightIcon = () => (
  <svg
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M13 5l7 7-7 7M5 5l7 7-7 7"
    />
  </svg>
);

/**
 * Generates an array of page numbers to display
 * Shows first, last, current page and neighbors with ellipsis for gaps
 */
function getPageNumbers(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  const pages: (number | 'ellipsis')[] = [];
  
  if (totalPages <= 7) {
    // Show all pages if total is small
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
  } else {
    // Always show first page
    pages.push(1);
    
    if (currentPage > 3) {
      pages.push('ellipsis');
    }
    
    // Calculate the range around current page
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    if (currentPage < totalPages - 2) {
      pages.push('ellipsis');
    }
    
    // Always show last page
    if (totalPages > 1) {
      pages.push(totalPages);
    }
  }
  
  return pages;
}

/**
 * Pagination Component
 * 
 * A responsive pagination component with page numbers, previous/next buttons,
 * and jump to first/last functionality. Displays item count information.
 * 
 * Requirements Reference:
 * - 8.3: THE system SHALL use pagination (20 items per page) to handle large datasets
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 * 
 * @example
 * ```tsx
 * <Pagination
 *   currentPage={1}
 *   totalPages={10}
 *   totalItems={195}
 *   itemsPerPage={20}
 *   onPageChange={(page) => setPage(page)}
 * />
 * ```
 */
export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  isLoading = false,
  className = '',
}: PaginationProps) {
  // Calculate display range
  const startItem = Math.min((currentPage - 1) * itemsPerPage + 1, totalItems);
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);
  
  const pageNumbers = getPageNumbers(currentPage, totalPages);
  
  // Navigation handlers
  const goToFirstPage = () => {
    if (currentPage > 1 && !isLoading) {
      onPageChange(1);
    }
  };
  
  const goToPreviousPage = () => {
    if (currentPage > 1 && !isLoading) {
      onPageChange(currentPage - 1);
    }
  };
  
  const goToNextPage = () => {
    if (currentPage < totalPages && !isLoading) {
      onPageChange(currentPage + 1);
    }
  };
  
  const goToLastPage = () => {
    if (currentPage < totalPages && !isLoading) {
      onPageChange(totalPages);
    }
  };
  
  const goToPage = (page: number) => {
    if (page !== currentPage && !isLoading) {
      onPageChange(page);
    }
  };
  
  // Base button styles
  const buttonBase = `
    inline-flex items-center justify-center
    min-w-[2.25rem] h-9 px-2
    text-sm font-medium rounded-md
    transition-colors duration-150 ease-in-out
    focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
  `;
  
  const navigationButton = `
    ${buttonBase}
    text-slate-600 hover:bg-slate-100 hover:text-slate-900
    disabled:text-slate-300 disabled:cursor-not-allowed disabled:hover:bg-transparent
  `;
  
  const pageButton = `
    ${buttonBase}
    text-slate-600 hover:bg-slate-100 hover:text-slate-900
  `;
  
  const activePageButton = `
    ${buttonBase}
    bg-primary-600 text-white hover:bg-primary-700
  `;
  
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      className={`flex flex-col sm:flex-row items-center justify-between gap-4 ${className}`}
      aria-label="Pagination"
    >
      {/* Item count display */}
      <div className="text-sm text-slate-600 order-2 sm:order-1">
        <span className="font-medium">{startItem}</span>
        {' - '}
        <span className="font-medium">{endItem}</span>
        {' of '}
        <span className="font-medium">{totalItems}</span>
        {' items'}
      </div>
      
      {/* Pagination controls */}
      <div className="flex items-center gap-1 order-1 sm:order-2">
        {/* First page button - hidden on mobile */}
        <button
          onClick={goToFirstPage}
          disabled={currentPage === 1 || isLoading}
          className={`${navigationButton} hidden sm:inline-flex`}
          aria-label="Go to first page"
        >
          <ChevronDoubleLeftIcon />
        </button>
        
        {/* Previous page button */}
        <button
          onClick={goToPreviousPage}
          disabled={currentPage === 1 || isLoading}
          className={navigationButton}
          aria-label="Go to previous page"
        >
          <ChevronLeftIcon />
          <span className="sr-only sm:not-sr-only sm:ml-1">Prev</span>
        </button>
        
        {/* Page numbers - hidden on mobile, show compact version */}
        <div className="hidden sm:flex items-center gap-1">
          {pageNumbers.map((page, index) => {
            if (page === 'ellipsis') {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className="px-2 text-slate-400"
                  aria-hidden="true"
                >
                  …
                </span>
              );
            }
            
            const isActive = page === currentPage;
            
            return (
              <button
                key={page}
                onClick={() => goToPage(page)}
                disabled={isLoading}
                className={isActive ? activePageButton : pageButton}
                aria-label={`Page ${page}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {page}
              </button>
            );
          })}
        </div>
        
        {/* Mobile page indicator */}
        <span className="sm:hidden px-3 text-sm text-slate-600">
          <span className="font-medium">{currentPage}</span>
          {' / '}
          <span>{totalPages}</span>
        </span>
        
        {/* Next page button */}
        <button
          onClick={goToNextPage}
          disabled={currentPage === totalPages || isLoading}
          className={navigationButton}
          aria-label="Go to next page"
        >
          <span className="sr-only sm:not-sr-only sm:mr-1">Next</span>
          <ChevronRightIcon />
        </button>
        
        {/* Last page button - hidden on mobile */}
        <button
          onClick={goToLastPage}
          disabled={currentPage === totalPages || isLoading}
          className={`${navigationButton} hidden sm:inline-flex`}
          aria-label="Go to last page"
        >
          <ChevronDoubleRightIcon />
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
