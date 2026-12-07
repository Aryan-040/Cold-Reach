"use client";

/**
 * useOutreach Hook
 *
 * Custom hooks for fetching and managing outreach history with React Query.
 *
 * Requirements Reference:
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 * - 5.1: THE system SHALL display an outreach dashboard showing totals and activity
 * - 5.2: WHEN viewing the outreach list, THE system SHALL show each entry with founder name, company, etc.
 * - 5.3: THE system SHALL allow sorting outreach entries
 * - 5.4: THE system SHALL allow filtering outreach entries by status and date range
 * - 5.5: WHEN the user clicks on an outreach entry, THE system SHALL display full email content
 *
 * Features:
 * - Fetches outreach list with filtering and pagination
 * - Fetches outreach details
 * - Fetches dashboard statistics
 * - Mutations for status updates
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  UseInfiniteQueryResult,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys, OutreachFilters } from "@/lib/query-client";

/**
 * Outreach status enum matching Prisma schema
 */
export type OutreachStatus =
  | "DRAFT"
  | "SENT"
  | "REPLIED"
  | "MEETING_SCHEDULED"
  | "NOT_INTERESTED";

/**
 * Outreach entry in list view
 */
export interface OutreachSummary {
  id: string;
  subject: string;
  status: OutreachStatus;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
  founder: {
    id: string;
    name: string;
    email: string | null;
    startup: {
      id: string;
      name: string;
    };
  };
}

/**
 * Full outreach detail including email body
 */
export interface OutreachDetail extends OutreachSummary {
  body: string;
  founder: {
    id: string;
    name: string;
    email: string | null;
    linkedinUrl: string | null;
    role: string;
    startup: {
      id: string;
      name: string;
      industry: string;
      stage: string;
      location: string;
      website: string | null;
    };
  };
}

/**
 * Dashboard statistics
 */
export interface OutreachStats {
  total: number;
  sent: number;
  drafts: number;
  replied: number;
  meetingScheduled: number;
  notInterested: number;
  foundersContacted: number;
  recentActivity: Array<{
    id: string;
    action: string;
    founderName: string;
    companyName: string;
    timestamp: string;
  }>;
}

/**
 * Paginated outreach list response
 */
export interface OutreachListResponse {
  outreach: OutreachSummary[];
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
 * Fetches paginated outreach history with filters
 */
async function fetchOutreachList(
  filters: OutreachFilters = {}
): Promise<OutreachListResponse> {
  const params = {
    page: filters.page || 1,
    limit: filters.limit || DEFAULT_PAGE_LIMIT,
    status: filters.status,
    startDate: filters.startDate,
    endDate: filters.endDate,
    sortBy: filters.sortBy || "createdAt",
    sortOrder: filters.sortOrder || "desc",
  };

  return api.get<OutreachListResponse>("/outreach", params);
}

/**
 * Fetches a single outreach entry with full details
 */
async function fetchOutreachDetail(id: string): Promise<OutreachDetail> {
  return api.get<OutreachDetail>(`/outreach/${id}`);
}

/**
 * Fetches outreach dashboard statistics
 */
async function fetchOutreachStats(): Promise<OutreachStats> {
  return api.get<OutreachStats>("/outreach/stats");
}

/**
 * Updates the status of an outreach entry
 */
async function updateOutreachStatus(
  id: string,
  status: OutreachStatus
): Promise<OutreachDetail> {
  return api.patch<OutreachDetail>(`/outreach/${id}/status`, { status });
}

/**
 * Fetches outreach drafts
 */
async function fetchOutreachDrafts(): Promise<OutreachSummary[]> {
  const response = await api.get<OutreachListResponse>("/outreach", {
    status: "DRAFT",
    limit: 100, // Get all drafts
  });
  return response.outreach;
}

/**
 * useOutreach Hook
 *
 * Fetches paginated outreach history with optional filters and sorting.
 *
 * @param filters - Optional filter and sort parameters
 * @returns Query result with outreach data, loading, and error states
 *
 * @example
 * ```tsx
 * function OutreachList() {
 *   const [filters, setFilters] = useState<OutreachFilters>({
 *     status: 'SENT',
 *     sortBy: 'sentAt',
 *     sortOrder: 'desc',
 *   });
 *
 *   const { data, isLoading, error } = useOutreach(filters);
 *
 *   if (isLoading) return <OutreachListSkeleton />;
 *   if (error) return <ErrorDisplay error={error} />;
 *
 *   return (
 *     <OutreachTable
 *       outreach={data?.outreach ?? []}
 *       pagination={data?.pagination}
 *       onPageChange={(page) => setFilters(prev => ({ ...prev, page }))}
 *     />
 *   );
 * }
 * ```
 */
export function useOutreach(filters?: OutreachFilters) {
  return useQuery({
    queryKey: queryKeys.outreach.list(filters),
    queryFn: () => fetchOutreachList(filters),
    placeholderData: (previousData) => previousData,
  });
}

/**
 * useOutreachInfinite Hook
 *
 * Fetches outreach history with infinite scroll support.
 *
 * @param filters - Optional filter parameters (page handled internally)
 * @returns Infinite query result with methods for loading more
 */
export function useOutreachInfinite(
  filters?: Omit<OutreachFilters, "page">
): UseInfiniteQueryResult<
  { pages: OutreachListResponse[]; pageParams: number[] },
  Error
> {
  return useInfiniteQuery({
    queryKey: [...queryKeys.outreach.list(filters), "infinite"] as const,
    queryFn: ({ pageParam }) =>
      fetchOutreachList({ ...filters, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
    getPreviousPageParam: (firstPage) =>
      firstPage.pagination.page > 1 ? firstPage.pagination.page - 1 : undefined,
  });
}

/**
 * useOutreachDetail Hook
 *
 * Fetches detailed information about a single outreach entry.
 *
 * @param id - Outreach ID to fetch
 * @param options - Optional configuration
 * @returns Query result with outreach details
 *
 * @example
 * ```tsx
 * function OutreachDetailView({ outreachId }: { outreachId: string }) {
 *   const { data: outreach, isLoading } = useOutreachDetail(outreachId);
 *
 *   if (isLoading) return <OutreachDetailSkeleton />;
 *   if (!outreach) return <NotFound />;
 *
 *   return (
 *     <div>
 *       <h2>{outreach.subject}</h2>
 *       <p>To: {outreach.founder.name} at {outreach.founder.startup.name}</p>
 *       <div>{outreach.body}</div>
 *       <StatusBadge status={outreach.status} />
 *     </div>
 *   );
 * }
 * ```
 */
export function useOutreachDetail(
  id: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.outreach.detail(id),
    queryFn: () => fetchOutreachDetail(id),
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

/**
 * useOutreachStats Hook
 *
 * Fetches dashboard statistics for outreach activity.
 *
 * @returns Query result with stats data
 *
 * @example
 * ```tsx
 * function Dashboard() {
 *   const { data: stats, isLoading } = useOutreachStats();
 *
 *   if (isLoading) return <DashboardSkeleton />;
 *
 *   return (
 *     <div className="grid grid-cols-4 gap-4">
 *       <StatCard title="Total Sent" value={stats?.sent} />
 *       <StatCard title="Drafts" value={stats?.drafts} />
 *       <StatCard title="Replied" value={stats?.replied} />
 *       <StatCard title="Founders Contacted" value={stats?.foundersContacted} />
 *     </div>
 *   );
 * }
 * ```
 */
export function useOutreachStats() {
  return useQuery({
    queryKey: queryKeys.outreach.stats(),
    queryFn: fetchOutreachStats,
  });
}

/**
 * useOutreachDrafts Hook
 *
 * Fetches all outreach drafts for the current user.
 *
 * @returns Query result with drafts list
 */
export function useOutreachDrafts() {
  return useQuery({
    queryKey: queryKeys.outreach.drafts(),
    queryFn: fetchOutreachDrafts,
  });
}

/**
 * useUpdateOutreachStatus Hook
 *
 * Mutation hook for updating an outreach entry's status.
 *
 * @returns Mutation object with mutate function
 *
 * @example
 * ```tsx
 * function StatusButtons({ outreachId }: { outreachId: string }) {
 *   const { mutate: updateStatus, isPending } = useUpdateOutreachStatus();
 *
 *   const handleStatusChange = (status: OutreachStatus) => {
 *     updateStatus(
 *       { id: outreachId, status },
 *       {
 *         onSuccess: () => toast.success('Status updated!'),
 *         onError: (error) => toast.error(error.message),
 *       }
 *     );
 *   };
 *
 *   return (
 *     <div className="flex gap-2">
 *       <Button onClick={() => handleStatusChange('REPLIED')} disabled={isPending}>
 *         Mark Replied
 *       </Button>
 *       <Button onClick={() => handleStatusChange('MEETING_SCHEDULED')} disabled={isPending}>
 *         Meeting Scheduled
 *       </Button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useUpdateOutreachStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OutreachStatus }) =>
      updateOutreachStatus(id, status),
    onSuccess: (updatedOutreach) => {
      // Update the cached detail data
      queryClient.setQueryData(
        queryKeys.outreach.detail(updatedOutreach.id),
        updatedOutreach
      );

      // Invalidate list queries to reflect the status change
      queryClient.invalidateQueries({ queryKey: queryKeys.outreach.list() });

      // Invalidate stats as counts may have changed
      queryClient.invalidateQueries({ queryKey: queryKeys.outreach.stats() });
    },
  });
}

/**
 * Helper function to get all outreach entries from infinite query pages
 *
 * @param data - Infinite query data object
 * @returns Flattened array of all outreach entries
 */
export function getAllOutreachFromPages(
  data: { pages: OutreachListResponse[] } | undefined
): OutreachSummary[] {
  return data?.pages.flatMap((page) => page.outreach) ?? [];
}

export default useOutreach;
