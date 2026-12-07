/**
 * Individual Founder API Endpoint
 * 
 * GET /api/founders/:id - Returns single founder with full details
 * 
 * Requirements Reference:
 * - 2.4: WHEN a user clicks on a founder entry, THE system SHALL display a detailed
 *        profile view showing: full founder background, company details, all identified
 *        commonalities with explanations, and a "Generate Email" action
 * - 6.4: Protect API endpoints with authentication middleware
 * - 9.2: Consistent JSON response format
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { db } from "@/lib/db";

/**
 * API Response type following the design document format
 */
interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/**
 * Error codes as defined in the design document
 */
const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Parsed education entry from founder's JSON
 */
interface FounderEducation {
  institution: string;
  degree: string;
  year?: number | null;
}

/**
 * Parsed experience entry from founder's JSON
 */
interface FounderExperience {
  company: string;
  role: string;
  duration?: string | null;
}

/**
 * Complete founder data structure for detail view
 * Includes parsed JSON fields as proper objects
 */
interface FounderDetail {
  id: string;
  name: string;
  email: string | null;
  linkedinUrl: string | null;
  role: string;
  bio: string | null;
  // Parsed from JSON strings to proper objects
  education: FounderEducation[];
  experience: FounderExperience[];
  skills: string[];
  // Related startup information
  startup: {
    id: string;
    name: string;
    domain: string | null;
    industry: string;
    stage: string;
    location: string;
    foundedYear: number | null;
    website: string | null;
    description: string | null;
  };
}

/**
 * Safely parse JSON string to array
 * Returns empty array if parsing fails or value is null/undefined
 */
function safeParseJsonArray<T>(jsonString: string | null | undefined): T[] {
  if (!jsonString) return [];
  try {
    const parsed = JSON.parse(jsonString);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Validate and normalize education entries
 * Ensures each entry has required fields with proper types
 */
function normalizeEducation(entries: unknown[]): FounderEducation[] {
  return entries
    .filter((entry): entry is Record<string, unknown> => 
      typeof entry === 'object' && entry !== null
    )
    .map(entry => ({
      institution: String(entry.institution || ''),
      degree: String(entry.degree || ''),
      year: typeof entry.year === 'number' ? entry.year : null,
    }))
    .filter(e => e.institution || e.degree); // Filter out empty entries
}

/**
 * Validate and normalize experience entries
 * Ensures each entry has required fields with proper types
 */
function normalizeExperience(entries: unknown[]): FounderExperience[] {
  return entries
    .filter((entry): entry is Record<string, unknown> => 
      typeof entry === 'object' && entry !== null
    )
    .map(entry => ({
      company: String(entry.company || ''),
      role: String(entry.role || ''),
      duration: typeof entry.duration === 'string' ? entry.duration : null,
    }))
    .filter(e => e.company || e.role); // Filter out empty entries
}

/**
 * Validate and normalize skills array
 * Ensures each skill is a non-empty string
 */
function normalizeSkills(skills: unknown[]): string[] {
  return skills
    .filter((skill): skill is string => typeof skill === 'string')
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

/**
 * GET /api/founders/:id
 * 
 * Returns a single founder with their complete profile information
 * including parsed education, experience, and skills arrays.
 * Protected by authentication middleware.
 * 
 * Requirements:
 * - 2.4: Display detailed profile view with full founder background and company details
 * - 6.4: Protected with withAuth middleware
 * 
 * @returns JSON response with founder details or error
 */
export const GET = withAuth(async (
  _req: Request,
  _session,
  ...args: unknown[]
) => {
  try {
    // Get the founder ID from the route params
    // Next.js App Router passes context as the third argument via withAuth wrapper
    const context = args[0] as { params: Promise<{ id: string }> } | undefined;
    
    if (!context?.params) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Missing route parameters",
          },
        },
        { status: 400 }
      );
    }
    
    const { id } = await context.params;

    // Validate ID parameter
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid founder ID",
          },
        },
        { status: 400 }
      );
    }

    // Fetch the founder by ID
    const founder = await db.orm.public.Founder
      .where({ id })
      .first();

    if (!founder) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Founder not found",
          },
        },
        { status: 404 }
      );
    }

    // Fetch the associated startup
    const startup = await db.orm.public.Startup
      .where({ id: founder.startupId })
      .first();

    if (!startup) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Startup data not found for founder",
          },
        },
        { status: 500 }
      );
    }

    // Parse JSON fields to proper objects
    const rawEducation = safeParseJsonArray<unknown>(founder.education);
    const rawExperience = safeParseJsonArray<unknown>(founder.experience);
    const rawSkills = safeParseJsonArray<unknown>(founder.skills);

    // Normalize and validate parsed data
    const education = normalizeEducation(rawEducation);
    const experience = normalizeExperience(rawExperience);
    const skills = normalizeSkills(rawSkills);

    // Construct the detailed founder response
    const founderDetail: FounderDetail = {
      id: founder.id,
      name: founder.name,
      email: founder.email,
      linkedinUrl: founder.linkedinUrl,
      role: founder.role,
      bio: founder.bio,
      education,
      experience,
      skills,
      startup: {
        id: startup.id,
        name: startup.name,
        domain: startup.domain,
        industry: startup.industry,
        stage: startup.stage,
        location: startup.location,
        foundedYear: startup.foundedYear,
        website: startup.website,
        description: startup.description,
      },
    };

    return NextResponse.json<APIResponse<FounderDetail>>(
      {
        success: true,
        data: founderDetail,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching founder:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching founder details",
        },
      },
      { status: 500 }
    );
  }
});
