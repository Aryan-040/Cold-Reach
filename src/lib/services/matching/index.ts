/**
 * Matching Service Entry Point
 * 
 * This module provides the core matching functionality for calculating
 * relevance scores between users and founders based on shared attributes.
 * 
 * Validates: Requirements 2.2, 2.3
 */

// Export types
export {
  type CommonalityType,
  type Commonality,
  type MatchResult,
  type UserProfile,
  type FounderProfile,
  type MatchingWeights,
  MATCHING_WEIGHTS,
} from './types';

// Export individual matchers (Tasks 26-30)
export {
  // String normalization helpers
  normalizeString,
  stringsMatch,
  stringsContainMatch,
  extractKeywords,
  // Individual matching functions
  matchEducation,
  matchEmployer,
  matchIndustry,
  matchSkills,
  matchLocation,
} from './matchers';

// Export calculator functions (Task 31)
export {
  calculateMatchScore,
  calculateMatchScores,
  calculateMatchScoresWithThreshold,
  getTopMatches,
} from './calculator';
