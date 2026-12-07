"use client";

/**
 * useFounders Hook
 *
 * Custom hooks for fetching and managing startup founders data with React Query.
 *
 * Requirements Reference:
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 * - 2.2: WHEN the user views the founder list, THE system SHALL display founders ranked by match score
 * - 2.4: WHEN a user clicks on a founder entry, THE system SHALL display a detailed profile view
 * - 2.5: THE system SHALL allow filtering founders by: industry, company stage, location, and minimum match score
 * - 2.6: THE system SHALL allow searching founders by name or company name with real-time results
 * - 8.3: THE system SHALL use infinite scroll or pagination (20 items per page) to handle large datasets
 *
 * Features:
 * - Fetches founders list with filtering and pagination
 * - Fetches individual founder details
 * - Caches data for efficient re-renders
 * - Supports infinite scrolling
 */

import {
  useQuery,
  useInfiniteQuery,
  UseInfiniteQueryResult,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys, FounderFilters } from "@/lib/query-client";

/**
 * Startup information associated with a founder
 */
export interface Startup {
  id: string;
  name: string;
  domain: string | null;
  industry: string;
  stage: string;
  location: string;
  foundedYear: number | null;
  website: string | null;
  description: string | null;
}

/**
 * Commonality between user and founder
 */
export interface Commonality {
  type: "education" | "employer" | "industry" | "skill" | "location";
  description: string;
  points: number;
}

/**
 * Founder in list view (summary)
 */
export interface FounderSummary {
  id: string;
  name: string;
  email: string | null;
  linkedinUrl: string | null;
  role: string;
  bio: string | null;
  startup: {
    id: string;
    name: string;
    industry: string;
    stage: string;
    location: string;
  };
  matchScore: number;
  primaryCommonality: string | null;
}

/**
 * Founder detail view (full profile)
 */
export interface FounderDetail extends FounderSummary {
  education: Array<{
    institution: string;
    degree: string;
    year: number | null;
  }>;
  experience: Array<{
    company: string;
    role: string;
    duration: string | null;
  }>;
  skills: string[];
  startup: Startup;
  commonalities: Commonality[];
}

/**
 * Paginated founders list response
 */
export interface FoundersListResponse {
  founders: FounderSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

/**
 * Default pagination limit
 */
const DEFAULT_PAGE_LIMIT = 20;

/**
 * Fetches paginated list of founders with filters
 */
async function fetchFounders(
  filters: FounderFilters = {}
): Promise<FoundersListResponse> {
  const params = {
    page: filters.page || 1,
    limit: filters.limit || DEFAULT_PAGE_LIMIT,
    industry: filters.industry,
    stage: filters.stage,
    location: filters.location,
    minScore: filters.minScore,
    search: filters.search,
  };

  return api.get<FoundersListResponse>("/founders", params);
}

/**
 * Fetches a single founder's detailed profile
 */
async function fetchFounderDetail(id: string): Promise<FounderDetail> {
  return api.get<FounderDetail>(`/founders/${id}`);
}

/**
 * useFounders Hook
 *
 * Fetches a paginated list of founders with optional filters.
 * Best for simple pagination with page numbers.
 *
 * @param filters - Optional filter parameters
 * @returns Query result with founders data, loading, and error states
 *
 * @example
 * ```tsx
 * function FoundersList() {
 *   const [filters, setFilters] = useState<FounderFilters>({
 *     industry: 'fintech',
 *     minScore: 50,
 *   });
 *
 *   const { data, isLoading, error } = useFounders(filters);
 *
 *   if (isLoading) return <FounderListSkeleton />;
 *   if (error) return <ErrorDisplay error={error} />;
 *
 *   return (
 *     <div>
 *       {data?.founders.map(founder => (
 *         <FounderCard key={founder.id} founder={founder} />
 *       ))}
 *       <Pagination
 *         page={filters.page || 1}
 *         totalPages={data?.pagination.totalPages || 1}
 *         onPageChange={(page) => setFilters(prev => ({ ...prev, page }))}
 *       />
 *     </div>
 *   );
 * }
 * ```
 */
export function useFounders(filters?: FounderFilters) {
  return useQuery({
    queryKey: queryKeys.founders.list(filters),
    queryFn: () => fetchFounders(filters),
    // Keep previous data while fetching new data for smoother UX
    placeholderData: (previousData) => previousData,
  });
}

/**
 * useFoundersInfinite Hook
 *
 * Fetches founders with infinite scroll support.
 * Automatically handles pagination and data merging.
 *
 * @param filters - Optional filter parameters (page is handled internally)
 * @returns Infinite query result with methods for loading more data
 *
 * @example
 * ```tsx
 * function FoundersInfiniteList() {
 *   const {
 *     data,
 *     isLoading,
 *     error,
 *     fetchNextPage,
 *     hasNextPage,
 *     isFetchingNextPage,
 *   } = useFoundersInfinite({ industry: 'fintech' });
 *
 *   // All founders from all loaded pages
 *   const founders = data?.pages.flatMap(page => page.founders) ?? [];
 *
 *   return (
 *     <div>
 *       {founders.map(founder => (
 *         <FounderCard key={founder.id} founder={founder} />
 *       ))}
 *       {hasNextPage && (
 *         <Button
 *           onClick={() => fetchNextPage()}
 *           disabled={isFetchingNextPage}
 *         >
 *           {isFetchingNextPage ? 'Loading...' : 'Load More'}
 *         </Button>
 *       )}
 *     </div>
 *   );
 * }
 * ```
 */
export function useFoundersInfinite(
  filters?: Omit<FounderFilters, "page">
): UseInfiniteQueryResult<
  { pages: FoundersListResponse[]; pageParams: number[] },
  Error
> {
  return useInfiniteQuery({
    queryKey: [...queryKeys.founders.list(filters), "infinite"] as const,
    queryFn: ({ pageParam }) =>
      fetchFounders({ ...filters, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
    getPreviousPageParam: (firstPage) =>
      firstPage.pagination.page > 1 ? firstPage.pagination.page - 1 : undefined,
  });
}

/**
 * useFounderDetail Hook
 *
 * Fetches detailed information about a single founder.
 *
 * @param id - Founder ID to fetch
 * @param options - Optional configuration
 * @returns Query result with founder details, loading, and error states
 *
 * @example
 * ```tsx
 * function FounderDetailPage({ founderId }: { founderId: string }) {
 *   const { data: founder, isLoading, error } = useFounderDetail(founderId);
 *
 *   if (isLoading) return <FounderDetailSkeleton />;
 *   if (error) return <ErrorDisplay error={error} />;
 *   if (!founder) return <NotFound />;
 *
 *   return <FounderProfile founder={founder} />;
 * }
 * ```
 */
export function useFounderDetail(
  id: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.founders.detail(id),
    queryFn: () => fetchFounderDetail(id),
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

/**
 * Helper function to get all founders from infinite query pages
 *
 * @param data - Infinite query data object
 * @returns Flattened array of all founders
 */
export function getAllFoundersFromPages(
  data: { pages: FoundersListResponse[] } | undefined
): FounderSummary[] {
  return data?.pages.flatMap((page) => page.founders) ?? [];
}

export default useFounders;
