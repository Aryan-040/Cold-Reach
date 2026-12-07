/**
 * Founders List API Endpoint
 * 
 * GET /api/founders - Returns paginated list of founders with startup info
 * 
 * Query Parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20, max: 100)
 * - industry: Filter by startup industry
 * - stage: Filter by startup stage
 * - location: Filter by startup location
 * - search: Search by founder name or company name
 * - minScore: Filter by minimum match score (for future use with matching algorithm)
 * 
 * Requirements Reference:
 * - 2.4: Display founder detail view showing full background
 * - 2.5: Filter founders by industry, stage, location, min score
 * - 2.6: Search founders by name or company name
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
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Founder data structure for list endpoint (summarized)
 * Returns JSON strings for education/experience/skills as stored in DB
 * Client should parse these for display
 */
interface FounderListItem {
  id: string;
  name: string;
  email: string | null;
  linkedinUrl: string | null;
  role: string;
  bio: string | null;
  startup: {
    id: string;
    name: string;
    industry: string;
    stage: string;
    location: string;
  };
  // Keep as JSON strings for list view (parsed on detail view)
  skills: string | null;
}

/**
 * Paginated response structure matching the task specification
 */
interface PaginatedFoundersResponse {
  founders: FounderListItem[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * GET /api/founders
 * 
 * Returns a paginated list of founders with their startup information.
 * Supports filtering by industry, stage, location, search, and minimum score.
 * Protected by authentication middleware.
 * 
 * Requirements:
 * - 2.4: Display founder info with startup details
 * - 2.5: Filter by industry, stage, location, min score
 * - 2.6: Search by name or company name
 * - 6.4: Protected with withAuth middleware
 * - 8.3: Pagination (20 items per page default)
 * 
 * @returns JSON response with paginated founders data or error
 */
export const GET = withAuth(async (req: Request) => {
  try {
    const url = new URL(req.url);
    
    // Parse query parameters with defaults
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20", 10)));
    const industry = url.searchParams.get("industry")?.trim() || null;
    const stage = url.searchParams.get("stage")?.trim() || null;
    const location = url.searchParams.get("location")?.trim() || null;
    const search = url.searchParams.get("search")?.toLowerCase().trim() || null;
    const minScoreParam = url.searchParams.get("minScore");
    const minScore = minScoreParam ? parseInt(minScoreParam, 10) : null;

    // Validate minScore if provided
    if (minScore !== null && (isNaN(minScore) || minScore < 0 || minScore > 100)) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "minScore must be a number between 0 and 100",
          },
        },
        { status: 400 }
      );
    }

    // Fetch all startups for filtering and joining
    const allStartups = await db.orm.public.Startup.all();
    
    // Create lookup map for efficient startup access
    const startupMap = new Map(allStartups.map(s => [s.id, s]));

    // Apply startup-level filters first
    let filteredStartupIds: Set<string> | null = null;
    
    if (industry || stage || location) {
      const matchingStartups = allStartups.filter(s => {
        if (industry && s.industry.toLowerCase() !== industry.toLowerCase()) {
          return false;
        }
        if (stage && s.stage.toLowerCase() !== stage.toLowerCase()) {
          return false;
        }
        if (location && !s.location.toLowerCase().includes(location.toLowerCase())) {
          return false;
        }
        return true;
      });
      filteredStartupIds = new Set(matchingStartups.map(s => s.id));
    }

    // Fetch all founders
    const allFounders = await db.orm.public.Founder.all();

    // Filter founders based on startup filters and search
    let founders = allFounders.filter(f => {
      // Filter by matching startup IDs
      if (filteredStartupIds !== null && !filteredStartupIds.has(f.startupId)) {
        return false;
      }

      // Ensure startup exists
      if (!startupMap.has(f.startupId)) {
        return false;
      }

      return true;
    });

    // Apply search filter on founder name or company name
    // Requirement 2.6: Search by name or company name
    if (search && search.length >= 1) {
      founders = founders.filter(f => {
        const founderNameMatch = f.name.toLowerCase().includes(search);
        const startup = startupMap.get(f.startupId);
        const companyNameMatch = startup && startup.name.toLowerCase().includes(search);
        return founderNameMatch || companyNameMatch;
      });
    }

    // Note: minScore filtering will be implemented when matching algorithm is ready (Task 31)
    // For now, we'll skip minScore filtering as match scores aren't calculated yet

    // Transform founders to list items
    const founderItems: FounderListItem[] = founders.map(f => {
      const startup = startupMap.get(f.startupId)!;
      
      return {
        id: f.id,
        name: f.name,
        email: f.email,
        linkedinUrl: f.linkedinUrl,
        role: f.role,
        bio: f.bio,
        startup: {
          id: startup.id,
          name: startup.name,
          industry: startup.industry,
          stage: startup.stage,
          location: startup.location,
        },
        skills: f.skills,
      };
    });

    // Calculate pagination
    const total = founderItems.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    
    // Apply pagination
    const paginatedFounders = founderItems.slice(offset, offset + limit);

    const response: PaginatedFoundersResponse = {
      founders: paginatedFounders,
      total,
      page,
      totalPages,
    };

    return NextResponse.json<APIResponse<PaginatedFoundersResponse>>(
      {
        success: true,
        data: response,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching founders:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching founders",
        },
      },
      { status: 500 }
    );
  }
});
