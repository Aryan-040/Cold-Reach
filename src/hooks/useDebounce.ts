"use client";

import { useState, useEffect } from "react";

/**
 * useDebounce Hook
 *
 * Delays updating a value until after a specified delay has passed since the last change.
 * Useful for search inputs to prevent excessive API calls.
 *
 * Requirements Reference:
 * - 2.6: THE system SHALL allow searching founders by name or company name with real-time results
 *
 * Features:
 * - Generic type support for any value type
 * - Configurable delay (default 300ms)
 * - Automatically cleans up timers on unmount
 *
 * @param value - The value to debounce
 * @param delay - Delay in milliseconds (default: 300ms)
 * @returns The debounced value
 *
 * @example
 * ```tsx
 * function SearchComponent() {
 *   const [searchTerm, setSearchTerm] = useState('');
 *   const debouncedSearchTerm = useDebounce(searchTerm, 300);
 *
 *   // This effect only runs when debouncedSearchTerm changes
 *   useEffect(() => {
 *     if (debouncedSearchTerm) {
 *       fetchSearchResults(debouncedSearchTerm);
 *     }
 *   }, [debouncedSearchTerm]);
 *
 *   return (
 *     <input
 *       value={searchTerm}
 *       onChange={(e) => setSearchTerm(e.target.value)}
 *     />
 *   );
 * }
 * ```
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Set up a timer to update the debounced value after the delay
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Clean up the timer if value changes or component unmounts
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default useDebounce;
