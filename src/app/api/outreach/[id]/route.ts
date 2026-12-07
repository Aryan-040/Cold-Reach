/**
 * Outreach Detail API Endpoint - Single Outreach Record Operations
 * 
 * GET /api/outreach/:id - Get full details of a single outreach record
 * 
 * Requirements Reference:
 * - 5.5: WHEN the user clicks on an outreach entry, THE system SHALL display the full email content,
 *        founder details, and allow marking manual status updates
 * - 6.4: Protect API endpoints with authentication middleware
 * - 7.6: Soft delete for Outreach records (filter out deleted records)
 * - 9.2: Consistent JSON response format
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { db } from "@/lib/db";

/**
 * OutreachStatus type matching the enum in the Prisma schema
 */
type OutreachStatus = "DRAFT" | "SENT" | "REPLIED" | "MEETING_SCHEDULED" | "NOT_INTERESTED";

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
 * Outreach detail response type following task specification
 * Returns FULL email content (not truncated) with complete founder and startup info
 */
interface OutreachDetailResponse {
  id: string;
  subject: string;
  body: string; // FULL content, not truncated
  status: OutreachStatus;
  createdAt: string;
  updatedAt: string;
  sentAt: string | null;
  founder: {
    id: string;
    name: string;
    email: string | null;
    role: string;
    linkedinUrl: string | null;
    startup: {
      id: string;
      name: string;
      industry: string;
      stage: string;
      location: string;
      website: string | null;
    };
  };
}

/**
 * Transform an Outreach record with related data into an OutreachDetailResponse
 */
function toOutreachDetailResponse(
  outreach: {
    id: string;
    subject: string;
    body: string;
    status: OutreachStatus;
    createdAt: Date;
    updatedAt: Date;
    sentAt: Date | null;
  },
  founder: {
    id: string;
    name: string;
    email: string | null;
    role: string;
    linkedinUrl: string | null;
  },
  startup: {
    id: string;
    name: string;
    industry: string;
    stage: string;
    location: string;
    website: string | null;
  }
): OutreachDetailResponse {
  return {
    id: outreach.id,
    subject: outreach.subject,
    body: outreach.body, // Full content, not truncated
    status: outreach.status,
    createdAt: outreach.createdAt.toISOString(),
    updatedAt: outreach.updatedAt.toISOString(),
    sentAt: outreach.sentAt ? outreach.sentAt.toISOString() : null,
    founder: {
      id: founder.id,
      name: founder.name,
      email: founder.email,
      role: founder.role,
      linkedinUrl: founder.linkedinUrl,
      startup: {
        id: startup.id,
        name: startup.name,
        industry: startup.industry,
        stage: startup.stage,
        location: startup.location,
        website: startup.website,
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
            message: "Invalid outreach ID",
          },
        },
        { status: 400 }
      ),
    };
  }

  return { id, error: null };
}

/**
 * GET /api/outreach/:id
 * 
 * Get full details of a single outreach record.
 * Returns FULL email content (not truncated) with complete founder and startup relations.
 * 
 * Authentication: Required (via withAuth middleware)
 * Authorization: User must own the record (userId matches session)
 * 
 * Response Codes:
 * - 200: Success, returns outreach details
 * - 400: Invalid request (missing/invalid ID)
 * - 401: Unauthorized (not authenticated)
 * - 403: Forbidden (user doesn't own the record)
 * - 404: Not found (record doesn't exist or is soft-deleted)
 * - 500: Internal server error
 * 
 * Requirements:
 * - 5.5: Display full email content and founder details
 * - 6.4: Protected with withAuth middleware
 * - 7.6: Filter out soft-deleted records
 * 
 * @returns JSON response with outreach details or error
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

    // Extract outreach ID from route params
    const { id, error } = await getIdFromContext(args);
    if (error) return error;

    // Fetch the outreach record by ID
    const outreach = await db.orm.public.Outreach.where({ id: id! }).first();

    // Check if record exists
    if (!outreach) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Outreach record not found",
          },
        },
        { status: 404 }
      );
    }

    // Check if soft-deleted (Requirement 7.6)
    if (outreach.deletedAt !== null) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Outreach record not found",
          },
        },
        { status: 404 }
      );
    }

    // Verify ownership - user must own the record
    if (outreach.userId !== userId) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: "You do not have permission to access this outreach record",
          },
        },
        { status: 403 }
      );
    }

    // Fetch founder details
    const founder = await db.orm.public.Founder.where({ id: outreach.founderId }).first();

    if (!founder) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Founder data not found for outreach record",
          },
        },
        { status: 500 }
      );
    }

    // Fetch startup details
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

    // Transform to response format with FULL content
    const outreachDetailResponse = toOutreachDetailResponse(
      {
        id: outreach.id,
        subject: outreach.subject,
        body: outreach.body, // Full body content
        status: outreach.status as OutreachStatus,
        createdAt: outreach.createdAt,
        updatedAt: outreach.updatedAt,
        sentAt: outreach.sentAt,
      },
      {
        id: founder.id,
        name: founder.name,
        email: founder.email,
        role: founder.role,
        linkedinUrl: founder.linkedinUrl,
      },
      {
        id: startup.id,
        name: startup.name,
        industry: startup.industry,
        stage: startup.stage,
        location: startup.location,
        website: startup.website,
      }
    );

    return NextResponse.json<APIResponse<OutreachDetailResponse>>(
      {
        success: true,
        data: outreachDetailResponse,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching outreach details:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching outreach details",
        },
      },
      { status: 500 }
    );
  }
});
