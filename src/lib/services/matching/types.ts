/**
 * Matching Algorithm Type Definitions
 * 
 * Validates: Requirements 2.2, 2.3
 * - 2.2: Display founders ranked by match score
 * - 2.3: Weight commonalities (education 25pts, employer 20pts, industry 15pts, skill 10pts max 30, location 10pts)
 */

/**
 * Types of commonalities that can be identified between a user and founder
 */
export type CommonalityType = 'education' | 'employer' | 'industry' | 'skill' | 'location';

/**
 * Represents a single commonality (shared attribute) between user and founder
 */
export interface Commonality {
  /** The type of commonality */
  type: CommonalityType;
  /** Human-readable description of the commonality */
  description: string;
  /** Points awarded for this commonality */
  points: number;
}

/**
 * Result of matching a user with a founder
 */
export interface MatchResult {
  /** The founder's unique identifier */
  founderId: string;
  /** The founder's name */
  founderName: string;
  /** The name of the founder's company */
  companyName: string;
  /** Match score between 0-100 */
  score: number;
  /** List of identified commonalities between user and founder */
  commonalities: Commonality[];
}

/**
 * User profile structure for matching purposes
 */
export interface UserProfile {
  /** User's unique identifier */
  id: string;
  /** User's full name */
  name: string;
  /** User's education history */
  education: Array<{
    institution: string;
    degree: string;
    year?: number;
  }>;
  /** User's work experience */
  experience: Array<{
    company: string;
    role: string;
    industry?: string;
  }>;
  /** User's skills */
  skills: string[];
  /** User's location (city/region) */
  location?: string;
}

/**
 * Founder profile structure for matching purposes
 */
export interface FounderProfile {
  /** Founder's unique identifier */
  id: string;
  /** Founder's full name */
  name: string;
  /** Name of the founder's startup */
  startupName: string;
  /** Industry of the startup */
  startupIndustry: string;
  /** Location of the startup */
  startupLocation: string;
  /** Founder's education history */
  education: Array<{
    institution: string;
    degree: string;
    year?: number;
  }>;
  /** Founder's work experience */
  experience: Array<{
    company: string;
    role: string;
  }>;
  /** Founder's skills */
  skills: string[];
}

/**
 * Weights for calculating match scores
 * Based on Requirement 2.3:
 * - Same educational institution: 25 points
 * - Same previous employer: 20 points
 * - Same industry experience: 15 points
 * - Overlapping skills: 10 points per skill (max 30 total)
 * - Same city/region: 10 points
 */
export const MATCHING_WEIGHTS = {
  /** Points for attending the same educational institution */
  SAME_INSTITUTION: 25,
  /** Points for working at the same company */
  SAME_EMPLOYER: 20,
  /** Points for experience in the same industry */
  SAME_INDUSTRY: 15,
  /** Points per overlapping skill */
  OVERLAPPING_SKILL: 10,
  /** Maximum total points from overlapping skills */
  MAX_SKILL_POINTS: 30,
  /** Points for being in the same location */
  SAME_LOCATION: 10,
} as const;

/**
 * Type for the matching weights object
 */
export type MatchingWeights = typeof MATCHING_WEIGHTS;
