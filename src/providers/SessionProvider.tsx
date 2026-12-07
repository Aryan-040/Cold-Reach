/**
 * SessionProvider Component
 *
 * Wraps the application with NextAuth's SessionProvider for client-side
 * session management. This enables the useSession hook throughout the app.
 *
 * Requirements Reference:
 * - 6.3: WHEN a user logs in, THE system SHALL create a session valid for 7 days
 * - 6.5: IF an unauthorized request is made to a protected endpoint,
 *        THEN THE system SHALL return a 401 status code and redirect to login
 */

"use client";

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";
import { Session } from "next-auth";

export interface SessionProviderProps {
  /**
   * Child components that need access to session data
   */
  children: React.ReactNode;
  /**
   * Optional initial session data for hydration
   * When passed, prevents an extra request to fetch session on mount
   */
  session?: Session | null;
}

/**
 * SessionProvider wraps the app to provide NextAuth session context.
 *
 * This component enables:
 * - useSession() hook for checking authentication status
 * - signIn() and signOut() functions from next-auth/react
 * - Session data access throughout the component tree
 *
 * Usage:
 * - Wrap in root layout to make session available app-wide
 * - The session prop can be passed for initial hydration in Server Components
 *
 * @example
 * // In root layout
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         <SessionProvider>
 *           {children}
 *         </SessionProvider>
 *       </body>
 *     </html>
 *   );
 * }
 *
 * // In a client component
 * const { data: session, status } = useSession();
 */
export function SessionProvider({ children, session }: SessionProviderProps) {
  return (
    <NextAuthSessionProvider session={session}>
      {children}
    </NextAuthSessionProvider>
  );
}
