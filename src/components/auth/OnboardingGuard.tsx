'use client';

/**
 * Onboarding Guard Component
 * 
 * Checks if the current user has completed their profile onboarding.
 * If not, redirects to the /onboarding page.
 * 
 * A profile is considered "complete" if the user has:
 * - At least one education entry
 * - At least one work experience OR at least one skill
 * 
 * This component is used in the main app layout to ensure users
 * complete their profile before accessing the main features.
 */

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/hooks/useUser';
import { Loader2, Zap } from 'lucide-react';

interface OnboardingGuardProps {
  children: React.ReactNode;
}

/**
 * Routes that should skip the onboarding check
 * (the onboarding pages themselves)
 */
const ONBOARDING_ROUTES = [
  '/onboarding',
  '/onboarding/review',
  '/onboarding/manual',
];

/**
 * Checks if a user's profile is complete
 * @param profile - The user profile data
 * @returns True if profile is complete, false otherwise
 */
function isProfileComplete(profile: {
  education?: Array<{ id: string }>;
  experience?: Array<{ id: string }>;
  skills?: Array<{ id: string }>;
}): boolean {
  const hasEducation = !!(profile.education && profile.education.length > 0);
  const hasExperience = !!(profile.experience && profile.experience.length > 0);
  const hasSkills = !!(profile.skills && profile.skills.length > 0);

  // Profile is complete if user has education AND (experience OR skills)
  return hasEducation && (hasExperience || hasSkills);
}

export function OnboardingGuard({ children }: OnboardingGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: profile, isLoading } = useUser();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Skip check for onboarding routes
    if (ONBOARDING_ROUTES.some(route => pathname.startsWith(route))) {
      setIsChecking(false);
      return;
    }

    // Wait for profile to load
    if (isLoading) {
      return;
    }

    // If we have a profile, check if it's complete
    if (profile) {
      if (!isProfileComplete(profile)) {
        // Profile incomplete - redirect to onboarding
        router.push('/onboarding');
        return;
      }
    }

    // Profile is complete or loading finished without profile
    setIsChecking(false);
  }, [profile, isLoading, pathname, router]);

  // Show loading state while checking
  if (isChecking && !ONBOARDING_ROUTES.some(route => pathname.startsWith(route))) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex flex-col items-center justify-center">
        <div className="flex items-center gap-2 mb-6">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary-600">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-semibold text-slate-900">ColdReach</span>
        </div>
        <Loader2 className="h-8 w-8 text-primary-500 animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Loading your profile...</p>
      </div>
    );
  }

  return <>{children}</>;
}
