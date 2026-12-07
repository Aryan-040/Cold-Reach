import { AppLayout } from '@/components/layout';
import { AuthGuard, OnboardingGuard } from '@/components/auth';

/**
 * App Group Layout
 *
 * Wraps all routes in the (app) group with:
 * - AuthGuard for client-side route protection (Requirement 6.5)
 * - OnboardingGuard to ensure users complete their profile first
 * - AppLayout for consistent navigation and structure
 *
 * The middleware handles server-side/edge protection, while AuthGuard
 * provides additional protection for client-side SPA navigation.
 * OnboardingGuard redirects incomplete profiles to /onboarding.
 */
export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <OnboardingGuard>
        <AppLayout>{children}</AppLayout>
      </OnboardingGuard>
    </AuthGuard>
  );
}
