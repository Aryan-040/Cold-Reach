/**
 * Seed Data Validation Tests
 * 
 * These tests verify that the seed data format is correct and meets requirements.
 * Run with: npm run test -- prisma/seed.test.ts
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import type { SeedData, StartupSeedData, FounderSeedData, ValidationResult } from './seed';

// ESM-compatible __dirname replacement
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load seed data directly (without database connection)
 */
function loadSeedDataForTest(): SeedData {
  const seedFilePath = join(__dirname, '..', 'prisma', 'seed-data', 'startups.json');
  const rawData = readFileSync(seedFilePath, 'utf-8');
  return JSON.parse(rawData) as SeedData;
}

/**
 * Validate seed data format and content (copied from seed.ts for standalone testing)
 */
function validateSeedData(data: SeedData): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const industries = new Set<string>();
  const locations = new Set<string>();
  const stages = new Set<string>();
  
  let totalFounders = 0;
  let startupsWithFounders = 0;
  let startupsWithoutFounders = 0;
  
  if (!data.startups || !Array.isArray(data.startups)) {
    errors.push('Missing or invalid startups array');
    return {
      valid: false,
      errors,
      warnings,
      stats: {
        totalStartups: 0,
        totalFounders: 0,
        startupsWithFounders: 0,
        startupsWithoutFounders: 0,
        industries: [],
        locations: [],
        stages: [],
      },
    };
  }
  
  data.startups.forEach((startup, index) => {
    const prefix = `Startup[${index}] "${startup.name || 'unnamed'}"`;
    
    if (!startup.name || typeof startup.name !== 'string') {
      errors.push(`${prefix}: Missing or invalid 'name'`);
    }
    if (!startup.industry || typeof startup.industry !== 'string') {
      errors.push(`${prefix}: Missing or invalid 'industry'`);
    } else {
      industries.add(startup.industry);
    }
    if (!startup.stage || typeof startup.stage !== 'string') {
      errors.push(`${prefix}: Missing or invalid 'stage'`);
    } else {
      stages.add(startup.stage);
    }
    if (!startup.location || typeof startup.location !== 'string') {
      errors.push(`${prefix}: Missing or invalid 'location'`);
    } else {
      locations.add(startup.location);
    }
    
    if (startup.foundedYear !== null && typeof startup.foundedYear !== 'number') {
      errors.push(`${prefix}: Invalid 'foundedYear' type`);
    }
    if (startup.website !== null && startup.website !== undefined && typeof startup.website !== 'string') {
      errors.push(`${prefix}: Invalid 'website' type`);
    }
    
    if (!startup.founders || !Array.isArray(startup.founders)) {
      errors.push(`${prefix}: Missing or invalid 'founders' array`);
    } else if (startup.founders.length === 0) {
      warnings.push(`${prefix}: Has no founders`);
      startupsWithoutFounders++;
    } else {
      startupsWithFounders++;
      totalFounders += startup.founders.length;
      
      startup.founders.forEach((founder, fIndex) => {
        const fPrefix = `${prefix} -> Founder[${fIndex}] "${founder.name || 'unnamed'}"`;
        
        if (!founder.name || typeof founder.name !== 'string') {
          errors.push(`${fPrefix}: Missing or invalid 'name'`);
        }
        if (!founder.role || typeof founder.role !== 'string') {
          errors.push(`${fPrefix}: Missing or invalid 'role'`);
        }
        
        try {
          if (founder.education) JSON.parse(founder.education);
        } catch {
          errors.push(`${fPrefix}: Invalid JSON in 'education' field`);
        }
        try {
          if (founder.experience) JSON.parse(founder.experience);
        } catch {
          errors.push(`${fPrefix}: Invalid JSON in 'experience' field`);
        }
        try {
          if (founder.skills) JSON.parse(founder.skills);
        } catch {
          errors.push(`${fPrefix}: Invalid JSON in 'skills' field`);
        }
      });
    }
  });
  
  if (data.startups.length < 50) {
    warnings.push(`Expected at least 50 startups, found ${data.startups.length}`);
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      totalStartups: data.startups.length,
      totalFounders,
      startupsWithFounders,
      startupsWithoutFounders,
      industries: Array.from(industries).sort(),
      locations: Array.from(locations).sort(),
      stages: Array.from(stages).sort(),
    },
  };
}

describe('Seed Data Validation', () => {
  let seedData: SeedData;
  let validationResult: ValidationResult;

  beforeAll(() => {
    seedData = loadSeedDataForTest();
    validationResult = validateSeedData(seedData);
  });

  describe('File Loading', () => {
    it('should load seed data from JSON file', () => {
      expect(seedData).toBeDefined();
      expect(seedData.startups).toBeDefined();
      expect(Array.isArray(seedData.startups)).toBe(true);
    });

    it('should have startups in the data', () => {
      expect(seedData.startups.length).toBeGreaterThan(0);
    });
  });

  describe('Format Validation', () => {
    it('should pass format validation without errors', () => {
      if (validationResult.errors.length > 0) {
        console.log('Validation errors:', validationResult.errors);
      }
      expect(validationResult.valid).toBe(true);
      expect(validationResult.errors).toHaveLength(0);
    });

    it('should log warnings if any exist', () => {
      if (validationResult.warnings.length > 0) {
        console.log('Validation warnings:', validationResult.warnings);
      }
      // Warnings are acceptable, just log them
    });
  });

  describe('Requirement 2.1: Database of 50+ Indian Startups', () => {
    it('should have at least 50 startups', () => {
      expect(validationResult.stats.totalStartups).toBeGreaterThanOrEqual(50);
    });

    it('should have founders for most startups', () => {
      expect(validationResult.stats.startupsWithFounders).toBeGreaterThan(0);
      // Allow some startups without founders (they might be placeholders)
      const founderCoverage = validationResult.stats.startupsWithFounders / validationResult.stats.totalStartups;
      expect(founderCoverage).toBeGreaterThan(0.9); // At least 90% should have founders
    });
  });

  describe('Startup Data Structure', () => {
    it('should have required fields for all startups', () => {
      seedData.startups.forEach((startup, index) => {
        expect(startup.name).toBeDefined();
        expect(startup.name).not.toBe('');
        expect(startup.industry).toBeDefined();
        expect(startup.stage).toBeDefined();
        expect(startup.location).toBeDefined();
      });
    });

    it('should have valid industry values', () => {
      expect(validationResult.stats.industries.length).toBeGreaterThan(0);
      // All industries should be non-empty strings
      validationResult.stats.industries.forEach(industry => {
        expect(industry.length).toBeGreaterThan(0);
      });
    });

    it('should have valid location values', () => {
      expect(validationResult.stats.locations.length).toBeGreaterThan(0);
    });

    it('should have valid stage values', () => {
      expect(validationResult.stats.stages.length).toBeGreaterThan(0);
    });
  });

  describe('Founder Data Structure', () => {
    it('should have at least some founders', () => {
      expect(validationResult.stats.totalFounders).toBeGreaterThan(0);
    });

    it('should have valid JSON in education, experience, and skills fields', () => {
      let jsonErrors = 0;
      
      seedData.startups.forEach(startup => {
        startup.founders.forEach(founder => {
          try {
            if (founder.education) {
              const edu = JSON.parse(founder.education);
              expect(Array.isArray(edu)).toBe(true);
            }
          } catch {
            jsonErrors++;
          }
          
          try {
            if (founder.experience) {
              const exp = JSON.parse(founder.experience);
              expect(Array.isArray(exp)).toBe(true);
            }
          } catch {
            jsonErrors++;
          }
          
          try {
            if (founder.skills) {
              const skills = JSON.parse(founder.skills);
              expect(Array.isArray(skills)).toBe(true);
            }
          } catch {
            jsonErrors++;
          }
        });
      });
      
      expect(jsonErrors).toBe(0);
    });

    it('should have valid education structure for founders', () => {
      seedData.startups.forEach(startup => {
        startup.founders.forEach(founder => {
          if (founder.education) {
            const education = JSON.parse(founder.education) as Array<{
              institution?: string;
              degree?: string;
              year?: number;
            }>;
            
            education.forEach(edu => {
              // Education entries should have at least institution
              expect(edu.institution).toBeDefined();
            });
          }
        });
      });
    });

    it('should have valid experience structure for founders', () => {
      seedData.startups.forEach(startup => {
        startup.founders.forEach(founder => {
          if (founder.experience) {
            const experience = JSON.parse(founder.experience) as Array<{
              company?: string;
              role?: string;
              duration?: string;
            }>;
            
            experience.forEach(exp => {
              // Experience entries should have at least company
              expect(exp.company).toBeDefined();
            });
          }
        });
      });
    });

    it('should have valid skills array for founders', () => {
      seedData.startups.forEach(startup => {
        startup.founders.forEach(founder => {
          if (founder.skills) {
            const skills = JSON.parse(founder.skills) as string[];
            
            skills.forEach(skill => {
              expect(typeof skill).toBe('string');
              expect(skill.length).toBeGreaterThan(0);
            });
          }
        });
      });
    });
  });

  describe('Data Quality', () => {
    it('should have unique startup names', () => {
      const names = seedData.startups.map(s => s.name);
      const uniqueNames = new Set(names);
      expect(uniqueNames.size).toBe(names.length);
    });

    it('should have diverse industries', () => {
      // Expect at least 5 different industries
      expect(validationResult.stats.industries.length).toBeGreaterThanOrEqual(5);
    });

    it('should have diverse locations', () => {
      // Expect at least 3 different locations
      expect(validationResult.stats.locations.length).toBeGreaterThanOrEqual(3);
    });

    it('should have diverse stages', () => {
      // Expect at least 3 different stages
      expect(validationResult.stats.stages.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('Summary Statistics', () => {
    it('should print summary statistics', () => {
      console.log('\n📊 Seed Data Statistics:');
      console.log(`   • Total Startups: ${validationResult.stats.totalStartups}`);
      console.log(`   • Total Founders: ${validationResult.stats.totalFounders}`);
      console.log(`   • Startups with Founders: ${validationResult.stats.startupsWithFounders}`);
      console.log(`   • Startups without Founders: ${validationResult.stats.startupsWithoutFounders}`);
      console.log(`   • Industries: ${validationResult.stats.industries.join(', ')}`);
      console.log(`   • Locations: ${validationResult.stats.locations.join(', ')}`);
      console.log(`   • Stages: ${validationResult.stats.stages.join(', ')}`);
    });
  });
});
