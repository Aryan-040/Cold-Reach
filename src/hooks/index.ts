/**
 * Hooks barrel export
 *
 * Exports all custom hooks for clean imports throughout the application.
 *
 * Usage:
 * import { useUser, useFounders, useOutreach, useDebounce, useAutoSave, useDraftAutoSave } from '@/hooks';
 */

// Utility hooks
export { useDebounce } from "./useDebounce";
export { useAutoSave } from "./useAutoSave";
export type { UseAutoSaveOptions, UseAutoSaveResult } from "./useAutoSave";

// Draft auto-save hook
export { useDraftAutoSave } from "./useDraftAutoSave";
export type {
  DraftData,
  UseDraftAutoSaveOptions,
  UseDraftAutoSaveResult,
} from "./useDraftAutoSave";

// User hooks
export { useUser, useUpdateUser } from "./useUser";
export type { UserProfile, Education, WorkExperience, Skill, UpdateUserPayload } from "./useUser";

// Founders hooks
export {
  useFounders,
  useFoundersInfinite,
  useFounderDetail,
  getAllFoundersFromPages,
} from "./useFounders";
export type {
  Startup,
  Commonality,
  FounderSummary,
  FounderDetail,
  FoundersListResponse,
} from "./useFounders";

// Filter options hook
export { useFilterOptions } from "./useFilterOptions";
export type { FilterOptionsResponse } from "./useFilterOptions";

// Outreach hooks
export {
  useOutreach,
  useOutreachInfinite,
  useOutreachDetail,
  useOutreachStats,
  useOutreachDrafts,
  useUpdateOutreachStatus,
  getAllOutreachFromPages,
} from "./useOutreach";
export type {
  OutreachStatus,
  OutreachSummary,
  OutreachDetail,
  OutreachStats,
  OutreachListResponse,
} from "./useOutreach";
