/**
 * React Query Client Configuration
 *
 * Configures QueryClient with sensible defaults for the Cold Email Tool.
 *
 * Requirements Reference:
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 *
 * Configuration:
 * - staleTime: 5 minutes - data considered fresh for this duration
 * - retry: 1 - single retry for failed requests
 * - refetchOnWindowFocus: false - prevent unnecessary refetches
 * - error handling: global error handler for consistent error management
 */

import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";

/**
 * API Error class for structured error handling
 */
export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode?: number,
    public details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Default stale time for queries (5 minutes)
 * Data fetched will be considered fresh for this duration
 */
export const DEFAULT_STALE_TIME = 5 * 60 * 1000; // 5 minutes in milliseconds

/**
 * Default cache time for queries (10 minutes)
 * Unused data will be garbage collected after this duration
 */
export const DEFAULT_GC_TIME = 10 * 60 * 1000; // 10 minutes in milliseconds

/**
 * Global error handler for query errors
 * Logs errors and can be extended for toast notifications
 */
function handleQueryError(error: unknown) {
  if (error instanceof ApiError) {
    console.error(`[Query Error] ${error.code}: ${error.message}`);

    // Handle specific error codes
    if (error.code === "UNAUTHORIZED") {
      // Could trigger redirect to login
      console.warn("User session expired or unauthorized");
    } else if (error.code === "RATE_LIMITED") {
      console.warn("Rate limit exceeded, please slow down requests");
    }
  } else if (error instanceof Error) {
    console.error(`[Query Error] ${error.message}`);
  } else {
    console.error("[Query Error] Unknown error occurred", error);
  }
}

/**
 * Global error handler for mutation errors
 * Similar to query error handler but for mutations (POST, PUT, DELETE)
 */
function handleMutationError(error: unknown) {
  if (error instanceof ApiError) {
    console.error(`[Mutation Error] ${error.code}: ${error.message}`);

    // Handle validation errors
    if (error.code === "VALIDATION_ERROR" && error.details) {
      console.error("Validation errors:", error.details);
    }
  } else if (error instanceof Error) {
    console.error(`[Mutation Error] ${error.message}`);
  } else {
    console.error("[Mutation Error] Unknown error occurred", error);
  }
}

/**
 * Creates a configured QueryClient instance
 *
 * Features:
 * - 5 minute stale time for most queries
 * - Single retry on failure with exponential backoff
 * - Global error handling via QueryCache and MutationCache
 * - Disabled refetch on window focus to prevent unnecessary network requests
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: handleQueryError,
    }),
    mutationCache: new MutationCache({
      onError: handleMutationError,
    }),
    defaultOptions: {
      queries: {
        // Data is considered fresh for 5 minutes
        staleTime: DEFAULT_STALE_TIME,

        // Garbage collect unused data after 10 minutes
        gcTime: DEFAULT_GC_TIME,

        // Retry failed requests once
        retry: 1,

        // Exponential backoff for retries
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

        // Don't refetch on window focus (reduces unnecessary requests)
        refetchOnWindowFocus: false,

        // Don't refetch on reconnect (let user manually refresh if needed)
        refetchOnReconnect: false,

        // Keep previous data while fetching new data
        placeholderData: (previousData: unknown) => previousData,
      },
      mutations: {
        // Retry mutations once on failure
        retry: 1,

        // Exponential backoff for mutation retries
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      },
    },
  });
}

/**
 * Query key factory for consistent cache key management
 *
 * Usage:
 * - queryKeys.user.profile() -> ['user', 'profile']
 * - queryKeys.founders.list(filters) -> ['founders', 'list', filters]
 * - queryKeys.outreach.detail(id) -> ['outreach', 'detail', id]
 */
export const queryKeys = {
  // User-related query keys
  user: {
    all: ["user"] as const,
    profile: () => [...queryKeys.user.all, "profile"] as const,
  },

  // Founders-related query keys
  founders: {
    all: ["founders"] as const,
    list: (filters?: FounderFilters) =>
      filters
        ? ([...queryKeys.founders.all, "list", filters] as const)
        : ([...queryKeys.founders.all, "list"] as const),
    detail: (id: string) => [...queryKeys.founders.all, "detail", id] as const,
  },

  // Outreach-related query keys
  outreach: {
    all: ["outreach"] as const,
    list: (filters?: OutreachFilters) =>
      filters
        ? ([...queryKeys.outreach.all, "list", filters] as const)
        : ([...queryKeys.outreach.all, "list"] as const),
    detail: (id: string) => [...queryKeys.outreach.all, "detail", id] as const,
    stats: () => [...queryKeys.outreach.all, "stats"] as const,
    drafts: () => [...queryKeys.outreach.all, "drafts"] as const,
  },

  // Email-related query keys
  email: {
    all: ["email"] as const,
    draft: (founderId: string) =>
      [...queryKeys.email.all, "draft", founderId] as const,
  },
} as const;

/**
 * Filter types for query keys
 */
export interface FounderFilters {
  industry?: string;
  stage?: string;
  location?: string;
  minScore?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export interface OutreachFilters {
  status?: "DRAFT" | "SENT" | "REPLIED" | "MEETING_SCHEDULED" | "NOT_INTERESTED";
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: "sentAt" | "createdAt" | "founderName" | "companyName";
  sortOrder?: "asc" | "desc";
}
