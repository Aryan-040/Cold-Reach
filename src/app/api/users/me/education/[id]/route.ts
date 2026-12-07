/**
 * Education Entry API Endpoints
 * 
 * PUT /api/users/me/education/:id - Update an education entry
 * DELETE /api/users/me/education/:id - Remove an education entry
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for education
 * - 1.5: THE system SHALL allow editing of any profile field at any time
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { educationUpdateSchema, type EducationUpdateInput } from "@/lib/validators/profile";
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
 * Education data structure returned by the API
 */
interface EducationEntry {
  id: string;
  institution: string;
  degree: string;
  year: number | null;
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
 * PUT /api/users/me/education/:id
 * 
 * Updates an existing education entry for the authenticated user.
 * Only updates fields that are provided in the request body.
 * 
 * Requirements:
 * - 1.5: Allows editing of education at any time
 * - 9.3: Validates input with Zod schema
 * 
 * @param request - The incoming request with JSON body for partial education update
 * @param params - Route parameters containing the education ID
 * @returns JSON response with updated education entry or error
 */
export const PUT = withAuth(async (req: Request, session, context: unknown) => {
  try {
    const userId = session.user.id;
    const { params } = context as RouteParams;
    const { id } = await params;

    // Verify the education entry exists and belongs to the user
    const existingEducation = await db.orm.public.Education
      .where({ id })
      .first();

    if (!existingEducation) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Education entry not found",
          },
        },
        { status: 404 }
      );
    }

    // Check ownership
    if (existingEducation.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: "You do not have permission to modify this education entry",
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
    const zodResult = educationUpdateSchema.safeParse(body);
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

    const updateData = zodResult.data as EducationUpdateInput;

    // Build update object with only provided fields
    const updateFields: Partial<{
      institution: string;
      degree: string;
      year: number | null;
    }> = {};

    if (updateData.institution !== undefined) {
      updateFields.institution = updateData.institution;
    }
    if (updateData.degree !== undefined) {
      updateFields.degree = updateData.degree;
    }
    if (updateData.year !== undefined) {
      updateFields.year = updateData.year;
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

    // Update the education entry
    await db.orm.public.Education
      .where({ id })
      .update(updateFields);

    // Fetch the updated entry
    const updatedEducation = await db.orm.public.Education
      .where({ id })
      .first();

    if (!updatedEducation) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Failed to retrieve updated education entry",
          },
        },
        { status: 500 }
      );
    }

    const educationEntry: EducationEntry = {
      id: updatedEducation.id,
      institution: updatedEducation.institution,
      degree: updatedEducation.degree,
      year: updatedEducation.year,
    };

    return NextResponse.json<APIResponse<EducationEntry>>(
      {
        success: true,
        data: educationEntry,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating education:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while updating education",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/users/me/education/:id
 * 
 * Removes an education entry for the authenticated user.
 * 
 * Requirements:
 * - 1.5: Allows editing (including deletion) of profile fields
 * 
 * @param _request - The incoming request (not used)
 * @param params - Route parameters containing the education ID
 * @returns JSON response with success status or error
 */
export const DELETE = withAuth(async (_req: Request, session, context: unknown) => {
  try {
    const userId = session.user.id;
    const { params } = context as RouteParams;
    const { id } = await params;

    // Verify the education entry exists and belongs to the user
    const existingEducation = await db.orm.public.Education
      .where({ id })
      .first();

    if (!existingEducation) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Education entry not found",
          },
        },
        { status: 404 }
      );
    }

    // Check ownership
    if (existingEducation.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: "You do not have permission to delete this education entry",
          },
        },
        { status: 403 }
      );
    }

    // Delete the education entry
    await db.orm.public.Education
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
    console.error("Error deleting education:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while deleting education",
        },
      },
      { status: 500 }
    );
  }
});
