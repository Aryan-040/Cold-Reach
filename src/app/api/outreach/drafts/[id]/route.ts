/**
 * Individual Draft API Endpoint - Single Draft Operations
 * 
 * GET /api/outreach/drafts/:id - Fetch single draft by ID
 * PUT /api/outreach/drafts/:id - Update draft
 * DELETE /api/outreach/drafts/:id - Soft delete draft
 * 
 * Requirements Reference:
 * - 3.4: Display generated email in editable text area (need to fetch/update)
 * - 3.6: Save drafts automatically (need to update drafts)
 * - 7.6: Soft delete for Outreach records (deletedAt timestamp)
 * - 6.4: Protect API endpoints with authentication middleware
 * - 9.2: Consistent JSON response format
 * - 9.3: Request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { z } from "zod";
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
  UNAUTHORIZED: "UNAUTHORIZED",
  NOT_FOUND: "NOT_FOUND",
  FORBIDDEN: "FORBIDDEN",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Draft response type following task specification
 */
interface DraftResponse {
  id: string;
  subject: string;
  body: string;
  status: "DRAFT";
  createdAt: string;
  updatedAt: string;
  founder: {
    id: string;
    name: string;
    email: string | null;
    startup: {
      name: string;
      industry: string;
    };
  };
}

/**
 * Zod schema for updating a draft
 * All fields are optional since it's a partial update
 * Requirement 9.3: Request validation using Zod schemas
 */
const updateDraftSchema = z.object({
  subject: z.string().min(1, "Subject cannot be empty").max(200, "Subject must be 200 characters or less").optional(),
  body: z.string().min(1, "Body cannot be empty").optional(),
  status: z.enum(["DRAFT"]).optional(), // Only allow DRAFT status updates (no sent status change via this endpoint)
});

/**
 * Transform an Outreach record with related data into a DraftResponse
 */
function toDraftResponse(
  outreach: {
    id: string;
    subject: string;
    body: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  },
  founder: {
    id: string;
    name: string;
    email: string | null;
  },
  startup: {
    name: string;
    industry: string;
  }
): DraftResponse {
  return {
    id: outreach.id,
    subject: outreach.subject,
    body: outreach.body,
    status: "DRAFT",
    createdAt: outreach.createdAt.toISOString(),
    updatedAt: outreach.updatedAt.toISOString(),
    founder: {
      id: founder.id,
      name: founder.name,
      email: founder.email,
      startup: {
        name: startup.name,
        industry: startup.industry,
      },
    },
  };
}

/**
 * Extract route params from context
 */
async function getIdFromContext(
  args: unknown[]
): Promise<{ id: string | null; error: NextResponse | null }> {
  const context = args[0] as { params: Promise<{ id: string }> } | undefined;

  if (!context?.params) {
    return {
      id: null,
      error: NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Missing route parameters",
          },
        },
        { status: 400 }
      ),
    };
  }

  const { id } = await context.params;

  if (!id || typeof id !== "string" || id.trim() === "") {
    return {
      id: null,
      error: NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid draft ID",
          },
        },
        { status: 400 }
      ),
    };
  }

  return { id, error: null };
}

/**
 * GET /api/outreach/drafts/:id
 * 
 * Fetch a single draft by ID.
 * Verifies ownership (userId matches session).
 * Includes founder and startup relations.
 * Excludes soft-deleted records.
 * 
 * Requirements:
 * - 3.4: Display generated email in editable text area
 * - 6.4: Protected with withAuth middleware
 * - 7.6: Filter out soft-deleted records
 * 
 * @returns JSON response with draft object or error
 */
export const GET = withAuth(async (_req: Request, session, ...args: unknown[]) => {
  try {
    const userId = session.user.id;

    if (!userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "User ID not found in session",
          },
        },
        { status: 400 }
      );
    }

    // Extract draft ID from route params
    const { id, error } = await getIdFromContext(args);
    if (error) return error;

    // Fetch the draft by ID
    const draft = await db.orm.public.Outreach.where({ id: id! }).first();

    if (!draft) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Check if soft-deleted
    if (draft.deletedAt !== null) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Verify ownership
    if (draft.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: "You do not have permission to access this draft",
          },
        },
        { status: 403 }
      );
    }

    // Only return DRAFT status records via this endpoint
    if (draft.status !== "DRAFT") {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Fetch founder and startup
    const founder = await db.orm.public.Founder.where({ id: draft.founderId }).first();

    if (!founder) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Founder data not found for draft",
          },
        },
        { status: 500 }
      );
    }

    const startup = await db.orm.public.Startup.where({ id: founder.startupId }).first();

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

    const draftResponse = toDraftResponse(
      draft,
      { id: founder.id, name: founder.name, email: founder.email },
      { name: startup.name, industry: startup.industry }
    );

    return NextResponse.json<APIResponse<DraftResponse>>(
      {
        success: true,
        data: draftResponse,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching draft:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching draft",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * PUT /api/outreach/drafts/:id
 * 
 * Update a draft by ID.
 * Only allows updates to DRAFT status records.
 * Verifies ownership (userId matches session).
 * 
 * Request Body (all optional):
 * - subject: Updated email subject
 * - body: Updated email body
 * - status: Status update (only DRAFT allowed)
 * 
 * Requirements:
 * - 3.4: Display generated email in editable text area
 * - 3.6: Save drafts automatically
 * - 6.4: Protected with withAuth middleware
 * - 9.3: Request validation using Zod schemas
 * 
 * @returns JSON response with updated draft object or error
 */
export const PUT = withAuth(async (req: Request, session, ...args: unknown[]) => {
  try {
    const userId = session.user.id;

    if (!userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "User ID not found in session",
          },
        },
        { status: 400 }
      );
    }

    // Extract draft ID from route params
    const { id, error } = await getIdFromContext(args);
    if (error) return error;

    // Parse and validate request body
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

    const validationResult = updateDraftSchema.safeParse(body);

    if (!validationResult.success) {
      const errors = validationResult.error.flatten().fieldErrors;
      const errorDetails: Record<string, string[]> = {};

      for (const [field, messages] of Object.entries(errors)) {
        if (messages) {
          errorDetails[field] = messages;
        }
      }

      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Validation failed",
            details: errorDetails,
          },
        },
        { status: 400 }
      );
    }

    const updateData = validationResult.data;

    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "No fields provided for update",
          },
        },
        { status: 400 }
      );
    }

    // Fetch the existing draft
    const existingDraft = await db.orm.public.Outreach.where({ id: id! }).first();

    if (!existingDraft) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Check if soft-deleted
    if (existingDraft.deletedAt !== null) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Verify ownership
    if (existingDraft.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: "You do not have permission to update this draft",
          },
        },
        { status: 403 }
      );
    }

    // Only allow updates to DRAFT status records
    if (existingDraft.status !== "DRAFT") {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Cannot update a non-draft record. Only drafts can be modified.",
          },
        },
        { status: 400 }
      );
    }

    // Build update object
    const updateFields: Record<string, unknown> = {};
    if (updateData.subject !== undefined) {
      updateFields.subject = updateData.subject;
    }
    if (updateData.body !== undefined) {
      updateFields.body = updateData.body;
    }
    // Status is always DRAFT for this endpoint, so we don't update it

    // Perform the update
    const updatedDraft = await db.orm.public.Outreach
      .where({ id: id! })
      .update(updateFields);

    if (!updatedDraft) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Failed to update draft",
          },
        },
        { status: 500 }
      );
    }

    // Fetch founder and startup for response
    const founder = await db.orm.public.Founder.where({ id: updatedDraft.founderId }).first();

    if (!founder) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Founder data not found for draft",
          },
        },
        { status: 500 }
      );
    }

    const startup = await db.orm.public.Startup.where({ id: founder.startupId }).first();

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

    const draftResponse = toDraftResponse(
      updatedDraft,
      { id: founder.id, name: founder.name, email: founder.email },
      { name: startup.name, industry: startup.industry }
    );

    return NextResponse.json<APIResponse<DraftResponse>>(
      {
        success: true,
        data: draftResponse,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating draft:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while updating draft",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/outreach/drafts/:id
 * 
 * Soft delete a draft by ID.
 * Sets deletedAt timestamp (soft delete per requirement 7.6).
 * Verifies ownership (userId matches session).
 * 
 * Requirements:
 * - 7.6: Soft delete for Outreach records (deletedAt timestamp)
 * - 6.4: Protected with withAuth middleware
 * 
 * @returns 204 No Content on success, or error response
 */
export const DELETE = withAuth(async (_req: Request, session, ...args: unknown[]) => {
  try {
    const userId = session.user.id;

    if (!userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "User ID not found in session",
          },
        },
        { status: 400 }
      );
    }

    // Extract draft ID from route params
    const { id, error } = await getIdFromContext(args);
    if (error) return error;

    // Fetch the existing draft
    const existingDraft = await db.orm.public.Outreach.where({ id: id! }).first();

    if (!existingDraft) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Check if already soft-deleted
    if (existingDraft.deletedAt !== null) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Draft not found",
          },
        },
        { status: 404 }
      );
    }

    // Verify ownership
    if (existingDraft.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: "You do not have permission to delete this draft",
          },
        },
        { status: 403 }
      );
    }

    // Soft delete by setting deletedAt timestamp
    await db.orm.public.Outreach
      .where({ id: id! })
      .update({ deletedAt: new Date() });

    // Return 204 No Content
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting draft:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while deleting draft",
        },
      },
      { status: 500 }
    );
  }
});
