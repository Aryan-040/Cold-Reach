"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";

/**
 * useAutoSave Hook
 *
 * A generic hook for auto-saving data at specified intervals.
 * Tracks changes using deep comparison and only saves when data has actually changed.
 *
 * Requirements Reference:
 * - 3.6: THE system SHALL save drafts automatically every 30 seconds while the user is editing.
 *
 * Features:
 * - Deep comparison to detect actual changes
 * - Debounced saving to prevent rapid consecutive saves
 * - Configurable interval (default 30 seconds)
 * - Manual save trigger via saveNow
 * - Tracks saving state and last saved timestamp
 * - Proper cleanup on unmount
 *
 * @param data - The data to auto-save
 * @param saveFn - Async function to save the data
 * @param options - Configuration options
 * @returns Object with isSaving, lastSaved, saveNow, and hasUnsavedChanges
 *
 * @example
 * ```tsx
 * function EmailComposer() {
 *   const [draft, setDraft] = useState({ subject: '', body: '' });
 *
 *   const { isSaving, lastSaved, saveNow, hasUnsavedChanges } = useAutoSave(
 *     draft,
 *     async (data) => await api.put('/drafts/123', data),
 *     {
 *       interval: 30000,
 *       onSuccess: () => toast.success('Draft saved'),
 *       onError: (error) => toast.error(error.message),
 *     }
 *   );
 *
 *   return (
 *     <div>
 *       <input value={draft.subject} onChange={(e) => setDraft(prev => ({ ...prev, subject: e.target.value }))} />
 *       {isSaving && <span>Saving...</span>}
 *       {lastSaved && <span>Last saved: {lastSaved.toLocaleTimeString()}</span>}
 *       {hasUnsavedChanges && <span>Unsaved changes</span>}
 *       <button onClick={saveNow}>Save Now</button>
 *     </div>
 *   );
 * }
 * ```
 */

/**
 * Options for the useAutoSave hook
 */
export interface UseAutoSaveOptions {
  /** Auto-save interval in milliseconds (default: 30000ms = 30 seconds) */
  interval?: number;
  /** Whether auto-save is enabled (default: true) */
  enabled?: boolean;
  /** Callback when save fails */
  onError?: (error: Error) => void;
  /** Callback when save succeeds */
  onSuccess?: () => void;
  /** Debounce delay for rapid changes in milliseconds (default: 1000ms) */
  debounceDelay?: number;
}

/**
 * Return type for the useAutoSave hook
 */
export interface UseAutoSaveResult {
  /** Whether a save operation is currently in progress */
  isSaving: boolean;
  /** Timestamp of the last successful save, or null if never saved */
  lastSaved: Date | null;
  /** Manually trigger a save operation */
  saveNow: () => Promise<void>;
  /** Whether there are unsaved changes since the last save */
  hasUnsavedChanges: boolean;
}

/**
 * Default auto-save interval (30 seconds)
 */
const DEFAULT_INTERVAL = 30000;

/**
 * Default debounce delay (1 second)
 */
const DEFAULT_DEBOUNCE_DELAY = 1000;

/**
 * Deep comparison of two values to detect changes
 * Uses JSON serialization for comparison
 */
function deepEqual<T>(a: T, b: T): boolean {
  if (a === b) return true;
  if (a === null || b === null) return a === b;
  if (a === undefined || b === undefined) return a === b;

  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * Generates a hash of the data for change detection
 * Uses JSON serialization as a simple hash function
 */
function hashData<T>(data: T): string {
  try {
    return JSON.stringify(data);
  } catch {
    return "";
  }
}

export function useAutoSave<T>(
  data: T,
  saveFn: (data: T) => Promise<void>,
  options?: UseAutoSaveOptions
): UseAutoSaveResult {
  const {
    interval = DEFAULT_INTERVAL,
    enabled = true,
    onError,
    onSuccess,
    debounceDelay = DEFAULT_DEBOUNCE_DELAY,
  } = options ?? {};

  // State
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Refs for tracking changes and cleanup
  const lastSavedDataRef = useRef<T>(data);
  const pendingDataRef = useRef<T>(data);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  // Compute hash of current data for change detection
  const currentHash = useMemo(() => hashData(data), [data]);
  const lastSavedHash = useRef(currentHash);

  // Determine if there are unsaved changes
  const hasUnsavedChanges = useMemo(() => {
    return !deepEqual(data, lastSavedDataRef.current);
  }, [data]);

  /**
   * Performs the actual save operation
   */
  const performSave = useCallback(
    async (dataToSave: T): Promise<void> => {
      // Skip if already saving or data hasn't changed
      if (isSaving || deepEqual(dataToSave, lastSavedDataRef.current)) {
        return;
      }

      setIsSaving(true);

      try {
        await saveFn(dataToSave);

        // Only update state if component is still mounted
        if (isMountedRef.current) {
          lastSavedDataRef.current = dataToSave;
          lastSavedHash.current = hashData(dataToSave);
          setLastSaved(new Date());
          onSuccess?.();
        }
      } catch (error) {
        if (isMountedRef.current) {
          const errorObj =
            error instanceof Error ? error : new Error("Save failed");
          onError?.(errorObj);
        }
      } finally {
        if (isMountedRef.current) {
          setIsSaving(false);
        }
      }
    },
    [saveFn, onSuccess, onError, isSaving]
  );

  /**
   * Manual save trigger - saves immediately
   */
  const saveNow = useCallback(async (): Promise<void> => {
    // Clear any pending debounced save
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    await performSave(pendingDataRef.current);
  }, [performSave]);

  // Track data changes and debounce rapid updates
  useEffect(() => {
    pendingDataRef.current = data;

    // Clear existing debounce timer
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Set up new debounce timer
    debounceRef.current = setTimeout(() => {
      // Data is now "stable" after debounce delay
      // The interval will pick it up for saving
      debounceRef.current = null;
    }, debounceDelay);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [data, debounceDelay]);

  // Set up auto-save interval
  useEffect(() => {
    if (!enabled) {
      // Clear interval if disabled
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Set up the interval timer
    intervalRef.current = setInterval(() => {
      // Only save if debounce is complete (no rapid changes in progress)
      // and there are actual changes to save
      if (!debounceRef.current && !deepEqual(pendingDataRef.current, lastSavedDataRef.current)) {
        performSave(pendingDataRef.current);
      }
    }, interval);

    // Cleanup on unmount or when dependencies change
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, interval, performSave]);

  // Track mount state for cleanup
  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;

      // Final cleanup of all timers
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return {
    isSaving,
    lastSaved,
    saveNow,
    hasUnsavedChanges,
  };
}

export default useAutoSave;
