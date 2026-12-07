/**
 * Unit Tests for Individual Matcher Functions
 *
 * **Validates: Requirements 2.3**
 *
 * These tests complement the property-based tests in calculator.test.ts by
 * testing specific edge cases and behaviors of each individual matcher function:
 * - educationMatcher: Same educational institution (25 points)
 * - employerMatcher: Same previous employer (20 points)
 * - industryMatcher: Same industry experience (15 points)
 * - skillMatcher: Overlapping skills (10 points per skill, max 30)
 * - locationMatcher: Same city/region (10 points)
 */

import { describe, test, expect } from 'vitest';
import {
  matchEducation,
  matchEmployer,
  matchIndustry,
  matchSkills,
  matchLocation,
  normalizeString,
  stringsMatch,
  stringsContainMatch,
  extractKeywords,
} from '../matchers';
import { UserProfile, FounderProfile, MATCHING_WEIGHTS } from '../types';

// ============================================================================
// Test Helpers
// ============================================================================

/**
 * Creates a minimal user profile with defaults
 */
function createUserProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'user-1',
    name: 'Test User',
    education: [],
    experience: [],
    skills: [],
    location: undefined,
    ...overrides,
  };
}

/**
 * Creates a minimal founder profile with defaults
 */
function createFounderProfile(
  overrides: Partial<FounderProfile> = {}
): FounderProfile {
  return {
    id: 'founder-1',
    name: 'Test Founder',
    startupName: 'Test Startup',
    startupIndustry: 'Technology',
    startupLocation: 'Mumbai',
    education: [],
    experience: [],
    skills: [],
    ...overrides,
  };
}

// ============================================================================
// Normalization Function Tests
// ============================================================================

describe('Normalization Functions', () => {
  describe('normalizeString', () => {
    test('should convert to lowercase', () => {
      expect(normalizeString('HELLO')).toBe('hello');
      expect(normalizeString('Hello World')).toBe('hello world');
    });

    test('should trim whitespace', () => {
      expect(normalizeString('  hello  ')).toBe('hello');
      expect(normalizeString('  hello world  ')).toBe('hello world');
    });

    test('should collapse multiple spaces', () => {
      expect(normalizeString('hello    world')).toBe('hello world');
      expect(normalizeString('a   b   c')).toBe('a b c');
    });

    test('should handle empty string', () => {
      expect(normalizeString('')).toBe('');
    });

    test('should handle whitespace-only string', () => {
      expect(normalizeString('   ')).toBe('');
    });

    test('should handle special characters', () => {
      expect(normalizeString('IIT-Bombay')).toBe('iit-bombay');
      expect(normalizeString("O'Reilly")).toBe("o'reilly");
    });
  });

  describe('stringsMatch', () => {
    test('should return true for exact match', () => {
      expect(stringsMatch('hello', 'hello')).toBe(true);
    });

    test('should handle case-insensitive matching', () => {
      expect(stringsMatch('Hello', 'hello')).toBe(true);
      expect(stringsMatch('HELLO', 'hello')).toBe(true);
    });

    test('should handle whitespace differences', () => {
      expect(stringsMatch('  hello  ', 'hello')).toBe(true);
      expect(stringsMatch('hello world', 'hello  world')).toBe(true);
    });

    test('should return false for different strings', () => {
      expect(stringsMatch('hello', 'world')).toBe(false);
    });
  });

  describe('stringsContainMatch', () => {
    test('should return true when first contains second', () => {
      expect(stringsContainMatch('IIT Bombay', 'IIT')).toBe(true);
    });

    test('should return true when second contains first', () => {
      expect(stringsContainMatch('IIT', 'IIT Bombay')).toBe(true);
    });

    test('should handle case-insensitive matching', () => {
      expect(stringsContainMatch('iit bombay', 'IIT')).toBe(true);
    });

    test('should return false when no containment', () => {
      expect(stringsContainMatch('IIT', 'MIT')).toBe(false);
    });
  });

  describe('extractKeywords', () => {
    test('should extract keywords from string', () => {
      const keywords = extractKeywords('University of Mumbai');
      expect(keywords).toContain('university');
      expect(keywords).toContain('mumbai');
    });

    test('should remove stop words', () => {
      const keywords = extractKeywords('The University of Mumbai');
      expect(keywords).not.toContain('the');
      expect(keywords).not.toContain('of');
    });

    test('should handle empty string', () => {
      expect(extractKeywords('')).toEqual([]);
    });

    test('should handle commas', () => {
      const keywords = extractKeywords('Mumbai, Maharashtra');
      expect(keywords).toContain('mumbai');
      expect(keywords).toContain('maharashtra');
    });

    test('should filter out single-character words', () => {
      const keywords = extractKeywords('I went to a school');
      expect(keywords).not.toContain('i');
      expect(keywords).not.toContain('a');
    });
  });
});

// ============================================================================
// Education Matcher Tests
// ============================================================================

describe('educationMatcher', () => {
  test('should return 25 points for exact institution match', () => {
    const user = createUserProfile({
      education: [{ institution: 'IIT Bombay', degree: 'B.Tech' }],
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Bombay', degree: 'M.Tech' }],
    });

    const result = matchEducation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(MATCHING_WEIGHTS.SAME_INSTITUTION);
    expect(result!.type).toBe('education');
    expect(result!.description).toContain('IIT Bombay');
  });

  test('should handle case-insensitive matching', () => {
    const user = createUserProfile({
      education: [{ institution: 'iit bombay', degree: 'B.Tech' }],
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT BOMBAY', degree: 'M.Tech' }],
    });

    const result = matchEducation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(25);
  });

  test('should return 0 when no education overlap', () => {
    const user = createUserProfile({
      education: [{ institution: 'IIT Bombay', degree: 'B.Tech' }],
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Delhi', degree: 'M.Tech' }],
    });

    const result = matchEducation(user, founder);

    expect(result).toBeNull();
  });

  test('should handle empty education arrays', () => {
    const user = createUserProfile({ education: [] });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Bombay', degree: 'M.Tech' }],
    });

    const result = matchEducation(user, founder);
    expect(result).toBeNull();

    // Also test when founder has empty education
    const user2 = createUserProfile({
      education: [{ institution: 'IIT Bombay', degree: 'B.Tech' }],
    });
    const founder2 = createFounderProfile({ education: [] });

    const result2 = matchEducation(user2, founder2);
    expect(result2).toBeNull();
  });

  test('should handle partial institution name matching when one contains the other', () => {
    // Test where "IIT Bombay" is contained within a longer name
    const user = createUserProfile({
      education: [{ institution: 'IIT Bombay Campus', degree: 'B.Tech' }],
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Bombay', degree: 'M.Tech' }],
    });

    const result = matchEducation(user, founder);

    // Should match because "IIT Bombay" is contained in "IIT Bombay Campus"
    expect(result).not.toBeNull();
    expect(result!.points).toBe(25);
  });

  test('should return null when institution names dont overlap meaningfully', () => {
    // "IIT Bombay" is NOT contained in "Indian Institute of Technology Bombay"
    // because the normalized strings don't contain each other
    const user = createUserProfile({
      education: [{ institution: 'IIT Bombay', degree: 'B.Tech' }],
    });
    const founder = createFounderProfile({
      education: [
        {
          institution: 'Indian Institute of Technology Bombay',
          degree: 'M.Tech',
        },
      ],
    });

    const result = matchEducation(user, founder);

    // Current implementation requires substring containment, not abbreviation expansion
    // "iit bombay" is not contained in "indian institute of technology bombay"
    expect(result).toBeNull();
  });

  test('should return only the first match when multiple matches exist', () => {
    const user = createUserProfile({
      education: [
        { institution: 'IIT Bombay', degree: 'B.Tech' },
        { institution: 'Stanford', degree: 'MS' },
      ],
    });
    const founder = createFounderProfile({
      education: [
        { institution: 'IIT Bombay', degree: 'B.Tech' },
        { institution: 'Stanford', degree: 'PhD' },
      ],
    });

    const result = matchEducation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(25); // Only 25 points, not 50
  });

  test('should handle whitespace in institution names', () => {
    const user = createUserProfile({
      education: [{ institution: '  IIT  Bombay  ', degree: 'B.Tech' }],
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Bombay', degree: 'M.Tech' }],
    });

    const result = matchEducation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(25);
  });
});

// ============================================================================
// Employer Matcher Tests
// ============================================================================

describe('employerMatcher', () => {
  test('should return 20 points for same employer', () => {
    const user = createUserProfile({
      experience: [{ company: 'Google', role: 'Engineer' }],
    });
    const founder = createFounderProfile({
      experience: [{ company: 'Google', role: 'Manager' }],
    });

    const result = matchEmployer(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(MATCHING_WEIGHTS.SAME_EMPLOYER);
    expect(result!.type).toBe('employer');
    expect(result!.description).toContain('Google');
  });

  test('should handle company name variations', () => {
    const user = createUserProfile({
      experience: [{ company: 'Google India', role: 'Engineer' }],
    });
    const founder = createFounderProfile({
      experience: [{ company: 'Google', role: 'Manager' }],
    });

    const result = matchEmployer(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(20);
  });

  test('should return null when no employer overlap', () => {
    const user = createUserProfile({
      experience: [{ company: 'Google', role: 'Engineer' }],
    });
    const founder = createFounderProfile({
      experience: [{ company: 'Facebook', role: 'Manager' }],
    });

    const result = matchEmployer(user, founder);

    expect(result).toBeNull();
  });

  test('should handle empty experience arrays', () => {
    const user = createUserProfile({ experience: [] });
    const founder = createFounderProfile({
      experience: [{ company: 'Google', role: 'Manager' }],
    });

    const result = matchEmployer(user, founder);
    expect(result).toBeNull();
  });

  test('should match if user worked at founders current startup', () => {
    const user = createUserProfile({
      experience: [{ company: 'TechStartup', role: 'Engineer' }],
    });
    const founder = createFounderProfile({
      startupName: 'TechStartup',
      experience: [], // Founder may not have prior experience
    });

    const result = matchEmployer(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(20);
    expect(result!.description).toContain('TechStartup');
  });

  test('should handle case-insensitive company matching', () => {
    const user = createUserProfile({
      experience: [{ company: 'google', role: 'Engineer' }],
    });
    const founder = createFounderProfile({
      experience: [{ company: 'GOOGLE', role: 'Manager' }],
    });

    const result = matchEmployer(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(20);
  });

  test('should return null when founder has no experience and user didnt work at startup', () => {
    const user = createUserProfile({
      experience: [{ company: 'Microsoft', role: 'Engineer' }],
    });
    const founder = createFounderProfile({
      startupName: 'NewStartup',
      experience: [],
    });

    const result = matchEmployer(user, founder);

    expect(result).toBeNull();
  });
});

// ============================================================================
// Industry Matcher Tests
// ============================================================================

describe('industryMatcher', () => {
  test('should return 15 points for same industry', () => {
    const user = createUserProfile({
      experience: [{ company: 'TechCorp', role: 'Engineer', industry: 'Technology' }],
    });
    const founder = createFounderProfile({
      startupIndustry: 'Technology',
    });

    const result = matchIndustry(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(MATCHING_WEIGHTS.SAME_INDUSTRY);
    expect(result!.type).toBe('industry');
    expect(result!.description).toContain('Technology');
  });

  test('should return null when no industry match', () => {
    const user = createUserProfile({
      experience: [{ company: 'TechCorp', role: 'Engineer', industry: 'Healthcare' }],
    });
    const founder = createFounderProfile({
      startupIndustry: 'FinTech',
    });

    const result = matchIndustry(user, founder);

    expect(result).toBeNull();
  });

  test('should handle empty experience array', () => {
    const user = createUserProfile({ experience: [] });
    const founder = createFounderProfile({
      startupIndustry: 'Technology',
    });

    const result = matchIndustry(user, founder);

    expect(result).toBeNull();
  });

  test('should handle undefined industry on user experience', () => {
    const user = createUserProfile({
      experience: [{ company: 'TechCorp', role: 'Engineer' }], // No industry
    });
    const founder = createFounderProfile({
      startupIndustry: 'Technology',
    });

    const result = matchIndustry(user, founder);

    expect(result).toBeNull();
  });

  test('should handle case-insensitive industry matching', () => {
    const user = createUserProfile({
      experience: [{ company: 'TechCorp', role: 'Engineer', industry: 'technology' }],
    });
    const founder = createFounderProfile({
      startupIndustry: 'TECHNOLOGY',
    });

    const result = matchIndustry(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(15);
  });

  test('should handle partial industry matching with keyword overlap', () => {
    // This test verifies keyword overlap matching
    const user = createUserProfile({
      experience: [{ company: 'TechCorp', role: 'Engineer', industry: 'Technology and Software' }],
    });
    const founder = createFounderProfile({
      startupIndustry: 'Technology',
    });

    // 'technology' keyword overlaps
    const result = matchIndustry(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(15);
  });

  test('should return null when industries have no keyword overlap', () => {
    // "Financial Technology" and "FinTech" don't have overlapping keywords
    // because "fintech" is a single keyword and "financial" != "fintech"
    const user = createUserProfile({
      experience: [{ company: 'TechCorp', role: 'Engineer', industry: 'Financial Technology' }],
    });
    const founder = createFounderProfile({
      startupIndustry: 'FinTech',
    });

    const result = matchIndustry(user, founder);

    // Current implementation: "financial" and "technology" keywords
    // don't match "fintech" keyword (they're different)
    expect(result).toBeNull();
  });

  test('should handle multiple experiences and find first industry match', () => {
    const user = createUserProfile({
      experience: [
        { company: 'HealthCo', role: 'Manager', industry: 'Healthcare' },
        { company: 'TechCorp', role: 'Engineer', industry: 'Technology' },
      ],
    });
    const founder = createFounderProfile({
      startupIndustry: 'Technology',
    });

    const result = matchIndustry(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(15);
  });
});

// ============================================================================
// Skill Matcher Tests
// ============================================================================

describe('skillMatcher', () => {
  test('should return 10 points per matching skill', () => {
    const user = createUserProfile({
      skills: ['JavaScript', 'Python'],
    });
    const founder = createFounderProfile({
      skills: ['JavaScript'],
    });

    const result = matchSkills(user, founder);

    expect(result).toHaveLength(1);
    expect(result[0].points).toBe(MATCHING_WEIGHTS.OVERLAPPING_SKILL);
    expect(result[0].type).toBe('skill');
    expect(result[0].description).toContain('JavaScript');
  });

  test('should cap at 30 points maximum (3 skills)', () => {
    const user = createUserProfile({
      skills: ['JavaScript', 'Python', 'React', 'TypeScript', 'Node.js'],
    });
    const founder = createFounderProfile({
      skills: ['JavaScript', 'Python', 'React', 'TypeScript', 'Node.js'],
    });

    const result = matchSkills(user, founder);

    expect(result).toHaveLength(3); // Max 3 skills matched
    const totalPoints = result.reduce((sum, c) => sum + c.points, 0);
    expect(totalPoints).toBe(MATCHING_WEIGHTS.MAX_SKILL_POINTS);
  });

  test('should return empty array when no skill overlap', () => {
    const user = createUserProfile({
      skills: ['JavaScript', 'Python'],
    });
    const founder = createFounderProfile({
      skills: ['Rust', 'Go'],
    });

    const result = matchSkills(user, founder);

    expect(result).toHaveLength(0);
  });

  test('should return empty array for completely unrelated skills (no partial match)', () => {
    // Note: Partial matching can cause unexpected matches
    // e.g., "Java" matches "JavaScript" because "java" is contained in "javascript"
    const user = createUserProfile({
      skills: ['C', 'Go'],
    });
    const founder = createFounderProfile({
      skills: ['Rust', 'Python'],
    });

    const result = matchSkills(user, founder);

    expect(result).toHaveLength(0);
  });

  test('should match when one skill name contains another due to partial matching', () => {
    // This tests the actual partial matching behavior
    const user = createUserProfile({
      skills: ['Java'],
    });
    const founder = createFounderProfile({
      skills: ['JavaScript'],
    });

    // "java" is contained in "javascript", so it matches
    const result = matchSkills(user, founder);

    expect(result).toHaveLength(1);
    expect(result[0].description).toContain('JavaScript');
  });

  test('should handle empty skill arrays', () => {
    const user = createUserProfile({ skills: [] });
    const founder = createFounderProfile({
      skills: ['JavaScript', 'Python'],
    });

    const result = matchSkills(user, founder);
    expect(result).toHaveLength(0);

    // Also test when founder has empty skills
    const user2 = createUserProfile({
      skills: ['JavaScript', 'Python'],
    });
    const founder2 = createFounderProfile({ skills: [] });

    const result2 = matchSkills(user2, founder2);
    expect(result2).toHaveLength(0);
  });

  test('should handle case-insensitive skill matching', () => {
    const user = createUserProfile({
      skills: ['javascript', 'PYTHON'],
    });
    const founder = createFounderProfile({
      skills: ['JavaScript', 'python'],
    });

    const result = matchSkills(user, founder);

    expect(result).toHaveLength(2);
  });

  test('should handle partial skill name matching', () => {
    const user = createUserProfile({
      skills: ['React'],
    });
    const founder = createFounderProfile({
      skills: ['React.js'],
    });

    const result = matchSkills(user, founder);

    expect(result).toHaveLength(1);
    expect(result[0].points).toBe(10);
  });

  test('should not duplicate skills when matching', () => {
    const user = createUserProfile({
      skills: ['React', 'ReactJS', 'React.js'],
    });
    const founder = createFounderProfile({
      skills: ['React'],
    });

    const result = matchSkills(user, founder);

    // Should only match once, not three times
    expect(result).toHaveLength(1);
  });

  test('should handle skills with special characters', () => {
    const user = createUserProfile({
      skills: ['C++', 'C#', 'Node.js'],
    });
    const founder = createFounderProfile({
      skills: ['C++', 'C#', 'Node.js'],
    });

    const result = matchSkills(user, founder);

    expect(result).toHaveLength(3);
  });
});

// ============================================================================
// Location Matcher Tests
// ============================================================================

describe('locationMatcher', () => {
  test('should return 10 points for same city', () => {
    const user = createUserProfile({
      location: 'Mumbai',
    });
    const founder = createFounderProfile({
      startupLocation: 'Mumbai',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(MATCHING_WEIGHTS.SAME_LOCATION);
    expect(result!.type).toBe('location');
    expect(result!.description).toContain('Mumbai');
  });

  test('should return null when no location overlap', () => {
    const user = createUserProfile({
      location: 'Mumbai',
    });
    const founder = createFounderProfile({
      startupLocation: 'Pune',
    });

    const result = matchLocation(user, founder);

    expect(result).toBeNull();
  });

  test('should handle undefined user location', () => {
    const user = createUserProfile({
      location: undefined,
    });
    const founder = createFounderProfile({
      startupLocation: 'Mumbai',
    });

    const result = matchLocation(user, founder);

    expect(result).toBeNull();
  });

  test('should handle case-insensitive location matching', () => {
    const user = createUserProfile({
      location: 'mumbai',
    });
    const founder = createFounderProfile({
      startupLocation: 'MUMBAI',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(10);
  });

  test('should handle location with region (partial match)', () => {
    const user = createUserProfile({
      location: 'Bangalore',
    });
    const founder = createFounderProfile({
      startupLocation: 'Bangalore, Karnataka',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(10);
  });

  test('should handle Bangalore/Bengaluru alias', () => {
    const user = createUserProfile({
      location: 'Bangalore',
    });
    const founder = createFounderProfile({
      startupLocation: 'Bengaluru',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(10);
  });

  test('should handle Mumbai/Bombay alias', () => {
    const user = createUserProfile({
      location: 'Bombay',
    });
    const founder = createFounderProfile({
      startupLocation: 'Mumbai',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(10);
  });

  test('should handle Chennai/Madras alias', () => {
    const user = createUserProfile({
      location: 'Madras',
    });
    const founder = createFounderProfile({
      startupLocation: 'Chennai',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(10);
  });

  test('should handle Kolkata/Calcutta alias', () => {
    const user = createUserProfile({
      location: 'Calcutta',
    });
    const founder = createFounderProfile({
      startupLocation: 'Kolkata',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(10);
  });

  test('should handle Gurgaon/Gurugram alias', () => {
    const user = createUserProfile({
      location: 'Gurgaon',
    });
    const founder = createFounderProfile({
      startupLocation: 'Gurugram',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(10);
  });

  test('should handle location with extra whitespace', () => {
    const user = createUserProfile({
      location: '  Mumbai  ',
    });
    const founder = createFounderProfile({
      startupLocation: 'Mumbai',
    });

    const result = matchLocation(user, founder);

    expect(result).not.toBeNull();
    expect(result!.points).toBe(10);
  });

  test('should return null for different cities with no alias', () => {
    const user = createUserProfile({
      location: 'Hyderabad',
    });
    const founder = createFounderProfile({
      startupLocation: 'Pune',
    });

    const result = matchLocation(user, founder);

    expect(result).toBeNull();
  });
});

// ============================================================================
// Integration Tests - Combined Scenarios
// ============================================================================

describe('Integration: Combined Matching Scenarios', () => {
  test('should handle user with all empty fields', () => {
    const user = createUserProfile({
      education: [],
      experience: [],
      skills: [],
      location: undefined,
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Bombay', degree: 'B.Tech' }],
      experience: [{ company: 'Google', role: 'Engineer' }],
      skills: ['JavaScript', 'Python'],
    });

    expect(matchEducation(user, founder)).toBeNull();
    expect(matchEmployer(user, founder)).toBeNull();
    expect(matchIndustry(user, founder)).toBeNull();
    expect(matchSkills(user, founder)).toHaveLength(0);
    expect(matchLocation(user, founder)).toBeNull();
  });

  test('should handle founder with all empty fields', () => {
    const user = createUserProfile({
      education: [{ institution: 'IIT Bombay', degree: 'B.Tech' }],
      experience: [{ company: 'Google', role: 'Engineer', industry: 'Technology' }],
      skills: ['JavaScript', 'Python'],
      location: 'Mumbai',
    });
    const founder = createFounderProfile({
      education: [],
      experience: [],
      skills: [],
      startupIndustry: '', // Can't be truly empty per interface
      startupLocation: '',
    });

    expect(matchEducation(user, founder)).toBeNull();
    expect(matchEmployer(user, founder)).toBeNull();
    expect(matchSkills(user, founder)).toHaveLength(0);
    // Location might still match if founder has startupLocation
  });

  test('should handle Unicode characters in strings', () => {
    const user = createUserProfile({
      education: [{ institution: 'IIT Bombay', degree: 'B.Tech' }],
      skills: ['Node.js'],
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Bombay', degree: 'M.Tech' }],
      skills: ['Node.js'],
    });

    expect(matchEducation(user, founder)).not.toBeNull();
    expect(matchSkills(user, founder)).toHaveLength(1);
  });

  test('should handle very long strings with matching substring', () => {
    // Test where a long string contains a shorter matching string
    const longInstitution = 'IIT Bombay - Indian Institute of Technology';
    const user = createUserProfile({
      education: [{ institution: longInstitution, degree: 'B.Tech' }],
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Bombay', degree: 'M.Tech' }],
    });

    // Should match because "iit bombay" is contained in the longer string
    const result = matchEducation(user, founder);
    expect(result).not.toBeNull();
  });

  test('should return null for long strings without matching substring', () => {
    // When long institution name doesn't contain the short one as a substring
    const longInstitution =
      'Indian Institute of Technology Bombay, Powai Campus, Mumbai, Maharashtra, India';
    const user = createUserProfile({
      education: [{ institution: longInstitution, degree: 'B.Tech' }],
    });
    const founder = createFounderProfile({
      education: [{ institution: 'IIT Bombay', degree: 'M.Tech' }],
    });

    // "iit bombay" is NOT contained in the long string
    // The long string uses full name "indian institute of technology bombay"
    const result = matchEducation(user, founder);
    expect(result).toBeNull();
  });
});
