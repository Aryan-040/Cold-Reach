/**
 * Founder Filters API Endpoint
 * 
 * GET /api/founders/filters - Returns available filter options for founder search
 * 
 * Returns:
 * - industries: List of unique industry values
 * - stages: List of unique startup stage values
 * - locations: List of unique location values
 * 
 * Requirements Reference:
 * - 2.5: THE system SHALL allow filtering founders by: industry, company stage, location, and minimum match score
 * - 9.2: THE system SHALL return consistent JSON response format
 */

import { NextResponse } from "next/server";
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
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Filter options response structure
 */
interface FilterOptionsResponse {
  industries: string[];
  stages: string[];
  locations: string[];
}

/**
 * GET /api/founders/filters
 * 
 * Returns the available filter options for the founder search.
 * Extracts unique values from the startup database for:
 * - industries: All unique industry values (e.g., "Fintech", "HealthTech", "EdTech")
 * - stages: All unique stage values (e.g., "seed", "series-a", "series-b", "public")
 * - locations: All unique location values (e.g., "Bangalore", "Mumbai", "Delhi")
 * 
 * This endpoint is public and does not require authentication.
 * 
 * Requirements:
 * - 2.5: Filter founders by industry, company stage, location
 */
export async function GET(): Promise<NextResponse<APIResponse<FilterOptionsResponse>>> {
  try {
    // Fetch all startups to extract unique values
    // In a production system with large datasets, we would use DISTINCT queries
    const startups = await db.orm.public.Startup.all();

    // Extract unique values using Set for deduplication
    const industriesSet = new Set<string>();
    const stagesSet = new Set<string>();
    const locationsSet = new Set<string>();

    for (const startup of startups) {
      if (startup.industry) {
        industriesSet.add(startup.industry);
      }
      if (startup.stage) {
        stagesSet.add(startup.stage);
      }
      if (startup.location) {
        locationsSet.add(startup.location);
      }
    }

    // Convert sets to sorted arrays for consistent ordering
    const industries = Array.from(industriesSet).sort((a, b) => 
      a.toLowerCase().localeCompare(b.toLowerCase())
    );
    const stages = Array.from(stagesSet).sort((a, b) => {
      // Custom sort order for stages (early to late)
      const stageOrder: Record<string, number> = {
        "pre-seed": 1,
        "seed": 2,
        "series-a": 3,
        "series-b": 4,
        "series-c": 5,
        "series-d": 6,
        "series-e": 7,
        "series-f": 8,
        "series-g": 9,
        "series-h": 10,
        "series-i": 11,
        "series-j": 12,
        "series-k": 13,
        "profitable": 14,
        "public": 15,
        "acquired": 16,
      };
      const orderA = stageOrder[a.toLowerCase()] || 100;
      const orderB = stageOrder[b.toLowerCase()] || 100;
      return orderA - orderB;
    });
    const locations = Array.from(locationsSet).sort((a, b) => 
      a.toLowerCase().localeCompare(b.toLowerCase())
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          industries,
          stages,
          locations,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching filter options:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching filter options",
        },
      },
      { status: 500 }
    );
  }
}
