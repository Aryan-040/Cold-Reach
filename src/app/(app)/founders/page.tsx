'use client';

import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback, useMemo, Suspense } from 'react';
import { useFounders } from '@/hooks';
import { FounderCard, FounderCardSkeleton, SearchInput } from '@/components/founders';
import { Pagination } from '@/components/ui';
import type { FounderFilters } from '@/lib/query-client';

// =============================================================================
// Founders Page
// Lists startup founders with pagination, search, and match scores
// Requirements Reference: 
// - 2.2: Display founders ranked by match score
// - 2.6: Search founders by name or company name with real-time results
// - 8.3: Pagination (20 items per page) for large datasets
// - 8.4: Loading states and skeleton screens
// =============================================================================

const DEFAULT_PAGE_SIZE = 20;

/**
 * Loading skeleton grid for founders
 */
function FoundersListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <FounderCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Empty state when no founders match criteria
 */
function EmptyState({ searchTerm }: { searchTerm?: string }) {
  return (
    <div className="text-center py-12">
      <div className="mx-auto w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
        <svg
          className="w-8 h-8 text-slate-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-slate-900 mb-2">
        {searchTerm ? `No results for "${searchTerm}"` : 'No founders found'}
      </h3>
      <p className="text-slate-600 max-w-sm mx-auto">
        {searchTerm 
          ? 'Try a different search term or clear the search to see all founders.'
          : 'Try adjusting your filters or search criteria to find more founders to connect with.'}
      </p>
    </div>
  );
}

/**
 * Error state when data fetch fails
 */
function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="text-center py-12">
      <div className="mx-auto w-16 h-16 rounded-full bg-error-50 flex items-center justify-center mb-4">
        <svg
          className="w-8 h-8 text-error-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-slate-900 mb-2">
        Failed to load founders
      </h3>
      <p className="text-slate-600 max-w-sm mx-auto mb-4">
        {error.message || 'Something went wrong while fetching founders.'}
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center px-4 py-2 rounded-md bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
      >
        Try again
      </button>
    </div>
  );
}

/**
 * FoundersListContent - The main content component
 * Separated to properly handle useSearchParams within Suspense
 */
function FoundersListContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Parse current page from URL (default to 1)
  const currentPage = useMemo(() => {
    const pageParam = searchParams.get('page');
    const parsed = pageParam ? parseInt(pageParam, 10) : 1;
    return isNaN(parsed) || parsed < 1 ? 1 : parsed;
  }, [searchParams]);

  // Get current search term from URL
  const currentSearch = useMemo(() => {
    return searchParams.get('search') || '';
  }, [searchParams]);

  // Build filters from URL params
  const filters: FounderFilters = useMemo(() => ({
    page: currentPage,
    limit: DEFAULT_PAGE_SIZE,
    industry: searchParams.get('industry') || undefined,
    stage: searchParams.get('stage') || undefined,
    location: searchParams.get('location') || undefined,
    minScore: searchParams.get('minScore') ? parseInt(searchParams.get('minScore')!, 10) : undefined,
    search: searchParams.get('search') || undefined,
  }), [currentPage, searchParams]);

  // Fetch founders data
  const { data, isLoading, isFetching, error, refetch } = useFounders(filters);

  // Update URL when page changes
  const handlePageChange = useCallback((page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (page === 1) {
      params.delete('page');
    } else {
      params.set('page', page.toString());
    }
    
    const queryString = params.toString();
    const newUrl = queryString ? `${pathname}?${queryString}` : pathname;
    
    // Use router.push to update URL and trigger navigation
    router.push(newUrl, { scroll: false });
  }, [searchParams, pathname, router]);

  // Handle search input change - Requirement 2.6
  const handleSearch = useCallback((searchTerm: string) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (searchTerm) {
      params.set('search', searchTerm);
    } else {
      params.delete('search');
    }
    
    // Reset to page 1 when search changes
    params.delete('page');
    
    const queryString = params.toString();
    const newUrl = queryString ? `${pathname}?${queryString}` : pathname;
    
    router.push(newUrl, { scroll: false });
  }, [searchParams, pathname, router]);

  // Handle founder card click - view details
  const handleFounderClick = useCallback((founderId: string) => {
    // TODO: Open founder detail modal or navigate to detail page (Task 68)
    router.push(`/founders/${founderId}`);
  }, [router]);

  // Handle generate email click - navigate to compose page (Task 69)
  const handleGenerateEmail = useCallback((founderId: string) => {
    // Navigate to email composer with founder context
    router.push(`/compose/${founderId}`);
  }, [router]);

  const founders = data?.founders ?? [];
  const pagination = data?.pagination;

  // Determine if we're currently searching
  const isSearching = isFetching && Boolean(currentSearch);

  // Show full skeleton on initial load
  if (isLoading && !data) {
    return (
      <div className="space-y-6">
        {/* Search Input - still show during loading */}
        <div className="max-w-md">
          <SearchInput
            onSearch={handleSearch}
            isLoading={false}
            placeholder="Search founders or companies..."
            initialValue={currentSearch}
          />
        </div>
        <FoundersListSkeleton count={6} />
      </div>
    );
  }

  // Show error state
  if (error && !data) {
    return (
      <div className="space-y-6">
        {/* Search Input - still show during error */}
        <div className="max-w-md">
          <SearchInput
            onSearch={handleSearch}
            isLoading={false}
            placeholder="Search founders or companies..."
            initialValue={currentSearch}
          />
        </div>
        <ErrorState error={error} onRetry={() => refetch()} />
      </div>
    );
  }

  // Show empty state
  if (founders.length === 0 && !isLoading) {
    return (
      <div className="space-y-6">
        {/* Search Input - Requirement 2.6 */}
        <div className="max-w-md">
          <SearchInput
            onSearch={handleSearch}
            isLoading={isSearching}
            placeholder="Search founders or companies..."
            initialValue={currentSearch}
          />
        </div>
        <EmptyState searchTerm={currentSearch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Input - Requirement 2.6 */}
      <div className="max-w-md">
        <SearchInput
          onSearch={handleSearch}
          isLoading={isSearching}
          placeholder="Search founders or companies..."
          initialValue={currentSearch}
        />
      </div>

      {/* Search Results Info */}
      {currentSearch && !isLoading && (
        <p className="text-sm text-slate-600">
          Found {pagination?.total ?? founders.length} {(pagination?.total ?? founders.length) === 1 ? 'result' : 'results'} for &quot;{currentSearch}&quot;
        </p>
      )}

      {/* Founders grid */}
      <div className={`
        grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4
        ${isFetching ? 'opacity-60 pointer-events-none' : ''}
        transition-opacity duration-200
      `}>
        {founders.map((founder) => (
          <FounderCard
            key={founder.id}
            founder={founder}
            onViewDetails={handleFounderClick}
            onGenerateEmail={handleGenerateEmail}
          />
        ))}
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          itemsPerPage={pagination.limit}
          onPageChange={handlePageChange}
          isLoading={isFetching}
          className="mt-6 pt-6 border-t border-slate-200"
        />
      )}
    </div>
  );
}

/**
 * FoundersPage Component
 * 
 * Main page for browsing startup founders. Displays a paginated grid of
 * founder cards ranked by match score, with URL-based pagination state
 * and real-time search for bookmarkability.
 * 
 * Requirements Reference:
 * - 2.2: Display founders ranked by match score
 * - 2.6: Search founders by name or company name with real-time results
 * - 8.3: Pagination (20 items per page)
 */
export default function FoundersPage() {
  return (
    <div className="max-w-7xl mx-auto">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          Discover Founders
        </h1>
        <p className="mt-2 text-slate-600">
          Browse Indian startup founders ranked by relevance to your background. 
          Connect with people who share your education, experience, or skills.
        </p>
      </div>

      {/* Founders list with Suspense boundary for useSearchParams */}
      <Suspense fallback={<FoundersListSkeleton count={6} />}>
        <FoundersListContent />
      </Suspense>
    </div>
  );
}
