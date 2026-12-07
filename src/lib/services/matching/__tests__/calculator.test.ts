/**
 * Property-Based Tests for Matching Algorithm
 * 
 * **Validates: Requirements 2.2, 2.3**
 * 
 * These tests verify the mathematical invariants of the matching algorithm:
 * - Property 1: Score bounds (0-100)
 * - Property 2: Determinism (same inputs → same outputs)
 * - Property 3: Commonality-score consistency
 * - Property 4: Empty profile yields zero score
 */

import { describe, test, expect } from 'vitest';
import * as fc from 'fast-check';
import { calculateMatchScore } from '../calculator';
import { UserProfile, FounderProfile, MATCHING_WEIGHTS } from '../types';

// ============================================================================
// Arbitraries (Test Data Generators)
// ============================================================================

/**
 * Generates valid education records with realistic constraints
 */
const educationArb = fc.record({
  institution: fc.stringMatching(/^[A-Za-z0-9\s\-',.]+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
  degree: fc.stringMatching(/^[A-Za-z0-9\s\-',.]+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
  year: fc.option(fc.integer({ min: 1950, max: 2030 }), { nil: undefined }),
});

/**
 * Generates valid work experience records for users
 */
const userExperienceArb = fc.record({
  company: fc.stringMatching(/^[A-Za-z0-9\s\-',.&]+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
  role: fc.stringMatching(/^[A-Za-z0-9\s\-',.]+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
  industry: fc.option(
    fc.stringMatching(/^[A-Za-z0-9\s\-',.]+$/).filter(s => s.trim().length >= 1 && s.length <= 50),
    { nil: undefined }
  ),
});

/**
 * Generates valid work experience records for founders
 */
const founderExperienceArb = fc.record({
  company: fc.stringMatching(/^[A-Za-z0-9\s\-',.&]+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
  role: fc.stringMatching(/^[A-Za-z0-9\s\-',.]+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
});

/**
 * Generates valid skill names
 */
const skillArb = fc.stringMatching(/^[A-Za-z0-9\s\-+#.]+$/).filter(s => s.trim().length >= 1 && s.length <= 50);

/**
 * Generates valid location strings (city/region)
 */
const locationArb = fc.stringMatching(/^[A-Za-z\s,\-]+$/).filter(s => s.trim().length >= 1 && s.length <= 100);

/**
 * Generates a complete user profile with all fields
 */
const userProfileArb: fc.Arbitrary<UserProfile> = fc.record({
  id: fc.uuid(),
  name: fc.stringMatching(/^[A-Za-z\s\-']+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
  education: fc.array(educationArb, { minLength: 0, maxLength: 5 }),
  experience: fc.array(userExperienceArb, { minLength: 0, maxLength: 5 }),
  skills: fc.array(skillArb, { minLength: 0, maxLength: 20 }),
  location: fc.option(locationArb, { nil: undefined }),
});

/**
 * Generates a complete founder profile with all fields
 */
const founderProfileArb: fc.Arbitrary<FounderProfile> = fc.record({
  id: fc.uuid(),
  name: fc.stringMatching(/^[A-Za-z\s\-']+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
  startupName: fc.stringMatching(/^[A-Za-z0-9\s\-',.&]+$/).filter(s => s.trim().length >= 1 && s.length <= 100),
  startupIndustry: fc.stringMatching(/^[A-Za-z0-9\s\-',.]+$/).filter(s => s.trim().length >= 1 && s.length <= 50),
  startupLocation: locationArb,
  education: fc.array(educationArb, { minLength: 0, maxLength: 5 }),
  experience: fc.array(founderExperienceArb, { minLength: 0, maxLength: 5 }),
  skills: fc.array(skillArb, { minLength: 0, maxLength: 20 }),
});

// ============================================================================
// Property Tests
// ============================================================================

describe('Matching Algorithm Property Tests', () => {
  describe('Property 1: Score Bounds (0-100)', () => {
    /**
     * **Validates: Requirements 2.3**
     * 
     * For any user profile U and founder profile F, the computed match score S 
     * satisfies: 0 ≤ S ≤ 100.
     */
    test('score is always between 0 and 100 for any valid input', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result = calculateMatchScore(user, founder);
          
          // Score must be within valid bounds
          expect(result.score).toBeGreaterThanOrEqual(0);
          expect(result.score).toBeLessThanOrEqual(100);
          
          return result.score >= 0 && result.score <= 100;
        }),
        { numRuns: 100 }
      );
    });

    test('score is always a non-negative integer', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result = calculateMatchScore(user, founder);
          
          // Score should be an integer
          expect(Number.isInteger(result.score)).toBe(true);
          expect(result.score).toBeGreaterThanOrEqual(0);
          
          return Number.isInteger(result.score) && result.score >= 0;
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 2: Determinism', () => {
    /**
     * **Validates: Requirements 2.2, 2.3**
     * 
     * For any user profile U and founder profile F, calling calculateMatchScore(U, F) 
     * multiple times with identical inputs always returns the same score.
     */
    test('same inputs produce same score', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result1 = calculateMatchScore(user, founder);
          const result2 = calculateMatchScore(user, founder);
          const result3 = calculateMatchScore(user, founder);
          
          // All calls should return identical scores
          expect(result1.score).toBe(result2.score);
          expect(result2.score).toBe(result3.score);
          
          return result1.score === result2.score && result2.score === result3.score;
        }),
        { numRuns: 100 }
      );
    });

    test('same inputs produce same number of commonalities', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result1 = calculateMatchScore(user, founder);
          const result2 = calculateMatchScore(user, founder);
          
          // Commonalities array should be consistent
          expect(result1.commonalities.length).toBe(result2.commonalities.length);
          
          return result1.commonalities.length === result2.commonalities.length;
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 3: Commonality-Score Consistency', () => {
    /**
     * **Validates: Requirements 2.3**
     * 
     * For any match result, the sum of individual commonality points equals the 
     * total score (accounting for the skill cap of 30 points and overall cap of 100).
     */
    test('commonalities sum to total score', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result = calculateMatchScore(user, founder);
          
          // Calculate raw sum of all commonality points
          const rawSum = result.commonalities.reduce((sum, c) => sum + c.points, 0);
          
          // The score should be the min of raw sum and 100
          const expectedScore = Math.min(100, rawSum);
          expect(result.score).toBe(expectedScore);
          
          return result.score === expectedScore;
        }),
        { numRuns: 100 }
      );
    });

    test('skill points are capped at 30', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result = calculateMatchScore(user, founder);
          
          // Calculate total skill points
          const skillPoints = result.commonalities
            .filter(c => c.type === 'skill')
            .reduce((sum, c) => sum + c.points, 0);
          
          // Skill points should never exceed 30 (max 3 skills × 10 points)
          expect(skillPoints).toBeLessThanOrEqual(MATCHING_WEIGHTS.MAX_SKILL_POINTS);
          
          return skillPoints <= MATCHING_WEIGHTS.MAX_SKILL_POINTS;
        }),
        { numRuns: 100 }
      );
    });

    test('each commonality has valid points based on its type', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result = calculateMatchScore(user, founder);
          
          for (const commonality of result.commonalities) {
            switch (commonality.type) {
              case 'education':
                expect(commonality.points).toBe(MATCHING_WEIGHTS.SAME_INSTITUTION);
                break;
              case 'employer':
                expect(commonality.points).toBe(MATCHING_WEIGHTS.SAME_EMPLOYER);
                break;
              case 'industry':
                expect(commonality.points).toBe(MATCHING_WEIGHTS.SAME_INDUSTRY);
                break;
              case 'skill':
                expect(commonality.points).toBe(MATCHING_WEIGHTS.OVERLAPPING_SKILL);
                break;
              case 'location':
                expect(commonality.points).toBe(MATCHING_WEIGHTS.SAME_LOCATION);
                break;
            }
          }
          
          return true;
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 4: Empty Profile Zero Score', () => {
    /**
     * **Validates: Requirements 2.3**
     * 
     * A user profile with no education, experience, skills, or location produces 
     * a match score of 0 against any founder.
     */
    test('empty user profile yields zero score', () => {
      fc.assert(
        fc.property(founderProfileArb, (founder) => {
          const emptyUser: UserProfile = {
            id: 'empty-user',
            name: 'Empty User',
            education: [],
            experience: [],
            skills: [],
            location: undefined,
          };
          
          const result = calculateMatchScore(emptyUser, founder);
          
          // Empty profile should always yield zero score
          expect(result.score).toBe(0);
          expect(result.commonalities.length).toBe(0);
          
          return result.score === 0 && result.commonalities.length === 0;
        }),
        { numRuns: 100 }
      );
    });

    test('user with only empty arrays yields zero score', () => {
      fc.assert(
        fc.property(fc.uuid(), fc.string(), founderProfileArb, (id, name, founder) => {
          const minimalUser: UserProfile = {
            id,
            name: name || 'Test User',
            education: [],
            experience: [],
            skills: [],
            location: undefined,
          };
          
          const result = calculateMatchScore(minimalUser, founder);
          
          expect(result.score).toBe(0);
          return result.score === 0;
        }),
        { numRuns: 50 }
      );
    });
  });

  describe('Additional Properties: Result Structure Validity', () => {
    test('result always contains required fields', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result = calculateMatchScore(user, founder);
          
          // Result should have all required fields
          expect(result).toHaveProperty('founderId');
          expect(result).toHaveProperty('founderName');
          expect(result).toHaveProperty('companyName');
          expect(result).toHaveProperty('score');
          expect(result).toHaveProperty('commonalities');
          
          // Field values should match input
          expect(result.founderId).toBe(founder.id);
          expect(result.founderName).toBe(founder.name);
          expect(result.companyName).toBe(founder.startupName);
          
          return true;
        }),
        { numRuns: 100 }
      );
    });

    test('commonalities array is always an array', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result = calculateMatchScore(user, founder);
          
          expect(Array.isArray(result.commonalities)).toBe(true);
          
          return Array.isArray(result.commonalities);
        }),
        { numRuns: 100 }
      );
    });

    test('each commonality has valid structure', () => {
      fc.assert(
        fc.property(userProfileArb, founderProfileArb, (user, founder) => {
          const result = calculateMatchScore(user, founder);
          
          for (const c of result.commonalities) {
            expect(c).toHaveProperty('type');
            expect(c).toHaveProperty('description');
            expect(c).toHaveProperty('points');
            expect(['education', 'employer', 'industry', 'skill', 'location']).toContain(c.type);
            expect(typeof c.description).toBe('string');
            expect(typeof c.points).toBe('number');
            expect(c.points).toBeGreaterThan(0);
          }
          
          return true;
        }),
        { numRuns: 100 }
      );
    });
  });
});
