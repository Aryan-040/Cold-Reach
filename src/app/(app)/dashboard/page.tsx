'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useOutreachStats } from '@/hooks';
import { StatsCard, StatsCardSkeleton } from '@/components/dashboard';
import { Button, Card } from '@/components/ui';

// =============================================================================
// Dashboard Page
// Main dashboard displaying outreach statistics and quick actions
// Requirements Reference:
// - 5.1: Dashboard showing total emails sent, emails by status, founders contacted
// - 8.4: Loading states and skeleton screens for async operations
// - 8.2: Navigation flow: Dashboard → Profile Setup → Browse Founders → ...
// =============================================================================

/**
 * Icons for stats cards
 * Using inline SVGs for consistency and to avoid additional dependencies
 */
const Icons = {
  // Email sent icon
  Sent: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
      />
    </svg>
  ),
  // Draft icon
  Draft: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
      />
    </svg>
  ),
  // Founders icon
  Founders: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
      />
    </svg>
  ),
  // Reply rate icon
  Reply: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
      />
    </svg>
  ),
  // Calendar week icon
  Week: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  ),
  // Calendar month icon
  Month: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
      />
    </svg>
  ),
  // Plus icon for new email
  Plus: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
      />
    </svg>
  ),
  // List icon for view all
  List: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 6h16M4 10h16M4 14h16M4 18h16"
      />
    </svg>
  ),
  // Export icon
  Export: () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    </svg>
  ),
};

/**
 * Stats cards grid loading skeleton
 */
function StatsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <StatsCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Error state display
 */
function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
      <div className="mx-auto w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
        <svg
          className="w-6 h-6 text-red-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-red-800 mb-2">
        Failed to load statistics
      </h3>
      <p className="text-red-600 mb-4">
        {error.message || 'Something went wrong while fetching your dashboard data.'}
      </p>
      <Button onClick={onRetry} variant="primary" size="sm">
        Try again
      </Button>
    </div>
  );
}

/**
 * Quick Actions Section
 */
function QuickActions() {
  const router = useRouter();

  const handleExport = async () => {
    try {
      // Trigger CSV export by navigating to the export endpoint
      window.location.href = '/api/outreach/export';
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  return (
    <Card variant="default">
      <Card.Header title="Quick Actions" subtitle="Common tasks to get started" />
      <Card.Body>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push('/founders')}
          >
            <Icons.Plus />
            <span className="ml-2">New Email</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => router.push('/history')}
          >
            <Icons.List />
            <span className="ml-2">View All Outreach</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
          >
            <Icons.Export />
            <span className="ml-2">Export CSV</span>
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
}

/**
 * Recent Activity placeholder section
 * This will be expanded in future tasks to show actual recent outreach
 */
function RecentActivity() {
  return (
    <Card variant="default">
      <Card.Header
        title="Recent Activity"
        subtitle="Your latest outreach activity"
        action={
          <Link
            href="/history"
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            View all →
          </Link>
        }
      />
      <Card.Body className="text-center py-8">
        <div className="mx-auto w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
          <Icons.Sent />
        </div>
        <p className="text-slate-600">
          Your recent outreach activity will appear here.
        </p>
        <Link
          href="/founders"
          className="inline-block mt-4 text-primary-600 hover:text-primary-700 font-medium"
        >
          Browse founders to get started →
        </Link>
      </Card.Body>
    </Card>
  );
}

/**
 * Dashboard Page Component
 *
 * Main dashboard displaying:
 * - Stats cards row (total sent, drafts, founders, reply rate, weekly, monthly)
 * - Recent activity placeholder
 * - Quick actions (New Email, View All Outreach, Export)
 *
 * Requirements Reference:
 * - 5.1: Dashboard showing total emails sent, emails by status, founders contacted
 * - 8.4: Loading states and skeleton screens for async operations
 */
export default function DashboardPage() {
  const { data, isLoading, error, refetch } = useOutreachStats();

  // Parse the stats from the API response
  // The API returns: { total, byStatus, foundersContacted, sentThisWeek, sentThisMonth, replyRate }
  const stats = data as {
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
  } | undefined;

  // Calculate total sent (sent + replied + meeting_scheduled + not_interested)
  const totalSent = stats
    ? stats.byStatus.sent + stats.byStatus.replied + stats.byStatus.meetingScheduled + stats.byStatus.notInterested
    : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-2 text-slate-600">
          Track your outreach activity and monitor your cold email campaigns.
        </p>
      </div>

      {/* Stats Cards Section */}
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Outreach Statistics
        </h2>

        {error && !isLoading ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : isLoading ? (
          <StatsGridSkeleton />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {/* Total Sent */}
            <StatsCard
              title="Total Sent"
              value={totalSent}
              icon={<Icons.Sent />}
              description="Emails delivered"
            />

            {/* Drafts */}
            <StatsCard
              title="Drafts"
              value={stats?.byStatus.draft ?? 0}
              icon={<Icons.Draft />}
              description="Pending emails"
            />

            {/* Founders Contacted */}
            <StatsCard
              title="Founders"
              value={stats?.foundersContacted ?? 0}
              icon={<Icons.Founders />}
              description="Unique contacts"
            />

            {/* Reply Rate */}
            <StatsCard
              title="Reply Rate"
              value={stats?.replyRate !== null ? `${stats?.replyRate}%` : 'N/A'}
              icon={<Icons.Reply />}
              description={totalSent > 0 ? 'Of sent emails' : 'No emails sent yet'}
            />

            {/* Sent This Week */}
            <StatsCard
              title="Sent This Week"
              value={stats?.sentThisWeek ?? 0}
              icon={<Icons.Week />}
              description="Last 7 days"
            />

            {/* Sent This Month */}
            <StatsCard
              title="Sent This Month"
              value={stats?.sentThisMonth ?? 0}
              icon={<Icons.Month />}
              description="Last 30 days"
            />
          </div>
        )}
      </section>

      {/* Recent Activity and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <RecentActivity />

        {/* Quick Actions */}
        <QuickActions />
      </div>
    </div>
  );
}
