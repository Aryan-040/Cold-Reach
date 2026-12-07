'use client';

import React, { ReactNode, Suspense } from 'react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui';

/**
 * Auth Layout
 * 
 * A centered layout for authentication pages (login, register, password reset).
 * Features a split design with branding on the left and form on the right.
 * 
 * Requirements Reference:
 * - 8.1: THE system SHALL provide a responsive web interface that works on desktop and tablet
 * - 8.6: THE system SHALL implement a consistent design system
 */

interface AuthLayoutProps {
  children: ReactNode;
}

/**
 * Loading fallback for auth forms
 */
function AuthFormSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-md p-6 sm:p-8">
      {/* Header skeleton */}
      <div className="text-center mb-6">
        <Skeleton className="h-6 w-48 mx-auto mb-2" />
        <Skeleton className="h-4 w-64 mx-auto" />
      </div>
      
      {/* Form skeleton */}
      <div className="space-y-5">
        {/* Email input */}
        <div>
          <Skeleton className="h-4 w-24 mb-1.5" />
          <Skeleton className="h-10 w-full" />
        </div>
        
        {/* Password input */}
        <div>
          <Skeleton className="h-4 w-20 mb-1.5" />
          <Skeleton className="h-10 w-full" />
        </div>
        
        {/* Remember me and forgot password */}
        <div className="flex justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-28" />
        </div>
        
        {/* Submit button */}
        <Skeleton className="h-12 w-full" />
      </div>
      
      {/* Divider and register link */}
      <div className="mt-6">
        <Skeleton className="h-4 w-32 mx-auto" />
      </div>
    </div>
  );
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Left side - Branding (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-primary-800 p-12 flex-col justify-between">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <span className="text-xl font-semibold text-white">Outreach</span>
          </Link>
        </div>
        
        <div className="space-y-6">
          <h1 className="text-4xl font-bold text-white leading-tight">
            Connect with Indian Startup Founders
          </h1>
          <p className="text-lg text-primary-100 leading-relaxed max-w-md">
            Discover founders who share your background, generate personalized emails, 
            and track your outreach—all in one place.
          </p>
          
          <div className="flex items-center gap-4 pt-4">
            <div className="flex -space-x-2">
              {/* Placeholder avatars */}
              <div className="w-10 h-10 rounded-full bg-white/20 border-2 border-primary-700" />
              <div className="w-10 h-10 rounded-full bg-white/30 border-2 border-primary-700" />
              <div className="w-10 h-10 rounded-full bg-white/40 border-2 border-primary-700" />
            </div>
            <span className="text-primary-100 text-sm">
              Join 50+ founders already using Outreach
            </span>
          </div>
        </div>
        
        <p className="text-primary-200 text-sm">
          © {new Date().getFullYear()} Outreach. All rights reserved.
        </p>
      </div>
      
      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8 text-center">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <span className="text-xl font-semibold text-slate-900">Outreach</span>
            </Link>
          </div>
          
          {/* Auth form with Suspense for client-side hooks (useSearchParams, useRouter) */}
          <Suspense fallback={<AuthFormSkeleton />}>
            {children}
          </Suspense>
        </div>
      </div>
    </div>
  );
}
