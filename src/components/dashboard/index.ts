// =============================================================================
// Dashboard Components - Barrel Export
// Components for the outreach dashboard (Requirements 5.1-5.6)
// =============================================================================

// OutreachFilters - Task 77 (Requirement 5.4)
export { OutreachFilters, FilterChips, countActiveOutreachFilters } from './OutreachFilters';
export type { 
  OutreachFiltersProps, 
  OutreachFiltersState, 
  OutreachStatus,
  FilterChipsProps,
} from './OutreachFilters';

// OutreachDetail - Task 78 (Requirement 5.5)
export { OutreachDetail } from './OutreachDetail';
export type { OutreachDetailProps } from './OutreachDetail';

// OutreachList - Task 76 (Requirements 5.2, 5.3)
export { OutreachList } from './OutreachList';
export type {
  OutreachListProps,
  OutreachItem,
  SortColumn,
  SortOrder,
  PaginationConfig,
} from './OutreachList';

// StatsCard - Task 75 (Requirement 5.1)
export { StatsCard, StatsCardSkeleton } from './StatsCard';
export type { StatsCardProps } from './StatsCard';

// ExportButton - Task 79 (Requirement 5.6)
export { ExportButton } from './ExportButton';
export type { ExportButtonProps } from './ExportButton';
