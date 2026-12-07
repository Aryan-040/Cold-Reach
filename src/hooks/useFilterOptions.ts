"use client";

/**
 * useFilterOptions Hook
 *
 * Custom hook for fetching available filter options for founder search.
 *
 * Requirements Reference:
 * - 2.5: THE system SHALL allow filtering founders by: industry, company stage, location, and minimum match score
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 *
 * Features:
 * - Fetches unique industry, stage, and location values from the API
 * - Caches data for efficient re-renders
 * - Provides loading and error states
 */

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

/**
 * Filter options response from the API
 */
export interface FilterOptionsResponse {
  industries: string[];
  stages: string[];
  locations: string[];
}

/**
 * Query key for filter options
 */
const FILTER_OPTIONS_KEY = ["founders", "filterOptions"] as const;

/**
 * Fetches available filter options from the API
 */
async function fetchFilterOptions(): Promise<FilterOptionsResponse> {
  return api.get<FilterOptionsResponse>("/founders/filters");
}

/**
 * useFilterOptions Hook
 *
 * Fetches the available filter options for founder search.
 * Returns unique values for industries, stages, and locations
 * that can be used to populate filter dropdowns.
 *
 * @returns Query result with filter options, loading, and error states
 *
 * @example
 * ```tsx
 * function FilterSidebar() {
 *   const { data: options, isLoading, error } = useFilterOptions();
 *
 *   if (isLoading) return <FilterSkeleton />;
 *   if (error) return <ErrorDisplay error={error} />;
 *
 *   return (
 *     <div>
 *       <Select options={options?.industries} placeholder="Industry" />
 *       <Select options={options?.stages} placeholder="Stage" />
 *       <Select options={options?.locations} placeholder="Location" />
 *     </div>
 *   );
 * }
 * ```
 */
export function useFilterOptions() {
  return useQuery({
    queryKey: FILTER_OPTIONS_KEY,
    queryFn: fetchFilterOptions,
    // Filter options change rarely, so we can cache them longer
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

export default useFilterOptions;
