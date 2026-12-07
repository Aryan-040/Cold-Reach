/**
 * CSV Export API Endpoint for Outreach History
 * 
 * GET /api/outreach/export - Download user's outreach history as CSV
 * 
 * Query Parameters (optional filters):
 * - status: Filter by status (can be single or comma-separated values)
 * - startDate: ISO date string (filter records created on or after this date)
 * - endDate: ISO date string (filter records created on or before this date)
 * 
 * Requirements Reference:
 * - 5.6: THE system SHALL provide CSV export of outreach history with all fields
 * - 6.4: Protect API endpoints with authentication middleware
 * - 7.6: Filter out soft-deleted records (deletedAt: null)
 * - 9.2: Consistent JSON response format (for errors)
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
 * Valid outreach statuses for filtering
 */
const VALID_STATUSES: OutreachStatus[] = [
  "DRAFT",
  "SENT",
  "REPLIED",
  "MEETING_SCHEDULED",
  "NOT_INTERESTED",
];

/**
 * Check if a string is a valid OutreachStatus
 */
function isValidStatus(value: string): value is OutreachStatus {
  return VALID_STATUSES.includes(value as OutreachStatus);
}

/**
 * Escape a CSV field value
 * 
 * Rules for CSV escaping:
 * - If the value contains a comma, newline, carriage return, or double quote, wrap it in double quotes
 * - Double quotes within the value are escaped by doubling them
 * - Null/undefined values become empty strings
 * 
 * @param value - The field value to escape
 * @returns The properly escaped CSV field
 */
function escapeCSVField(value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }

  // Convert to string in case it's not already
  const stringValue = String(value);

  // Escape double quotes by doubling them
  const escaped = stringValue.replace(/"/g, '""');

  // If the value contains comma, newline, carriage return, or double quote, wrap in quotes
  if (/[,"\n\r]/.test(stringValue)) {
    return `"${escaped}"`;
  }

  return escaped;
}

/**
 * Format a date to YYYY-MM-DD format
 * 
 * @param date - Date object or null
 * @returns Formatted date string or empty string if null
 */
function formatDate(date: Date | null | undefined): string {
  if (!date) {
    return "";
  }
  return date.toISOString().split("T")[0];
}

/**
 * Format a date to full ISO string
 * 
 * @param date - Date object or null
 * @returns ISO date string or empty string if null
 */
function formatDateTime(date: Date | null | undefined): string {
  if (!date) {
    return "";
  }
  return date.toISOString();
}

/**
 * Generate a filename for the CSV export with current date
 * 
 * @returns Filename string like "outreach-export-2024-01-15.csv"
 */
function generateFilename(): string {
  const today = new Date().toISOString().split("T")[0];
  return `outreach-export-${today}.csv`;
}

/**
 * Parse status query parameter which can be single or multiple values
 * 
 * @param statusParam - The status query parameter (can be comma-separated)
 * @returns Array of valid status values or null if none specified
 */
function parseStatusFilter(statusParam: string | null): OutreachStatus[] | null {
  if (!statusParam) {
    return null;
  }

  // Split by comma and filter to only valid statuses
  const statuses = statusParam
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(isValidStatus);

  return statuses.length > 0 ? statuses : null;
}

/**
 * Parse a date string from query parameter
 * 
 * @param dateParam - The date query parameter (ISO format expected)
 * @returns Date object or null if invalid/empty
 */
function parseDateFilter(dateParam: string | null): Date | null {
  if (!dateParam) {
    return null;
  }

  const date = new Date(dateParam);
  if (isNaN(date.getTime())) {
    return null;
  }

  return date;
}

/**
 * CSV column headers
 */
const CSV_HEADERS = [
  "Date",
  "Status",
  "Founder Name",
  "Founder Email",
  "Company",
  "Industry",
  "Subject",
  "Sent At",
];

/**
 * GET /api/outreach/export
 * 
 * Exports the authenticated user's outreach history as a CSV file.
 * Supports optional filtering by status and date range.
 * 
 * Query Parameters:
 * - status: Filter by outreach status (can be comma-separated for multiple)
 * - startDate: ISO date string (filter records created on or after)
 * - endDate: ISO date string (filter records created on or before)
 * 
 * Response:
 * - Content-Type: text/csv
 * - Content-Disposition: attachment; filename="outreach-export-{date}.csv"
 * 
 * CSV Columns:
 * Date, Status, Founder Name, Founder Email, Company, Industry, Subject, Sent At
 * 
 * Requirements:
 * - 5.6: CSV export of outreach history with all fields
 * - 6.4: Protected with withAuth middleware
 * - 7.6: Filter out soft-deleted records
 * 
 * @returns CSV file download or JSON error response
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

    // Parse query parameters for filtering
    const statusFilter = parseStatusFilter(url.searchParams.get("status"));
    const startDate = parseDateFilter(url.searchParams.get("startDate"));
    const endDate = parseDateFilter(url.searchParams.get("endDate"));

    // Fetch all outreach records for the user
    const allOutreach = await db.orm.public.Outreach.all();

    // Filter user's records that are not soft-deleted
    // Requirement 7.6: Filter out soft-deleted records
    let userOutreach = allOutreach.filter(
      (o) => o.userId === userId && o.deletedAt === null
    );

    // Apply status filter if provided
    if (statusFilter && statusFilter.length > 0) {
      userOutreach = userOutreach.filter((o) =>
        statusFilter.includes(o.status as OutreachStatus)
      );
    }

    // Apply date range filter (using createdAt)
    if (startDate) {
      userOutreach = userOutreach.filter(
        (o) => new Date(o.createdAt) >= startDate
      );
    }
    if (endDate) {
      // Set endDate to end of day for inclusive filtering
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);
      userOutreach = userOutreach.filter(
        (o) => new Date(o.createdAt) <= endOfDay
      );
    }

    // Sort by createdAt descending (most recent first)
    userOutreach.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // Fetch all founders and startups for joining
    const allFounders = await db.orm.public.Founder.all();
    const allStartups = await db.orm.public.Startup.all();

    // Create lookup maps for efficient access
    const founderMap = new Map(allFounders.map((f) => [f.id, f]));
    const startupMap = new Map(allStartups.map((s) => [s.id, s]));

    // Build CSV content
    const csvRows: string[] = [];

    // Add header row
    csvRows.push(CSV_HEADERS.join(","));

    // Add data rows
    for (const outreach of userOutreach) {
      const founder = founderMap.get(outreach.founderId);
      const startup = founder ? startupMap.get(founder.startupId) : null;

      const row = [
        escapeCSVField(formatDate(outreach.createdAt)),           // Date
        escapeCSVField(outreach.status),                          // Status
        escapeCSVField(founder?.name),                            // Founder Name
        escapeCSVField(founder?.email),                           // Founder Email
        escapeCSVField(startup?.name),                            // Company
        escapeCSVField(startup?.industry),                        // Industry
        escapeCSVField(outreach.subject),                         // Subject
        escapeCSVField(formatDateTime(outreach.sentAt)),          // Sent At
      ];

      csvRows.push(row.join(","));
    }

    // Join all rows with newlines
    const csvContent = csvRows.join("\r\n");

    // Generate filename with current date
    const filename = generateFilename();

    // Return CSV response with appropriate headers
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
      },
    });
  } catch (error) {
    console.error("Error exporting outreach CSV:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while exporting outreach history",
        },
      },
      { status: 500 }
    );
  }
});
