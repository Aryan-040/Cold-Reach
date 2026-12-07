/**
 * Work Experience API Endpoints
 * 
 * GET /api/users/me/experience - List user's work experience entries
 * POST /api/users/me/experience - Add a new work experience entry
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for work experience
 * - 1.5: THE system SHALL allow editing of any profile field at any time
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { workExperienceSchema, type WorkExperienceInput } from "@/lib/validators/profile";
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
 * Work experience data structure returned by the API
 */
interface WorkExperienceEntry {
  id: string;
  company: string;
  role: string;
  duration: string | null;
  industry: string | null;
}

/**
 * GET /api/users/me/experience
 * 
 * Returns all work experience entries for the authenticated user.
 * 
 * Requirements:
 * - 1.5: Allows viewing work experience while logged in
 * 
 * @returns JSON response with array of work experience entries or error
 */
export const GET = withAuth(async (_req: Request, session) => {
  try {
    const userId = session.user.id;

    // Fetch all work experience entries for the user
    const experience = await db.orm.public.WorkExperience
      .where({ userId })
      .all();

    const experienceEntries: WorkExperienceEntry[] = experience.map((exp) => ({
      id: exp.id,
      company: exp.company,
      role: exp.role,
      duration: exp.duration,
      industry: exp.industry,
    }));

    return NextResponse.json<APIResponse<WorkExperienceEntry[]>>(
      {
        success: true,
        data: experienceEntries,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching work experience:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching work experience",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * POST /api/users/me/experience
 * 
 * Creates a new work experience entry for the authenticated user.
 * 
 * Requirements:
 * - 1.2: Provides ability to add work experience entries
 * - 9.3: Validates input with Zod schema
 * 
 * @param request - The incoming request with JSON body for work experience data
 * @returns JSON response with created work experience entry or error
 */
export const POST = withAuth(async (req: Request, session) => {
  try {
    const userId = session.user.id;

    // Parse request body
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid JSON in request body",
          },
        },
        { status: 400 }
      );
    }

    // Validate input using Zod schema
    const zodResult = workExperienceSchema.safeParse(body);
    if (!zodResult.success) {
      const details: Record<string, string[]> = {};
      zodResult.error.issues.forEach((issue) => {
        const field = issue.path.join(".");
        if (!details[field]) {
          details[field] = [];
        }
        details[field].push(issue.message);
      });

      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid input data",
            details,
          },
        },
        { status: 400 }
      );
    }

    const { company, role, duration, industry } = zodResult.data as WorkExperienceInput;

    // Create new work experience entry
    const newExperience = await db.orm.public.WorkExperience.create({
      userId,
      company,
      role,
      duration: duration ?? null,
      industry: industry ?? null,
    });

    const experienceEntry: WorkExperienceEntry = {
      id: newExperience.id,
      company: newExperience.company,
      role: newExperience.role,
      duration: newExperience.duration,
      industry: newExperience.industry,
    };

    return NextResponse.json<APIResponse<WorkExperienceEntry>>(
      {
        success: true,
        data: experienceEntry,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating work experience:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while creating work experience",
        },
      },
      { status: 500 }
    );
  }
});
