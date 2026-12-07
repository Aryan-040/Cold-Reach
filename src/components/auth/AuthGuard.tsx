/**
 * AuthGuard Component
 *
 * Client-side route protection that redirects unauthenticated users to the login page.
 * This complements the middleware-based edge protection for SPA navigation scenarios.
 *
 * Requirements Reference:
 * - 6.5: IF an unauthorized request is made to a protected endpoint,
 *        THEN THE system SHALL return a 401 status code and redirect to login
 */

"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LoadingOverlay } from "@/components/ui";

export interface AuthGuardProps {
  /**
   * The protected content to render when authenticated
   */
  children: React.ReactNode;
  /**
   * Optional URL to redirect to when unauthenticated
   * @default "/login"
   */
  redirectTo?: string;
  /**
   * Optional message to display during loading
   */
  loadingMessage?: string;
}

/**
 * AuthGuard wraps protected routes and handles:
 * - Redirecting unauthenticated users to login
 * - Showing a loading state while checking authentication
 * - Rendering children only when authenticated
 *
 * Note: The middleware already handles server-side protection.
 * AuthGuard provides additional client-side protection for SPA navigation
 * where the middleware may not intercept (e.g., client-side route changes).
 *
 * @example
 * // In a layout
 * <AuthGuard>
 *   <DashboardContent />
 * </AuthGuard>
 *
 * // With custom redirect
 * <AuthGuard redirectTo="/signin">
 *   <ProtectedContent />
 * </AuthGuard>
 */
export function AuthGuard({
  children,
  redirectTo = "/login",
  loadingMessage = "Verifying authentication...",
}: AuthGuardProps) {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    // Redirect to login when confirmed unauthenticated
    if (status === "unauthenticated") {
      router.replace(redirectTo);
    }
  }, [status, router, redirectTo]);

  // Show loading state while checking session
  if (status === "loading") {
    return (
      <LoadingOverlay
        isLoading
        fullPage
        message={loadingMessage}
        opacity="heavy"
      />
    );
  }

  // Don't render children while redirecting
  if (status === "unauthenticated") {
    return null;
  }

  // Authenticated - render protected content
  return <>{children}</>;
}
