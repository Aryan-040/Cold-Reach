import { AuthGuard } from '@/components/auth';

/**
 * Onboarding Layout
 *
 * A minimal layout for onboarding pages that:
 * - Requires authentication (AuthGuard)
 * - Does NOT include the main app chrome (Sidebar, etc.)
 * 
 * This gives onboarding pages a clean, focused experience.
 */
export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthGuard>{children}</AuthGuard>;
}
