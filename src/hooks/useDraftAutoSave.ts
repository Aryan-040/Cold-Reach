"use client";

import { useCallback, useState, useEffect, useRef } from "react";
import { useAutoSave, UseAutoSaveOptions, UseAutoSaveResult } from "./useAutoSave";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-client";

/**
 * useDraftAutoSave Hook
 *
 * A specialized wrapper around useAutoSave for email draft management.
 * Handles both creating new drafts and updating existing ones.
 *
 * Requirements Reference:
 * - 3.6: THE system SHALL save drafts automatically every 30 seconds while the user is editing.
 * - 3.4: WHEN displaying the generated email, THE system SHALL show it in an editable text area
 *        where the user can modify any part before sending.
 *
 * Features:
 * - Creates new draft via POST if no outreachId provided
 * - Updates existing draft via PUT if outreachId exists
 * - Tracks the outreach ID after creation
 * - Invalidates relevant query caches on save
 * - 30-second auto-save interval by default
 *
 * @param draft - The draft data to auto-save
 * @param outreachId - Optional existing outreach/draft ID for updates
 * @param options - Additional configuration options
 * @returns Extended auto-save result with current outreach ID
 *
 * @example
 * ```tsx
 * function EmailComposer({ founderId }: { founderId: string }) {
 *   const [draft, setDraft] = useState<DraftData>({
 *     founderId,
 *     subject: '',
 *     body: '',
 *   });
 *
 *   const {
 *     isSaving,
 *     lastSaved,
 *     saveNow,
 *     hasUnsavedChanges,
 *     currentOutreachId,
 *   } = useDraftAutoSave(draft);
 *
 *   return (
 *     <div>
 *       <input
 *         value={draft.subject}
 *         onChange={(e) => setDraft(prev => ({ ...prev, subject: e.target.value }))}
 *       />
 *       <textarea
 *         value={draft.body}
 *         onChange={(e) => setDraft(prev => ({ ...prev, body: e.target.value }))}
 *       />
 *       {isSaving && <span className="text-gray-500">Saving...</span>}
 *       {lastSaved && <span>Last saved: {lastSaved.toLocaleTimeString()}</span>}
 *       {hasUnsavedChanges && <span className="text-yellow-500">Unsaved changes</span>}
 *     </div>
 *   );
 * }
 * ```
 */

/**
 * Draft data structure for email drafts
 * Matches the Outreach model for drafts
 */
export interface DraftData {
  /** The founder being contacted (required for new drafts) */
  founderId: string;
  /** Email subject line */
  subject: string;
  /** Email body content */
  body: string;
}

/**
 * Response from draft save operations
 */
interface DraftSaveResponse {
  id: string;
  userId: string;
  founderId: string;
  subject: string;
  body: string;
  status: "DRAFT";
  createdAt: string;
  updatedAt: string;
}

/**
 * Extended options for draft auto-save
 */
export interface UseDraftAutoSaveOptions extends Omit<UseAutoSaveOptions, "interval"> {
  /** Auto-save interval in milliseconds (default: 30000ms = 30 seconds as per requirement 3.6) */
  interval?: number;
  /** Callback when draft is first created with the new outreach ID */
  onDraftCreated?: (outreachId: string) => void;
}

/**
 * Extended result for draft auto-save
 */
export interface UseDraftAutoSaveResult extends UseAutoSaveResult {
  /** Current outreach/draft ID (may change from undefined to a value when first saved) */
  currentOutreachId: string | undefined;
  /** Whether this is a new draft (not yet persisted) */
  isNewDraft: boolean;
}

/**
 * Default interval for draft auto-save (30 seconds per requirement 3.6)
 */
const DRAFT_AUTO_SAVE_INTERVAL = 30000;

export function useDraftAutoSave(
  draft: DraftData,
  outreachId?: string,
  options?: UseDraftAutoSaveOptions
): UseDraftAutoSaveResult {
  const {
    interval = DRAFT_AUTO_SAVE_INTERVAL,
    onDraftCreated,
    onSuccess,
    onError,
    enabled = true,
    ...restOptions
  } = options ?? {};

  const queryClient = useQueryClient();

  // Track the current outreach ID (may be undefined initially for new drafts)
  const [currentOutreachId, setCurrentOutreachId] = useState<string | undefined>(outreachId);
  const isNewDraft = currentOutreachId === undefined;

  // Ref to track if we've already created a draft (prevent duplicate creates)
  const isCreatingRef = useRef(false);
  const outreachIdRef = useRef(outreachId);

  // Keep the ref in sync with the state
  useEffect(() => {
    outreachIdRef.current = currentOutreachId;
  }, [currentOutreachId]);

  // Update state if outreachId prop changes
  useEffect(() => {
    if (outreachId !== undefined && outreachId !== currentOutreachId) {
      setCurrentOutreachId(outreachId);
    }
  }, [outreachId, currentOutreachId]);

  /**
   * Save function that handles both create and update
   */
  const saveDraft = useCallback(
    async (data: DraftData): Promise<void> => {
      // Validate draft data
      if (!data.founderId) {
        throw new Error("Founder ID is required to save draft");
      }

      // Check if we have an existing outreach ID (use ref for most current value)
      const existingId = outreachIdRef.current;

      if (existingId) {
        // Update existing draft
        await api.put<DraftSaveResponse>(`/outreach/drafts/${existingId}`, {
          subject: data.subject,
          body: data.body,
        });

        // Invalidate the detail cache
        queryClient.invalidateQueries({
          queryKey: queryKeys.outreach.detail(existingId),
        });
      } else {
        // Create new draft - prevent duplicate creates
        if (isCreatingRef.current) {
          return;
        }

        isCreatingRef.current = true;

        try {
          const response = await api.post<DraftSaveResponse>("/outreach/drafts", {
            founderId: data.founderId,
            subject: data.subject,
            body: data.body,
          });

          // Update the current outreach ID
          setCurrentOutreachId(response.id);
          outreachIdRef.current = response.id;

          // Notify about draft creation
          onDraftCreated?.(response.id);
        } finally {
          isCreatingRef.current = false;
        }
      }

      // Invalidate drafts list cache
      queryClient.invalidateQueries({
        queryKey: queryKeys.outreach.drafts(),
      });

      // Invalidate outreach list cache (drafts are part of outreach)
      queryClient.invalidateQueries({
        queryKey: queryKeys.outreach.list(),
      });
    },
    [queryClient, onDraftCreated]
  );

  /**
   * Combined success handler
   */
  const handleSuccess = useCallback(() => {
    onSuccess?.();
  }, [onSuccess]);

  /**
   * Combined error handler
   */
  const handleError = useCallback(
    (error: Error) => {
      console.error("[Draft Auto-Save Error]", error);
      onError?.(error);
    },
    [onError]
  );

  // Use the generic auto-save hook with draft-specific configuration
  const autoSaveResult = useAutoSave(draft, saveDraft, {
    interval,
    enabled: enabled && Boolean(draft.founderId), // Only enable if we have a founder ID
    onSuccess: handleSuccess,
    onError: handleError,
    ...restOptions,
  });

  return {
    ...autoSaveResult,
    currentOutreachId,
    isNewDraft,
  };
}

export default useDraftAutoSave;
