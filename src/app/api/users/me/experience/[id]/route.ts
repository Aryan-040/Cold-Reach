/**
 * Work Experience Entry API Endpoints
 * 
 * PUT /api/users/me/experience/:id - Update a work experience entry
 * DELETE /api/users/me/experience/:id - Remove a work experience entry
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for work experience
 * - 1.5: THE system SHALL allow editing of any profile field at any time
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { workExperienceUpdateSchema, type WorkExperienceUpdateInput } from "@/lib/validators/profile";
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
  FORBIDDEN: "FORBIDDEN",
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
 * Route params type
 */
interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * PUT /api/users/me/experience/:id
 * 
 * Updates an existing work experience entry for the authenticated user.
 * Only updates fields that are provided in the request body.
 * 
 * Requirements:
 * - 1.5: Allows editing of work experience at any time
 * - 9.3: Validates input with Zod schema
 * 
 * @param request - The incoming request with JSON body for partial work experience update
 * @param params - Route parameters containing the experience ID
 * @returns JSON response with updated work experience entry or error
 */
export const PUT = withAuth(async (req: Request, session, context: unknown) => {
  try {
    const userId = session.user.id;
    const { params } = context as RouteParams;
    const { id } = await params;

    // Verify the work experience entry exists and belongs to the user
    const existingExperience = await db.orm.public.WorkExperience
      .where({ id })
      .first();

    if (!existingExperience) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Work experience entry not found",
          },
        },
        { status: 404 }
      );
    }

    // Check ownership
    if (existingExperience.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: "You do not have permission to modify this work experience entry",
          },
        },
        { status: 403 }
      );
    }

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
    const zodResult = workExperienceUpdateSchema.safeParse(body);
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

    const updateData = zodResult.data as WorkExperienceUpdateInput;

    // Build update object with only provided fields
    const updateFields: Partial<{
      company: string;
      role: string;
      duration: string | null;
      industry: string | null;
    }> = {};

    if (updateData.company !== undefined) {
      updateFields.company = updateData.company;
    }
    if (updateData.role !== undefined) {
      updateFields.role = updateData.role;
    }
    if (updateData.duration !== undefined) {
      updateFields.duration = updateData.duration;
    }
    if (updateData.industry !== undefined) {
      updateFields.industry = updateData.industry;
    }

    // Only update if there are fields to update
    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "No valid fields provided for update",
          },
        },
        { status: 400 }
      );
    }

    // Update the work experience entry
    await db.orm.public.WorkExperience
      .where({ id })
      .update(updateFields);

    // Fetch the updated entry
    const updatedExperience = await db.orm.public.WorkExperience
      .where({ id })
      .first();

    if (!updatedExperience) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Failed to retrieve updated work experience entry",
          },
        },
        { status: 500 }
      );
    }

    const experienceEntry: WorkExperienceEntry = {
      id: updatedExperience.id,
      company: updatedExperience.company,
      role: updatedExperience.role,
      duration: updatedExperience.duration,
      industry: updatedExperience.industry,
    };

    return NextResponse.json<APIResponse<WorkExperienceEntry>>(
      {
        success: true,
        data: experienceEntry,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating work experience:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while updating work experience",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/users/me/experience/:id
 * 
 * Removes a work experience entry for the authenticated user.
 * 
 * Requirements:
 * - 1.5: Allows editing (including deletion) of profile fields
 * 
 * @param _request - The incoming request (not used)
 * @param params - Route parameters containing the experience ID
 * @returns JSON response with success status or error
 */
export const DELETE = withAuth(async (_req: Request, session, context: unknown) => {
  try {
    const userId = session.user.id;
    const { params } = context as RouteParams;
    const { id } = await params;

    // Verify the work experience entry exists and belongs to the user
    const existingExperience = await db.orm.public.WorkExperience
      .where({ id })
      .first();

    if (!existingExperience) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Work experience entry not found",
          },
        },
        { status: 404 }
      );
    }

    // Check ownership
    if (existingExperience.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: "You do not have permission to delete this work experience entry",
          },
        },
        { status: 403 }
      );
    }

    // Delete the work experience entry
    await db.orm.public.WorkExperience
      .where({ id })
      .delete();

    return NextResponse.json<APIResponse<{ deleted: boolean }>>(
      {
        success: true,
        data: { deleted: true },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting work experience:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while deleting work experience",
        },
      },
      { status: 500 }
    );
  }
});
