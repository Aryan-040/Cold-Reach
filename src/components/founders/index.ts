/**
 * Founders Components - Barrel Export
 * 
 * Components for displaying and interacting with startup founders.
 * 
 * Requirements Reference:
 * - 2.2: Display founders ranked by match score
 * - 2.4: Display detailed founder profile view
 * - 2.5: Filter founders by industry, stage, location, min score
 * - 2.6: Search founders by name or company name
 * - 8.4: Loading states and skeleton screens
 */

// FounderCard component
export { FounderCard } from './FounderCard';
export type { FounderCardProps } from './FounderCard';

// FounderCardSkeleton component
export { FounderCardSkeleton } from './FounderCardSkeleton';
export type { FounderCardSkeletonProps } from './FounderCardSkeleton';

// FounderDetailModal component (Requirement 2.4)
export { FounderDetailModal } from './FounderDetailModal';
export type { FounderDetailModalProps } from './FounderDetailModal';

// FilterSidebar component
export { FilterSidebar, countActiveFilters } from './FilterSidebar';
export type { FilterSidebarProps } from './FilterSidebar';

// SearchInput component
export { SearchInput } from './SearchInput';
export type { SearchInputProps } from './SearchInput';
