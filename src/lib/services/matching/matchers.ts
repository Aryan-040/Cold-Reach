/**
 * Individual Matching Functions
 * 
 * Validates: Requirements 2.3
 * - Same educational institution: 25 points
 * - Same previous employer: 20 points
 * - Same industry experience: 15 points
 * - Overlapping skills: 10 points per skill (max 30)
 * - Same city/region: 10 points
 */

import {
  Commonality,
  UserProfile,
  FounderProfile,
  MATCHING_WEIGHTS,
} from './types';

// ============================================================================
// String Normalization Helpers
// ============================================================================

/**
 * Normalizes a string for case-insensitive comparison.
 * Converts to lowercase, trims whitespace, and removes extra spaces.
 */
export function normalizeString(str: string): string {
  return str.toLowerCase().trim().replace(/\s+/g, ' ');
}

/**
 * Checks if two strings match after normalization.
 * Returns true if both strings are equal when normalized.
 */
export function stringsMatch(str1: string, str2: string): boolean {
  return normalizeString(str1) === normalizeString(str2);
}

/**
 * Checks if str1 contains str2 or vice versa after normalization.
 * Useful for partial matching (e.g., "IIT Bombay" vs "Indian Institute of Technology Bombay").
 */
export function stringsContainMatch(str1: string, str2: string): boolean {
  const normalized1 = normalizeString(str1);
  const normalized2 = normalizeString(str2);
  return normalized1.includes(normalized2) || normalized2.includes(normalized1);
}

/**
 * Extracts keywords from a string (useful for location matching).
 * Removes common words and splits into individual keywords.
 */
export function extractKeywords(str: string): string[] {
  const stopWords = ['of', 'the', 'and', 'in', 'at', 'for', 'to', 'a', 'an'];
  return normalizeString(str)
    .split(/[\s,]+/)
    .filter((word) => word.length > 1 && !stopWords.includes(word));
}

// ============================================================================
// Task 26: Education Matching
// ============================================================================

/**
 * Matches user and founder based on educational institutions.
 * Awards 25 points if they attended the same institution.
 * 
 * @param user - The user's profile
 * @param founder - The founder's profile
 * @returns Commonality object if a match is found, null otherwise
 * 
 * Validates: Requirements 2.3 - Same educational institution: 25 points
 */
export function matchEducation(
  user: UserProfile,
  founder: FounderProfile
): Commonality | null {
  // Skip if either party has no education records
  if (user.education.length === 0 || founder.education.length === 0) {
    return null;
  }

  // Compare each user institution with each founder institution
  for (const userEdu of user.education) {
    for (const founderEdu of founder.education) {
      // Try exact match first (after normalization)
      if (stringsMatch(userEdu.institution, founderEdu.institution)) {
        return {
          type: 'education',
          description: `Both attended ${userEdu.institution}`,
          points: MATCHING_WEIGHTS.SAME_INSTITUTION,
        };
      }

      // Try partial match for variations (e.g., "IIT Bombay" vs "IIT-B")
      if (stringsContainMatch(userEdu.institution, founderEdu.institution)) {
        // Use the longer name for the description as it's usually more complete
        const institutionName =
          userEdu.institution.length >= founderEdu.institution.length
            ? userEdu.institution
            : founderEdu.institution;
        return {
          type: 'education',
          description: `Both attended ${institutionName}`,
          points: MATCHING_WEIGHTS.SAME_INSTITUTION,
        };
      }
    }
  }

  return null;
}

// ============================================================================
// Task 27: Employer Matching
// ============================================================================

/**
 * Matches user and founder based on past employers.
 * Awards 20 points if they worked at the same company.
 * Also checks if user worked at the founder's current startup.
 * 
 * @param user - The user's profile
 * @param founder - The founder's profile
 * @returns Commonality object if a match is found, null otherwise
 * 
 * Validates: Requirements 2.3 - Same previous employer: 20 points
 */
export function matchEmployer(
  user: UserProfile,
  founder: FounderProfile
): Commonality | null {
  // Skip if user has no work experience
  if (user.experience.length === 0) {
    return null;
  }

  // First, check if user worked at founder's current startup
  for (const userExp of user.experience) {
    if (
      stringsMatch(userExp.company, founder.startupName) ||
      stringsContainMatch(userExp.company, founder.startupName)
    ) {
      return {
        type: 'employer',
        description: `Both worked at ${founder.startupName}`,
        points: MATCHING_WEIGHTS.SAME_EMPLOYER,
      };
    }
  }

  // If founder has no previous work experience, we can't match
  if (founder.experience.length === 0) {
    return null;
  }

  // Compare each user company with each founder company
  for (const userExp of user.experience) {
    for (const founderExp of founder.experience) {
      // Try exact match first (after normalization)
      if (stringsMatch(userExp.company, founderExp.company)) {
        return {
          type: 'employer',
          description: `Both worked at ${userExp.company}`,
          points: MATCHING_WEIGHTS.SAME_EMPLOYER,
        };
      }

      // Try partial match for variations (e.g., "Google" vs "Google India")
      if (stringsContainMatch(userExp.company, founderExp.company)) {
        // Use the longer name for the description
        const companyName =
          userExp.company.length >= founderExp.company.length
            ? userExp.company
            : founderExp.company;
        return {
          type: 'employer',
          description: `Both worked at ${companyName}`,
          points: MATCHING_WEIGHTS.SAME_EMPLOYER,
        };
      }
    }
  }

  return null;
}

// ============================================================================
// Task 28: Industry Matching
// ============================================================================

/**
 * Matches user and founder based on industry experience.
 * Awards 15 points if user has experience in the founder's startup industry.
 * 
 * @param user - The user's profile
 * @param founder - The founder's profile
 * @returns Commonality object if a match is found, null otherwise
 * 
 * Validates: Requirements 2.3 - Same industry experience: 15 points
 */
export function matchIndustry(
  user: UserProfile,
  founder: FounderProfile
): Commonality | null {
  // Skip if user has no work experience or founder has no industry
  if (user.experience.length === 0 || !founder.startupIndustry) {
    return null;
  }

  const founderIndustryNormalized = normalizeString(founder.startupIndustry);
  const founderIndustryKeywords = extractKeywords(founder.startupIndustry);

  // Check if any user experience has industry matching founder's startup industry
  for (const userExp of user.experience) {
    // User must have industry defined on their experience
    if (!userExp.industry) {
      continue;
    }

    const userIndustryNormalized = normalizeString(userExp.industry);
    const userIndustryKeywords = extractKeywords(userExp.industry);

    // Try exact match
    if (userIndustryNormalized === founderIndustryNormalized) {
      return {
        type: 'industry',
        description: `Experience in ${founder.startupIndustry}`,
        points: MATCHING_WEIGHTS.SAME_INDUSTRY,
      };
    }

    // Try partial/contains match
    if (stringsContainMatch(userExp.industry, founder.startupIndustry)) {
      return {
        type: 'industry',
        description: `Experience in ${founder.startupIndustry}`,
        points: MATCHING_WEIGHTS.SAME_INDUSTRY,
      };
    }

    // Try keyword overlap (e.g., "Financial Technology" vs "Fintech")
    const keywordOverlap = userIndustryKeywords.some((keyword) =>
      founderIndustryKeywords.includes(keyword)
    );
    if (keywordOverlap) {
      return {
        type: 'industry',
        description: `Experience in ${founder.startupIndustry}`,
        points: MATCHING_WEIGHTS.SAME_INDUSTRY,
      };
    }
  }

  return null;
}

// ============================================================================
// Task 29: Skill Matching
// ============================================================================

/**
 * Matches user and founder based on overlapping skills.
 * Awards 10 points per matching skill, up to a maximum of 30 points (3 skills).
 * 
 * @param user - The user's profile
 * @param founder - The founder's profile
 * @returns Array of Commonality objects for each matching skill (max 3)
 * 
 * Validates: Requirements 2.3 - Overlapping skills: 10 points per skill (max 30)
 */
export function matchSkills(
  user: UserProfile,
  founder: FounderProfile
): Commonality[] {
  const commonalities: Commonality[] = [];

  // Skip if either party has no skills
  if (user.skills.length === 0 || founder.skills.length === 0) {
    return commonalities;
  }

  // Normalize all founder skills for comparison
  const founderSkillsNormalized = founder.skills.map(normalizeString);

  // Track matched skills to avoid duplicates
  const matchedSkills: string[] = [];
  const maxSkillsToMatch =
    MATCHING_WEIGHTS.MAX_SKILL_POINTS / MATCHING_WEIGHTS.OVERLAPPING_SKILL; // 3

  // Find overlapping skills
  for (const userSkill of user.skills) {
    // Stop if we've already found the maximum number of skills
    if (matchedSkills.length >= maxSkillsToMatch) {
      break;
    }

    const userSkillNormalized = normalizeString(userSkill);

    // Skip if already matched this skill (handle duplicates in user skills)
    if (matchedSkills.includes(userSkillNormalized)) {
      continue;
    }

    // Check for exact match
    const exactMatchIndex = founderSkillsNormalized.findIndex(
      (fs) => fs === userSkillNormalized
    );

    if (exactMatchIndex !== -1) {
      matchedSkills.push(userSkillNormalized);
      commonalities.push({
        type: 'skill',
        description: `Shared skill: ${founder.skills[exactMatchIndex]}`,
        points: MATCHING_WEIGHTS.OVERLAPPING_SKILL,
      });
      continue;
    }

    // Check for partial/contains match (e.g., "React" matches "React.js" or "ReactJS")
    const partialMatchIndex = founderSkillsNormalized.findIndex(
      (fs) =>
        fs.includes(userSkillNormalized) || userSkillNormalized.includes(fs)
    );

    if (partialMatchIndex !== -1) {
      // Avoid matching skills we've already matched
      const partialMatchNormalized = founderSkillsNormalized[partialMatchIndex];
      if (!matchedSkills.includes(partialMatchNormalized)) {
        matchedSkills.push(partialMatchNormalized);
        commonalities.push({
          type: 'skill',
          description: `Shared skill: ${founder.skills[partialMatchIndex]}`,
          points: MATCHING_WEIGHTS.OVERLAPPING_SKILL,
        });
      }
    }
  }

  return commonalities;
}

// ============================================================================
// Task 30: Location Matching
// ============================================================================

/**
 * Matches user and founder based on location (city/region).
 * Awards 10 points if they are in the same city or region.
 * 
 * @param user - The user's profile
 * @param founder - The founder's profile
 * @returns Commonality object if a match is found, null otherwise
 * 
 * Validates: Requirements 2.3 - Same city/region: 10 points
 */
export function matchLocation(
  user: UserProfile,
  founder: FounderProfile
): Commonality | null {
  // Skip if either party has no location
  if (!user.location || !founder.startupLocation) {
    return null;
  }

  const userLocationNormalized = normalizeString(user.location);
  const founderLocationNormalized = normalizeString(founder.startupLocation);

  // Try exact match
  if (userLocationNormalized === founderLocationNormalized) {
    return {
      type: 'location',
      description: `Both based in ${founder.startupLocation}`,
      points: MATCHING_WEIGHTS.SAME_LOCATION,
    };
  }

  // Try partial/contains match (e.g., "Bangalore" vs "Bengaluru, Karnataka")
  if (stringsContainMatch(user.location, founder.startupLocation)) {
    // Use the more specific location name (usually the longer one)
    const locationName =
      user.location.length >= founder.startupLocation.length
        ? user.location
        : founder.startupLocation;
    return {
      type: 'location',
      description: `Both based in ${locationName}`,
      points: MATCHING_WEIGHTS.SAME_LOCATION,
    };
  }

  // Try keyword matching for common city name variations
  const userKeywords = extractKeywords(user.location);
  const founderKeywords = extractKeywords(founder.startupLocation);

  // Common Indian city name mappings
  const cityAliases: Record<string, string[]> = {
    bangalore: ['bengaluru', 'blr'],
    bengaluru: ['bangalore', 'blr'],
    mumbai: ['bombay'],
    bombay: ['mumbai'],
    chennai: ['madras'],
    madras: ['chennai'],
    kolkata: ['calcutta'],
    calcutta: ['kolkata'],
    delhi: ['new delhi', 'ncr'],
    gurgaon: ['gurugram'],
    gurugram: ['gurgaon'],
    hyderabad: ['hyd'],
    pune: [],
    ahmedabad: [],
    noida: ['ncr'],
  };

  // Check for city name aliases
  for (const userKeyword of userKeywords) {
    // Check if founderKeywords contain the same keyword
    if (founderKeywords.includes(userKeyword)) {
      return {
        type: 'location',
        description: `Both based in ${founder.startupLocation}`,
        points: MATCHING_WEIGHTS.SAME_LOCATION,
      };
    }

    // Check if any alias matches
    // Use Object.hasOwn to avoid prototype pollution (e.g., 'constructor')
    if (Object.hasOwn(cityAliases, userKeyword)) {
      const aliases = cityAliases[userKeyword];
      for (const alias of aliases) {
        if (founderKeywords.includes(alias)) {
          return {
            type: 'location',
            description: `Both based in ${founder.startupLocation}`,
            points: MATCHING_WEIGHTS.SAME_LOCATION,
          };
        }
      }
    }
  }

  return null;
}
