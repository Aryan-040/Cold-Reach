"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { Spinner } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * SearchInput Component Props
 */
export interface SearchInputProps {
  /**
   * Callback function called with the debounced search term
   * Only called when search term has at least 2 characters or is empty
   */
  onSearch: (searchTerm: string) => void;
  /**
   * Whether search is currently loading results
   * @default false
   */
  isLoading?: boolean;
  /**
   * Placeholder text for the input
   * @default "Search founders or companies..."
   */
  placeholder?: string;
  /**
   * Debounce delay in milliseconds
   * @default 300
   */
  debounceDelay?: number;
  /**
   * Minimum characters required to trigger search
   * @default 2
   */
  minCharacters?: number;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Initial value for the search input
   */
  initialValue?: string;
}

/**
 * Search icon component
 */
function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      className={cn("h-5 w-5", className)}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  );
}

/**
 * Clear/X icon component
 */
function ClearIcon({ className }: { className?: string }) {
  return (
    <svg
      className={cn("h-5 w-5", className)}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  );
}

/**
 * SearchInput Component
 *
 * A search input component with debounced input, loading indicator,
 * clear button, and keyboard shortcut support (Cmd/Ctrl + K).
 *
 * Requirements Reference:
 * - 2.6: THE system SHALL allow searching founders by name or company name with real-time results
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 *
 * Features:
 * - Debounced input (300ms default) to prevent excessive API calls
 * - Minimum 2 characters required to trigger search
 * - Search icon indicator
 * - Clear button when input has value
 * - Loading spinner while searching
 * - Keyboard shortcut (Cmd/Ctrl + K) to focus
 * - Accessible with proper ARIA attributes
 *
 * @example
 * ```tsx
 * function FoundersList() {
 *   const [searchTerm, setSearchTerm] = useState('');
 *   const { data, isLoading } = useFounders({ search: searchTerm });
 *
 *   return (
 *     <div>
 *       <SearchInput
 *         onSearch={setSearchTerm}
 *         isLoading={isLoading}
 *         placeholder="Search founders or companies..."
 *       />
 *       <FounderList founders={data?.founders} />
 *     </div>
 *   );
 * }
 * ```
 */
export function SearchInput({
  onSearch,
  isLoading = false,
  placeholder = "Search founders or companies...",
  debounceDelay = 300,
  minCharacters = 2,
  className,
  initialValue = "",
}: SearchInputProps) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounce the input value
  const debouncedValue = useDebounce(value, debounceDelay);

  // Call onSearch when debounced value changes (if meets minimum characters or is cleared)
  useEffect(() => {
    // Only trigger search if:
    // 1. Value is empty (to clear search results)
    // 2. Value has at least minCharacters
    if (debouncedValue === "" || debouncedValue.length >= minCharacters) {
      onSearch(debouncedValue);
    }
  }, [debouncedValue, minCharacters, onSearch]);

  // Handle keyboard shortcut (Cmd/Ctrl + K) to focus search
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Check for Cmd+K (Mac) or Ctrl+K (Windows/Linux)
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Handle input change
  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setValue(event.target.value);
    },
    []
  );

  // Handle clear button click
  const handleClear = useCallback(() => {
    setValue("");
    inputRef.current?.focus();
  }, []);

  // Handle key down for escape to clear
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Escape" && value) {
        event.preventDefault();
        setValue("");
      }
    },
    [value]
  );

  // Determine what to show on the right side
  const showClearButton = value.length > 0 && !isLoading;
  const showLoader = isLoading;
  const showMinCharsHint =
    value.length > 0 && value.length < minCharacters && !isLoading;

  return (
    <div className={cn("relative", className)}>
      {/* Search icon */}
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
        <SearchIcon className="text-slate-400" />
      </div>

      {/* Input field */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label="Search founders"
        aria-describedby={showMinCharsHint ? "search-hint" : undefined}
        className={cn(
          // Base styles
          "block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10",
          // Right padding depends on what's shown on the right
          showClearButton || showLoader ? "pr-10" : "pr-4",
          // Text styles
          "text-sm text-slate-900 placeholder:text-slate-400",
          // Focus styles (Requirement 8.7)
          "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500",
          // Transitions
          "transition-colors duration-150"
        )}
      />

      {/* Right side container for loader, clear button, or keyboard hint */}
      <div className="absolute inset-y-0 right-0 flex items-center pr-3">
        {/* Loading spinner */}
        {showLoader && <Spinner size="sm" label="Searching..." />}

        {/* Clear button */}
        {showClearButton && (
          <button
            type="button"
            onClick={handleClear}
            className={cn(
              "rounded-full p-0.5 text-slate-400 hover:text-slate-600",
              "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1",
              "transition-colors duration-150"
            )}
            aria-label="Clear search"
          >
            <ClearIcon />
          </button>
        )}

        {/* Keyboard shortcut hint (shown when empty and not loading) */}
        {!showLoader && !showClearButton && value.length === 0 && (
          <kbd
            className={cn(
              "hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5",
              "rounded border border-slate-200 bg-slate-50",
              "text-xs text-slate-400 font-mono"
            )}
            title="Press Cmd+K or Ctrl+K to focus search"
          >
            <span className="text-[10px]">⌘</span>K
          </kbd>
        )}
      </div>

      {/* Minimum characters hint */}
      {showMinCharsHint && (
        <p
          id="search-hint"
          className="mt-1 text-xs text-slate-500"
          role="status"
        >
          Type at least {minCharacters} characters to search
        </p>
      )}
    </div>
  );
}

export default SearchInput;
