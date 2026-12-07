/**
 * Outreach List API Endpoint
 * 
 * GET /api/outreach - Returns paginated list of user's outreach with sorting
 * 
 * Query Parameters:
 * - page: Page number (default: 1)
 * - pageSize: Items per page (default: 20, max: 100)
 * - sortBy: Field to sort by ('createdAt' | 'sentAt' | 'updatedAt' | 'status', default: 'createdAt')
 * - sortOrder: Sort direction ('asc' | 'desc', default: 'desc')
 * 
 * Requirements Reference:
 * - 5.2: Show each entry with founder name, company, email subject, sent date, and current status
 * - 5.3: Allow sorting outreach entries by date sent, founder name, company name, or status
 * - 6.4: Protect API endpoints with authentication middleware
 * - 7.6: Filter out soft-deleted records (deletedAt: null)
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
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Outreach status type matching the Prisma enum
 */
type OutreachStatus = "DRAFT" | "SENT" | "REPLIED" | "MEETING_SCHEDULED" | "NOT_INTERESTED";

/**
 * Valid sort fields
 */
type SortBy = "createdAt" | "sentAt" | "updatedAt" | "status";

/**
 * Sort order direction
 */
type SortOrder = "asc" | "desc";

/**
 * Outreach list item response type
 * Body is truncated to first 100 characters as per task specification
 */
interface OutreachListItem {
  id: string;
  subject: string;
  body: string; // Truncated to first 100 characters
  status: OutreachStatus;
  createdAt: string;
  sentAt: string | null;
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
 * Pagination metadata
 */
interface PaginationInfo {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Paginated outreach response structure matching the task specification
 */
interface PaginatedOutreachResponse {
  items: OutreachListItem[];
  pagination: PaginationInfo;
}

/**
 * Truncate text to specified length with ellipsis
 */
function truncateBody(body: string, maxLength: number = 100): string {
  if (body.length <= maxLength) {
    return body;
  }
  return body.substring(0, maxLength).trim() + "...";
}

/**
 * Validate sort field parameter
 */
function isValidSortBy(value: string | null): value is SortBy {
  return value !== null && ["createdAt", "sentAt", "updatedAt", "status"].includes(value);
}

/**
 * Validate sort order parameter
 */
function isValidSortOrder(value: string | null): value is SortOrder {
  return value !== null && ["asc", "desc"].includes(value);
}

/**
 * Compare function for sorting outreach records
 */
function createComparator(
  sortBy: SortBy,
  sortOrder: SortOrder
): (
  a: { status: string; createdAt: Date; sentAt: Date | null; updatedAt: Date },
  b: { status: string; createdAt: Date; sentAt: Date | null; updatedAt: Date }
) => number {
  const direction = sortOrder === "asc" ? 1 : -1;

  return (a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case "status":
        comparison = a.status.localeCompare(b.status);
        break;
      case "sentAt":
        // Handle null sentAt - nulls sort to the end
        if (a.sentAt === null && b.sentAt === null) {
          comparison = 0;
        } else if (a.sentAt === null) {
          comparison = 1; // a goes after b
        } else if (b.sentAt === null) {
          comparison = -1; // b goes after a
        } else {
          comparison = a.sentAt.getTime() - b.sentAt.getTime();
        }
        break;
      case "updatedAt":
        comparison = a.updatedAt.getTime() - b.updatedAt.getTime();
        break;
      case "createdAt":
      default:
        comparison = a.createdAt.getTime() - b.createdAt.getTime();
        break;
    }

    return comparison * direction;
  };
}

/**
 * GET /api/outreach
 * 
 * Returns a paginated list of the authenticated user's outreach records.
 * Supports pagination and sorting by various fields.
 * Excludes soft-deleted records (deletedAt: null).
 * 
 * Query Parameters:
 * - page: Page number (default: 1)
 * - pageSize: Items per page (default: 20, max: 100)
 * - sortBy: Field to sort by (default: 'createdAt')
 * - sortOrder: Sort direction (default: 'desc')
 * 
 * Requirements:
 * - 5.2: Show each entry with founder name, company, email subject, sent date, status
 * - 5.3: Allow sorting by date sent, founder name, company name, or status
 * - 6.4: Protected with withAuth middleware
 * - 7.6: Filter out soft-deleted records
 * - 8.3: Pagination (20 items per page default)
 * 
 * @returns JSON response with paginated outreach data or error
 */
export const GET = withAuth(async (req: Request, session) => {
  try {
    const url = new URL(req.url);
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

    // Parse pagination parameters
    const pageParam = url.searchParams.get("page");
    const pageSizeParam = url.searchParams.get("pageSize");
    const sortByParam = url.searchParams.get("sortBy");
    const sortOrderParam = url.searchParams.get("sortOrder");

    // Validate and set defaults for pagination
    const page = Math.max(1, parseInt(pageParam || "1", 10));
    
    // pageSize: default 20, max 100
    let pageSize = parseInt(pageSizeParam || "20", 10);
    if (isNaN(pageSize) || pageSize < 1) {
      pageSize = 20;
    }
    pageSize = Math.min(100, pageSize);

    // Validate sort parameters
    const sortBy: SortBy = isValidSortBy(sortByParam) ? sortByParam : "createdAt";
    const sortOrder: SortOrder = isValidSortOrder(sortOrderParam) ? sortOrderParam : "desc";

    // Fetch all outreach records for the user
    const allOutreach = await db.orm.public.Outreach.all();

    // Filter user's records that are not soft-deleted
    // Requirement 7.6: Filter out soft-deleted records
    const userOutreach = allOutreach.filter(
      (o) => o.userId === userId && o.deletedAt === null
    );

    // Sort the records
    const sortedOutreach = [...userOutreach].sort(createComparator(sortBy, sortOrder));

    // Calculate pagination
    const total = sortedOutreach.length;
    const totalPages = Math.ceil(total / pageSize);
    const offset = (page - 1) * pageSize;

    // Apply pagination (skip/take equivalent)
    const paginatedOutreach = sortedOutreach.slice(offset, offset + pageSize);

    // Fetch all founders and startups for joining
    const allFounders = await db.orm.public.Founder.all();
    const allStartups = await db.orm.public.Startup.all();

    // Create lookup maps for efficient access
    const founderMap = new Map(allFounders.map((f) => [f.id, f]));
    const startupMap = new Map(allStartups.map((s) => [s.id, s]));

    // Transform to response format
    const items: OutreachListItem[] = [];

    for (const outreach of paginatedOutreach) {
      const founder = founderMap.get(outreach.founderId);
      if (!founder) continue; // Skip if founder not found

      const startup = startupMap.get(founder.startupId);
      if (!startup) continue; // Skip if startup not found

      items.push({
        id: outreach.id,
        subject: outreach.subject,
        body: truncateBody(outreach.body, 100),
        status: outreach.status as OutreachStatus,
        createdAt: outreach.createdAt.toISOString(),
        sentAt: outreach.sentAt ? outreach.sentAt.toISOString() : null,
        founder: {
          id: founder.id,
          name: founder.name,
          email: founder.email,
          startup: {
            name: startup.name,
            industry: startup.industry,
          },
        },
      });
    }

    const response: PaginatedOutreachResponse = {
      items,
      pagination: {
        total,
        page,
        pageSize,
        totalPages,
      },
    };

    return NextResponse.json<APIResponse<PaginatedOutreachResponse>>(
      {
        success: true,
        data: response,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching outreach list:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching outreach",
        },
      },
      { status: 500 }
    );
  }
});
