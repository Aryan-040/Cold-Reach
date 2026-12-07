/**
 * Match Score Calculator Service
 * 
 * Combines all matching factors to calculate a total match score
 * between a user and founder(s).
 * 
 * Validates: Requirements 2.2, 2.3
 * - 2.2: Display founders ranked by match score (highest first)
 * - 2.3: Weight commonalities as follows:
 *   - Same educational institution: 25 points
 *   - Same previous employer: 20 points
 *   - Same industry experience: 15 points
 *   - Overlapping skills: 10 points per skill (max 30)
 *   - Same city/region: 10 points
 */

import { UserProfile, FounderProfile, MatchResult, Commonality } from './types';
import {
  matchEducation,
  matchEmployer,
  matchIndustry,
  matchSkills,
  matchLocation,
} from './matchers';

/**
 * Calculates the match score between a user and a single founder.
 * Runs all matchers, collects commonalities, and computes a total score.
 * 
 * @param user - The user's profile
 * @param founder - The founder's profile
 * @returns MatchResult with score (0-100) and all identified commonalities
 * 
 * Scoring:
 * - Same educational institution: 25 points
 * - Same previous employer: 20 points
 * - Same industry experience: 15 points
 * - Overlapping skills: 10 points per skill (max 30 total)
 * - Same city/region: 10 points
 * - Maximum possible: 100 points
 */
export function calculateMatchScore(
  user: UserProfile,
  founder: FounderProfile
): MatchResult {
  const commonalities: Commonality[] = [];

  // Check education matching (25 points)
  const educationMatch = matchEducation(user, founder);
  if (educationMatch) {
    commonalities.push(educationMatch);
  }

  // Check employer matching (20 points)
  const employerMatch = matchEmployer(user, founder);
  if (employerMatch) {
    commonalities.push(employerMatch);
  }

  // Check industry matching (15 points)
  const industryMatch = matchIndustry(user, founder);
  if (industryMatch) {
    commonalities.push(industryMatch);
  }

  // Check skill matching (10 points per skill, max 30)
  // matchSkills already handles the max 30 point cap internally
  const skillMatches = matchSkills(user, founder);
  commonalities.push(...skillMatches);

  // Check location matching (10 points)
  const locationMatch = matchLocation(user, founder);
  if (locationMatch) {
    commonalities.push(locationMatch);
  }

  // Calculate total score (capped at 100)
  const totalScore = Math.min(
    100,
    commonalities.reduce((sum, c) => sum + c.points, 0)
  );

  return {
    founderId: founder.id,
    founderName: founder.name,
    companyName: founder.startupName,
    score: totalScore,
    // Sort commonalities by points descending (highest value first)
    commonalities: commonalities.sort((a, b) => b.points - a.points),
  };
}

/**
 * Batch calculation of match scores for multiple founders.
 * Returns results sorted by score in descending order (highest first).
 * 
 * @param user - The user's profile
 * @param founders - Array of founder profiles to match against
 * @returns Array of MatchResults, sorted by score descending
 * 
 * Validates: Requirement 2.2 - Display founders ranked by match score (highest first)
 */
export function calculateMatchScores(
  user: UserProfile,
  founders: FounderProfile[]
): MatchResult[] {
  return founders
    .map((founder) => calculateMatchScore(user, founder))
    .sort((a, b) => b.score - a.score); // Sorted by score descending
}

/**
 * Filters founders by minimum score threshold.
 * Useful for Requirement 2.5 - filtering by minimum match score.
 * 
 * @param user - The user's profile
 * @param founders - Array of founder profiles to match against
 * @param minScore - Minimum score threshold (0-100)
 * @returns Array of MatchResults with score >= minScore, sorted by score descending
 */
export function calculateMatchScoresWithThreshold(
  user: UserProfile,
  founders: FounderProfile[],
  minScore: number
): MatchResult[] {
  return calculateMatchScores(user, founders).filter(
    (result) => result.score >= minScore
  );
}

/**
 * Gets the top N matching founders for a user.
 * 
 * @param user - The user's profile
 * @param founders - Array of founder profiles to match against
 * @param limit - Maximum number of results to return
 * @returns Array of top N MatchResults, sorted by score descending
 */
export function getTopMatches(
  user: UserProfile,
  founders: FounderProfile[],
  limit: number
): MatchResult[] {
  return calculateMatchScores(user, founders).slice(0, limit);
}
