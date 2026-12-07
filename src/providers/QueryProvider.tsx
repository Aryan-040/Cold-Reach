"use client";

/**
 * QueryProvider Component
 *
 * Wraps the application with React Query's QueryClientProvider for
 * client-side data fetching and caching.
 *
 * Requirements Reference:
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 *
 * Features:
 * - Creates a stable QueryClient instance per client session
 * - Prevents creating new QueryClient on every render
 * - React Query DevTools available in development mode
 */

import React, { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "@/lib/query-client";

interface QueryProviderProps {
  children: React.ReactNode;
}

/**
 * QueryProvider wraps the application with React Query's QueryClientProvider.
 *
 * Uses useState to create a stable QueryClient instance that persists
 * across re-renders. This is the recommended pattern from TanStack Query
 * for Next.js App Router.
 *
 * @example
 * ```tsx
 * // In layout.tsx
 * <QueryProvider>
 *   {children}
 * </QueryProvider>
 * ```
 */
export function QueryProvider({ children }: QueryProviderProps) {
  // Create QueryClient once per client session using useState
  // This prevents creating a new client on every render
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

export default QueryProvider;
