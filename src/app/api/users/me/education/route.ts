/**
 * Education API Endpoints
 * 
 * GET /api/users/me/education - List user's education entries
 * POST /api/users/me/education - Add a new education entry
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for education
 * - 1.5: THE system SHALL allow editing of any profile field at any time
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { educationSchema, type EducationInput } from "@/lib/validators/profile";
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
 * Education data structure returned by the API
 */
interface EducationEntry {
  id: string;
  institution: string;
  degree: string;
  year: number | null;
}

/**
 * GET /api/users/me/education
 * 
 * Returns all education entries for the authenticated user.
 * 
 * Requirements:
 * - 1.5: Allows viewing education while logged in
 * 
 * @returns JSON response with array of education entries or error
 */
export const GET = withAuth(async (_req: Request, session) => {
  try {
    const userId = session.user.id;

    // Fetch all education entries for the user
    const education = await db.orm.public.Education
      .where({ userId })
      .all();

    const educationEntries: EducationEntry[] = education.map((edu) => ({
      id: edu.id,
      institution: edu.institution,
      degree: edu.degree,
      year: edu.year,
    }));

    return NextResponse.json<APIResponse<EducationEntry[]>>(
      {
        success: true,
        data: educationEntries,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching education:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching education",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * POST /api/users/me/education
 * 
 * Creates a new education entry for the authenticated user.
 * 
 * Requirements:
 * - 1.2: Provides ability to add education entries
 * - 9.3: Validates input with Zod schema
 * 
 * @param request - The incoming request with JSON body for education data
 * @returns JSON response with created education entry or error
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
    const zodResult = educationSchema.safeParse(body);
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

    const { institution, degree, year } = zodResult.data as EducationInput;

    // Create new education entry
    const newEducation = await db.orm.public.Education.create({
      userId,
      institution,
      degree,
      year: year ?? null,
    });

    const educationEntry: EducationEntry = {
      id: newEducation.id,
      institution: newEducation.institution,
      degree: newEducation.degree,
      year: newEducation.year,
    };

    return NextResponse.json<APIResponse<EducationEntry>>(
      {
        success: true,
        data: educationEntry,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating education:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while creating education",
        },
      },
      { status: 500 }
    );
  }
});
