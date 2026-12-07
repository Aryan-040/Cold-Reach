/**
 * Prisma Seed Script
 * 
 * This script populates the database with Indian startup and founder data
 * from the seed-data/startups.json file.
 * 
 * Requirements Reference: 2.1 - THE system SHALL maintain a database of at least 50 Indian startups
 * 
 * Usage:
 *   npm run db:seed
 *   # or
 *   npx tsx prisma/seed.ts
 * 
 * Note: This script uses Prisma 8's ORM API for database operations.
 */

import 'dotenv/config';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { db } from '../src/prisma/db';

// ESM-compatible __dirname replacement
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Type definitions for seed data
export interface FounderSeedData {
  name: string;
  role: string;
  email: string | null;
  linkedinUrl: string | null;
  bio: string | null;
  education: string; // JSON string
  experience: string; // JSON string
  skills: string; // JSON string
}

export interface StartupSeedData {
  name: string;
  domain: string | null;
  industry: string;
  stage: string;
  location: string;
  foundedYear: number | null;
  website: string | null;
  description: string | null;
  founders: FounderSeedData[];
}

export interface SeedData {
  startups: StartupSeedData[];
}

/**
 * Validation result for seed data
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    totalStartups: number;
    totalFounders: number;
    startupsWithFounders: number;
    startupsWithoutFounders: number;
    industries: string[];
    locations: string[];
    stages: string[];
  };
}

/**
 * Validate seed data format and content
 */
export function validateSeedData(data: SeedData): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const industries = new Set<string>();
  const locations = new Set<string>();
  const stages = new Set<string>();
  
  let totalFounders = 0;
  let startupsWithFounders = 0;
  let startupsWithoutFounders = 0;
  
  // Check if startups array exists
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
  
  // Validate each startup
  data.startups.forEach((startup, index) => {
    const prefix = `Startup[${index}] "${startup.name || 'unnamed'}"`;
    
    // Required fields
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
    
    // Optional fields with type validation
    if (startup.foundedYear !== null && typeof startup.foundedYear !== 'number') {
      errors.push(`${prefix}: Invalid 'foundedYear' type (should be number or null)`);
    }
    if (startup.website !== null && startup.website !== undefined && typeof startup.website !== 'string') {
      errors.push(`${prefix}: Invalid 'website' type (should be string or null)`);
    }
    
    // Validate founders
    if (!startup.founders || !Array.isArray(startup.founders)) {
      errors.push(`${prefix}: Missing or invalid 'founders' array`);
    } else if (startup.founders.length === 0) {
      warnings.push(`${prefix}: Has no founders`);
      startupsWithoutFounders++;
    } else {
      startupsWithFounders++;
      totalFounders += startup.founders.length;
      
      // Validate each founder
      startup.founders.forEach((founder, fIndex) => {
        const fPrefix = `${prefix} -> Founder[${fIndex}] "${founder.name || 'unnamed'}"`;
        
        if (!founder.name || typeof founder.name !== 'string') {
          errors.push(`${fPrefix}: Missing or invalid 'name'`);
        }
        if (!founder.role || typeof founder.role !== 'string') {
          errors.push(`${fPrefix}: Missing or invalid 'role'`);
        }
        
        // Validate JSON string fields can be parsed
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
  
  // Requirement 2.1 check
  if (data.startups.length < 50) {
    warnings.push(`Requirement 2.1: Expected at least 50 startups, found ${data.startups.length}`);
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

/**
 * Load seed data from JSON file
 */
export function loadSeedData(): SeedData {
  const seedFilePath = join(__dirname, '..', 'prisma', 'seed-data', 'startups.json');
  console.log(`📂 Loading seed data from: ${seedFilePath}`);
  
  try {
    const rawData = readFileSync(seedFilePath, 'utf-8');
    const data = JSON.parse(rawData) as SeedData;
    console.log(`✅ Loaded ${data.startups.length} startups from seed file`);
    return data;
  } catch (error) {
    console.error('❌ Failed to load seed data:', error);
    throw error;
  }
}

/**
 * Seed a single startup and its founders
 */
async function seedStartup(startupData: StartupSeedData): Promise<{ startup: boolean; founders: number }> {
  // Check if startup already exists (by name and location)
  const existingStartup = await db.orm.public.Startup
    .where({ name: startupData.name })
    .first();
  
  let startupId: string;
  let startupCreated = false;
  
  if (existingStartup) {
    console.log(`  ⏭️  Startup "${startupData.name}" already exists, skipping...`);
    startupId = existingStartup.id;
  } else {
    // Create new startup
    const startup = await db.orm.public.Startup.insert({
      name: startupData.name,
      domain: startupData.domain,
      industry: startupData.industry,
      stage: startupData.stage,
      location: startupData.location,
      foundedYear: startupData.foundedYear,
      website: startupData.website,
      description: startupData.description,
    });
    
    startupId = startup.id;
    startupCreated = true;
    console.log(`  ✅ Created startup: ${startupData.name}`);
  }
  
  // Seed founders for this startup
  let foundersCreated = 0;
  for (const founderData of startupData.founders) {
    // Check if founder already exists (by name and startupId)
    const existingFounder = await db.orm.public.Founder
      .where({ 
        name: founderData.name,
        startupId: startupId 
      })
      .first();
    
    if (existingFounder) {
      console.log(`    ⏭️  Founder "${founderData.name}" already exists, skipping...`);
      continue;
    }
    
    // Create new founder
    await db.orm.public.Founder.insert({
      startupId: startupId,
      name: founderData.name,
      role: founderData.role,
      email: founderData.email,
      linkedinUrl: founderData.linkedinUrl,
      bio: founderData.bio,
      education: founderData.education,
      experience: founderData.experience,
      skills: founderData.skills,
    });
    
    foundersCreated++;
    console.log(`    ✅ Created founder: ${founderData.name}`);
  }
  
  return { startup: startupCreated, founders: foundersCreated };
}

/**
 * Main seed function
 */
async function main(): Promise<void> {
  console.log('\n🌱 Starting database seed...\n');
  
  // Check database connection
  console.log('📡 Checking database connection...');
  try {
    // Test the connection by querying startups count
    const existingStartups = await db.orm.public.Startup.all();
    console.log(`✅ Database connected! Found ${existingStartups.length} existing startups.\n`);
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    console.log('\n⚠️  Make sure DATABASE_URL is set correctly in your .env file.');
    console.log('   The seed script will exit. Please fix the connection and try again.\n');
    process.exit(1);
  }
  
  // Load seed data
  const seedData = loadSeedData();
  
  // Track statistics
  let totalStartupsCreated = 0;
  let totalFoundersCreated = 0;
  let totalStartupsSkipped = 0;
  
  console.log('\n📝 Seeding startups and founders...\n');
  
  // Seed each startup
  for (const startupData of seedData.startups) {
    try {
      const result = await seedStartup(startupData);
      
      if (result.startup) {
        totalStartupsCreated++;
      } else {
        totalStartupsSkipped++;
      }
      totalFoundersCreated += result.founders;
    } catch (error) {
      console.error(`  ❌ Error seeding startup "${startupData.name}":`, error);
      // Continue with next startup instead of failing completely
    }
  }
  
  // Final summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 Seed Summary:');
  console.log(`   • Startups created: ${totalStartupsCreated}`);
  console.log(`   • Startups skipped (already exist): ${totalStartupsSkipped}`);
  console.log(`   • Founders created: ${totalFoundersCreated}`);
  console.log('='.repeat(50));
  
  // Verify final counts
  const finalStartupCount = await db.orm.public.Startup.all();
  const finalFounderCount = await db.orm.public.Founder.all();
  
  console.log('\n📈 Final Database State:');
  console.log(`   • Total startups in database: ${finalStartupCount.length}`);
  console.log(`   • Total founders in database: ${finalFounderCount.length}`);
  
  if (finalStartupCount.length >= 50) {
    console.log('\n✅ Requirement 2.1 satisfied: Database has 50+ startups!');
  } else {
    console.log(`\n⚠️  Warning: Database has ${finalStartupCount.length} startups (target: 50+)`);
  }
  
  console.log('\n🎉 Seed completed!\n');
}

// Run the seed function
main()
  .catch((error) => {
    console.error('\n❌ Seed failed with error:', error);
    process.exit(1);
  });
