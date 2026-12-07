import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider, SessionProvider } from "@/providers";
import { ToastProvider } from "@/components/ui";

export const metadata: Metadata = {
  title: "Outreach - Cold Email Tool for Startup Founders",
  description: "Connect with Indian startup founders through personalized, AI-powered cold email outreach.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-background text-foreground">
        {/* Skip link for keyboard navigation (Requirement 8.7) */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {/* SessionProvider for NextAuth client-side session management (Requirement 6.5) */}
        <SessionProvider>
          {/* QueryProvider for React Query client-side data fetching (Requirement 8.4) */}
          <QueryProvider>
            {/* ToastProvider for toast notifications (Requirement 8.5) */}
            <ToastProvider position="top-right">
              <main id="main-content">
                {children}
              </main>
            </ToastProvider>
          </QueryProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
