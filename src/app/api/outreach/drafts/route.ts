/**
 * Draft Management API - List and Create Endpoints
 * 
 * GET /api/outreach/drafts - Returns all drafts for authenticated user
 * POST /api/outreach/drafts - Creates a new draft
 * 
 * Requirements Reference:
 * - 3.4: Display generated email in editable text area
 * - 3.6: Save drafts automatically
 * - 7.6: Soft delete for Outreach records (filter out deleted records)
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
  NOT_FOUND: "NOT_FOUND",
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
 * Zod schema for creating a new draft
 * Requirement 9.3: Request validation using Zod schemas
 */
const createDraftSchema = z.object({
  founderId: z.string().min(1, "Founder ID is required"),
  subject: z.string().min(1, "Subject is required").max(200, "Subject must be 200 characters or less"),
  body: z.string().min(1, "Body is required"),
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
 * GET /api/outreach/drafts
 * 
 * Returns all drafts for the authenticated user.
 * Optionally filter by founderId via query parameter.
 * Excludes soft-deleted records (deletedAt: null).
 * 
 * Query Parameters:
 * - founderId: (optional) Filter drafts for a specific founder
 * 
 * Requirements:
 * - 3.4: Display generated email in editable text area (need to retrieve drafts)
 * - 3.6: Save drafts (need to list saved drafts)
 * - 6.4: Protected with withAuth middleware
 * - 7.6: Filter out soft-deleted records
 * 
 * @returns JSON response with array of draft objects or error
 */
export const GET = withAuth(async (req: Request, session) => {
  try {
    const url = new URL(req.url);
    const founderId = url.searchParams.get("founderId")?.trim() || null;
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

    // Fetch all drafts for the user (DRAFT status, not deleted)
    const allOutreach = await db.orm.public.Outreach.all();
    
    // Filter drafts for the current user with DRAFT status and not deleted
    let drafts = allOutreach.filter(
      (o) =>
        o.userId === userId &&
        o.status === "DRAFT" &&
        o.deletedAt === null
    );

    // Apply founderId filter if provided
    if (founderId) {
      drafts = drafts.filter((o) => o.founderId === founderId);
    }

    // Fetch all founders and startups for joining
    const allFounders = await db.orm.public.Founder.all();
    const allStartups = await db.orm.public.Startup.all();

    // Create lookup maps
    const founderMap = new Map(allFounders.map((f) => [f.id, f]));
    const startupMap = new Map(allStartups.map((s) => [s.id, s]));

    // Transform to response format
    const draftResponses: DraftResponse[] = [];

    for (const draft of drafts) {
      const founder = founderMap.get(draft.founderId);
      if (!founder) continue; // Skip if founder not found

      const startup = startupMap.get(founder.startupId);
      if (!startup) continue; // Skip if startup not found

      draftResponses.push(
        toDraftResponse(
          draft,
          { id: founder.id, name: founder.name, email: founder.email },
          { name: startup.name, industry: startup.industry }
        )
      );
    }

    // Sort by updatedAt descending (most recent first)
    draftResponses.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    return NextResponse.json<APIResponse<DraftResponse[]>>(
      {
        success: true,
        data: draftResponses,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching drafts:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching drafts",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * POST /api/outreach/drafts
 * 
 * Creates a new draft for the authenticated user.
 * Creates an Outreach record with status=DRAFT.
 * 
 * Request Body:
 * - founderId: ID of the founder to contact
 * - subject: Email subject line
 * - body: Email body content
 * 
 * Requirements:
 * - 3.4: Display generated email in editable text area
 * - 3.6: Save drafts automatically
 * - 6.4: Protected with withAuth middleware
 * - 9.3: Request validation using Zod schemas
 * 
 * @returns JSON response with created draft object or error
 */
export const POST = withAuth(async (req: Request, session) => {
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

    const validationResult = createDraftSchema.safeParse(body);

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

    const { founderId, subject, body: emailBody } = validationResult.data;

    // Verify founder exists
    const founder = await db.orm.public.Founder.where({ id: founderId }).first();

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

    // Fetch startup for the founder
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

    // Create the draft record
    const draft = await db.orm.public.Outreach.create({
      userId,
      founderId,
      subject,
      body: emailBody,
      status: "DRAFT",
    });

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
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating draft:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while creating draft",
        },
      },
      { status: 500 }
    );
  }
});
