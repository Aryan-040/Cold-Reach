/**
 * Outreach Status Update API Endpoint
 *
 * PATCH /api/outreach/:id/status - Update outreach status manually
 *
 * Requirements Reference:
 * - 5.5: Allow marking manual status updates (replied, meeting scheduled, not interested)
 * - 6.4: THE system SHALL protect all API endpoints with authentication middleware
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, type AuthenticatedHandler } from "@/lib/auth-utils";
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
  INVALID_STATUS_TRANSITION: "INVALID_STATUS_TRANSITION",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Valid outreach statuses that can be set manually
 * From design.md state machine: SENT -> REPLIED | MEETING_SCHEDULED | NOT_INTERESTED
 */
const MANUAL_STATUSES = ["REPLIED", "MEETING_SCHEDULED", "NOT_INTERESTED"] as const;
type ManualStatus = (typeof MANUAL_STATUSES)[number];

/**
 * Zod schema for status update request
 * Requirement 9.3: Request validation using Zod schemas
 */
const updateStatusSchema = z.object({
  status: z.enum(MANUAL_STATUSES, {
    message: "Status must be one of: REPLIED, MEETING_SCHEDULED, NOT_INTERESTED",
  }),
  note: z.string().max(500, "Note must be 500 characters or less").optional(),
});

type UpdateStatusRequest = z.infer<typeof updateStatusSchema>;

/**
 * Response data for status update
 */
interface StatusUpdateResponse {
  id: string;
  previousStatus: string;
  newStatus: string;
  updatedAt: string;
}

/**
 * Status State Machine (from design.md):
 * - DRAFT -> (send) -> SENT
 * - SENT -> REPLIED | MEETING_SCHEDULED | NOT_INTERESTED
 * - Cannot change status of DRAFT records (must send first)
 * - Cannot go backwards (e.g., REPLIED -> SENT is invalid)
 * 
 * Valid transitions for manual updates:
 * - From SENT: Can transition to REPLIED, MEETING_SCHEDULED, NOT_INTERESTED
 * - From terminal states (REPLIED, MEETING_SCHEDULED, NOT_INTERESTED): No transitions allowed
 */
const VALID_TRANSITIONS: Record<string, ManualStatus[]> = {
  SENT: ["REPLIED", "MEETING_SCHEDULED", "NOT_INTERESTED"],
  // Terminal states - no further transitions allowed
  REPLIED: [],
  MEETING_SCHEDULED: [],
  NOT_INTERESTED: [],
  // DRAFT cannot be manually transitioned - must send first
  DRAFT: [],
};

/**
 * Check if a status transition is valid
 */
function isValidTransition(fromStatus: string, toStatus: ManualStatus): boolean {
  const allowedTransitions = VALID_TRANSITIONS[fromStatus];
  if (!allowedTransitions) {
    return false;
  }
  return allowedTransitions.includes(toStatus);
}

/**
 * Get a human-readable error message for invalid transitions
 */
function getTransitionErrorMessage(fromStatus: string, toStatus: ManualStatus): string {
  if (fromStatus === "DRAFT") {
    return "Cannot update status of a draft. The email must be sent first.";
  }
  if (fromStatus === toStatus) {
    return `Outreach is already marked as ${toStatus}.`;
  }
  if (VALID_TRANSITIONS[fromStatus]?.length === 0) {
    return `Cannot change status from ${fromStatus}. This is a terminal state.`;
  }
  return `Invalid status transition from ${fromStatus} to ${toStatus}. Allowed transitions from ${fromStatus}: ${VALID_TRANSITIONS[fromStatus]?.join(", ") || "none"}.`;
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
 * PATCH /api/outreach/:id/status
 *
 * Updates the status of an outreach record manually.
 * Only allows transitions from SENT to: REPLIED, MEETING_SCHEDULED, NOT_INTERESTED
 *
 * Request Body:
 * - status: 'REPLIED' | 'MEETING_SCHEDULED' | 'NOT_INTERESTED' (required)
 * - note: string (optional) - Note about the status change
 *
 * Response (success):
 * - id: string
 * - previousStatus: OutreachStatus
 * - newStatus: OutreachStatus
 * - updatedAt: string (ISO timestamp)
 *
 * Requirements:
 * - 5.5: Manual status updates
 * - 6.4: Authentication required
 * - 9.2, 9.3: Response format and validation
 *
 * @returns JSON response with updated status details or error
 */
const handler: AuthenticatedHandler = async (req, session, ...args: unknown[]) => {
  try {
    const userId = session.user.id;

    // Extract outreach ID from route params
    const { id: outreachId, error } = await getIdFromContext(args);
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

    const zodResult = updateStatusSchema.safeParse(body);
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
            message: "Invalid request data",
            details,
          },
        },
        { status: 400 }
      );
    }

    const { status: newStatus } = zodResult.data as UpdateStatusRequest;

    // Fetch the outreach record
    const outreach = await db.orm.public.Outreach.where({ id: outreachId! }).first();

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

    // Verify ownership
    if (outreach.userId !== userId) {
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

    // Check if soft deleted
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

    const previousStatus = outreach.status;

    // Validate the status transition
    if (!isValidTransition(previousStatus, newStatus)) {
      const errorMessage = getTransitionErrorMessage(previousStatus, newStatus);
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INVALID_STATUS_TRANSITION,
            message: errorMessage,
          },
        },
        { status: 400 }
      );
    }

    // Update the outreach status
    const updatedOutreach = await db.orm.public.Outreach
      .where({ id: outreachId! })
      .update({
        status: newStatus,
      });

    if (!updatedOutreach) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Failed to update outreach status",
          },
        },
        { status: 500 }
      );
    }

    // Build success response
    const responseData: StatusUpdateResponse = {
      id: outreachId!,
      previousStatus: previousStatus,
      newStatus: newStatus,
      updatedAt: updatedOutreach.updatedAt.toISOString(),
    };

    return NextResponse.json<APIResponse<StatusUpdateResponse>>(
      {
        success: true,
        data: responseData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating outreach status:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while updating the status",
        },
      },
      { status: 500 }
    );
  }
};

export const PATCH = withAuth(handler);
