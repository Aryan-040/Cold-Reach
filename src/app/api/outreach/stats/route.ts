/**
 * Dashboard Stats API - Outreach Statistics Endpoint
 * 
 * GET /api/outreach/stats - Return user's outreach statistics
 * 
 * Requirements Reference:
 * - 5.1: Dashboard showing total emails sent, emails by status, founders contacted
 * - 6.4: Protect API endpoints with authentication middleware
 * - 7.6: Soft delete for Outreach records (filter out deleted records)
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
 * Stats response type following task specification
 */
interface StatsResponse {
  total: number;
  byStatus: {
    draft: number;
    sent: number;
    replied: number;
    meetingScheduled: number;
    notInterested: number;
  };
  foundersContacted: number;
  sentThisWeek: number;
  sentThisMonth: number;
  replyRate: number | null;
}

/**
 * Calculate the date X days ago from now
 */
function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(0, 0, 0, 0);
  return date;
}

/**
 * GET /api/outreach/stats
 * 
 * Returns aggregated outreach statistics for the authenticated user.
 * 
 * Response format:
 * - total: Total number of outreach records
 * - byStatus: Count of records by status (draft, sent, replied, meetingScheduled, notInterested)
 * - foundersContacted: Number of unique founders contacted
 * - sentThisWeek: Number of emails sent in the last 7 days
 * - sentThisMonth: Number of emails sent in the last 30 days
 * - replyRate: Percentage of sent emails that received a reply (null if no sends)
 * 
 * Requirements:
 * - 5.1: Dashboard showing total emails sent, emails by status, founders contacted
 * - 6.4: Protected with withAuth middleware
 * - 7.6: Filter out soft-deleted records
 * 
 * SQL Reference from design.md:
 * SELECT 
 *   COUNT(*) as total,
 *   COUNT(*) FILTER (WHERE status = 'sent') as sent,
 *   COUNT(*) FILTER (WHERE status = 'draft') as drafts,
 *   COUNT(DISTINCT founder_id) as founders_contacted
 * FROM outreach WHERE user_id = $1
 * 
 * @returns JSON response with stats object or error
 */
export const GET = withAuth(async (req: Request, session) => {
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

    // Fetch all outreach records for the user (not deleted)
    const allOutreach = await db.orm.public.Outreach.all();
    
    // Filter outreach records for the current user and not soft-deleted
    const userOutreach = allOutreach.filter(
      (o) => o.userId === userId && o.deletedAt === null
    );

    // Calculate total count
    const total = userOutreach.length;

    // Count by status
    const byStatus = {
      draft: 0,
      sent: 0,
      replied: 0,
      meetingScheduled: 0,
      notInterested: 0,
    };

    for (const outreach of userOutreach) {
      switch (outreach.status) {
        case "DRAFT":
          byStatus.draft++;
          break;
        case "SENT":
          byStatus.sent++;
          break;
        case "REPLIED":
          byStatus.replied++;
          break;
        case "MEETING_SCHEDULED":
          byStatus.meetingScheduled++;
          break;
        case "NOT_INTERESTED":
          byStatus.notInterested++;
          break;
      }
    }

    // Count unique founders contacted (distinct founderId)
    const uniqueFounderIds = new Set(userOutreach.map((o) => o.founderId));
    const foundersContacted = uniqueFounderIds.size;

    // Calculate dates for time-based filters
    const oneWeekAgo = daysAgo(7);
    const oneMonthAgo = daysAgo(30);

    // Count emails sent this week (sentAt within last 7 days)
    const sentThisWeek = userOutreach.filter(
      (o) => o.sentAt !== null && new Date(o.sentAt) >= oneWeekAgo
    ).length;

    // Count emails sent this month (sentAt within last 30 days)
    const sentThisMonth = userOutreach.filter(
      (o) => o.sentAt !== null && new Date(o.sentAt) >= oneMonthAgo
    ).length;

    // Calculate reply rate
    // Replies = records with status REPLIED or MEETING_SCHEDULED (both indicate a response)
    // Total sent = records with status SENT, REPLIED, MEETING_SCHEDULED, or NOT_INTERESTED
    // Note: NOT_INTERESTED could be manually marked without a reply, but typically indicates some response
    const totalSent = byStatus.sent + byStatus.replied + byStatus.meetingScheduled + byStatus.notInterested;
    const totalReplies = byStatus.replied + byStatus.meetingScheduled;
    
    // Reply rate is null if no emails were sent (avoid division by zero)
    const replyRate = totalSent > 0 
      ? Math.round((totalReplies / totalSent) * 100 * 10) / 10 // Round to 1 decimal place
      : null;

    const stats: StatsResponse = {
      total,
      byStatus,
      foundersContacted,
      sentThisWeek,
      sentThisMonth,
      replyRate,
    };

    return NextResponse.json<APIResponse<StatsResponse>>(
      {
        success: true,
        data: stats,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching outreach stats:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching outreach statistics",
        },
      },
      { status: 500 }
    );
  }
});
