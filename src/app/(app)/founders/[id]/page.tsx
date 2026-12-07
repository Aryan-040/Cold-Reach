'use client';

import { useParams, useRouter } from 'next/navigation';
import React from 'react';
import { Button, Skeleton } from '@/components/ui';
import { useFounderDetail, type Commonality } from '@/hooks/useFounders';

// =============================================================================
// Founder Detail Page
// Full-page view of founder details as an alternative to the modal
// Requirements Reference: 2.4 - Display detailed profile view showing full founder
// background, company details, all identified commonalities with explanations,
// and a "Generate Email" action
// =============================================================================

// =============================================================================
// Icon Components
// =============================================================================

const UserIcon = () => (
  <svg
    className="w-10 h-10 text-slate-400"
    fill="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
  </svg>
);

const BuildingIcon = () => (
  <svg
    className="w-5 h-5 text-slate-400"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
    />
  </svg>
);

const LocationIcon = () => (
  <svg
    className="w-5 h-5 text-slate-400"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
    />
  </svg>
);

const GlobeIcon = () => (
  <svg
    className="w-5 h-5 text-slate-400"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
    />
  </svg>
);

const CalendarIcon = () => (
  <svg
    className="w-5 h-5 text-slate-400"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
    />
  </svg>
);

const AcademicCapIcon = () => (
  <svg
    className="w-5 h-5 text-primary-500"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M12 14l9-5-9-5-9 5 9 5z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222"
    />
  </svg>
);

const BriefcaseIcon = () => (
  <svg
    className="w-5 h-5 text-primary-500"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
    />
  </svg>
);

const TagIcon = () => (
  <svg
    className="w-5 h-5 text-primary-500"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
    />
  </svg>
);

const LinkedInIcon = () => (
  <svg
    className="w-5 h-5"
    fill="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const EmailIcon = () => (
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
      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
    />
  </svg>
);

const StarIcon = () => (
  <svg
    className="w-6 h-6 text-yellow-500"
    fill="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

const ArrowLeftIcon = () => (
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
      d="M10 19l-7-7m0 0l7-7m-7 7h18"
    />
  </svg>
);

// =============================================================================
// Commonality Icon Component
// =============================================================================

function CommonalityIcon({ type }: { type: Commonality['type'] }) {
  const iconConfig: Record<Commonality['type'], { icon: React.ReactNode; color: string }> = {
    education: {
      icon: <AcademicCapIcon />,
      color: 'bg-blue-100 text-blue-600',
    },
    employer: {
      icon: <BriefcaseIcon />,
      color: 'bg-purple-100 text-purple-600',
    },
    industry: {
      icon: <BuildingIcon />,
      color: 'bg-green-100 text-green-600',
    },
    skill: {
      icon: <TagIcon />,
      color: 'bg-orange-100 text-orange-600',
    },
    location: {
      icon: <LocationIcon />,
      color: 'bg-teal-100 text-teal-600',
    },
  };

  const config = iconConfig[type];
  
  return (
    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${config.color}`}>
      {config.icon}
    </div>
  );
}

// =============================================================================
// Helper Functions
// =============================================================================

function getScoreBadgeClass(score: number): string {
  if (score >= 70) {
    return 'bg-green-100 text-green-700 border-green-200';
  } else if (score >= 40) {
    return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  } else {
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getStageBadgeClass(stage: string): string {
  const stageColors: Record<string, string> = {
    'seed': 'bg-orange-50 text-orange-700',
    'series-a': 'bg-blue-50 text-blue-700',
    'series-b': 'bg-purple-50 text-purple-700',
    'series-c': 'bg-green-50 text-green-700',
    'growth': 'bg-slate-100 text-slate-700',
    'ipo': 'bg-slate-200 text-slate-800',
  };
  return stageColors[stage.toLowerCase()] || 'bg-slate-100 text-slate-600';
}

// =============================================================================
// Loading Skeleton Component
// =============================================================================

function FounderDetailSkeleton() {
  return (
    <div className="max-w-4xl mx-auto animate-pulse">
      {/* Back button */}
      <div className="mb-6">
        <Skeleton variant="rect" width="w-24" height="h-9" />
      </div>

      {/* Header skeleton */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <Skeleton variant="circle" width="w-24" height="h-24" />
          <div className="flex-1 w-full">
            <Skeleton variant="text" width="w-3/5" height="h-8" className="mb-2" />
            <Skeleton variant="text" width="w-2/5" height="h-6" className="mb-3" />
            <Skeleton variant="text" width="w-1/4" height="h-5" />
          </div>
          <Skeleton variant="rect" width="w-32" height="h-10" />
        </div>
      </div>

      {/* Content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <Skeleton variant="text" width="w-1/4" height="h-6" className="mb-4" />
              <Skeleton variant="rect" width="w-full" height="h-20" />
            </div>
          ))}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <Skeleton variant="text" width="w-1/2" height="h-6" className="mb-4" />
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} variant="rect" width="w-full" height="h-10" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Not Found Component
// =============================================================================

function NotFoundState({ onBack }: { onBack: () => void }) {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-slate-100 flex items-center justify-center">
          <UserIcon />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">
          Founder Not Found
        </h1>
        <p className="text-slate-600 max-w-md mx-auto mb-6">
          The founder you&apos;re looking for doesn&apos;t exist or may have been removed.
        </p>
        <Button variant="primary" onClick={onBack} icon={<ArrowLeftIcon />}>
          Back to Founders
        </Button>
      </div>
    </div>
  );
}

// =============================================================================
// Error State Component
// =============================================================================

function ErrorState({ error, onRetry, onBack }: { error: Error; onRetry: () => void; onBack: () => void }) {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-100 flex items-center justify-center">
          <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">
          Failed to Load Founder
        </h1>
        <p className="text-slate-600 max-w-md mx-auto mb-6">
          {error.message || 'Something went wrong while loading founder details.'}
        </p>
        <div className="flex justify-center gap-3">
          <Button variant="outline" onClick={onBack} icon={<ArrowLeftIcon />}>
            Back to Founders
          </Button>
          <Button variant="primary" onClick={onRetry}>
            Try Again
          </Button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Founder Avatar Component
// =============================================================================

function FounderAvatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  return (
    <div
      className="flex-shrink-0 w-24 h-24 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-2xl"
      aria-hidden="true"
    >
      {initials || <UserIcon />}
    </div>
  );
}

// =============================================================================
// Main Page Component
// =============================================================================

/**
 * FounderDetailPage Component
 * 
 * Full-page view showing complete founder details including:
 * - Founder avatar, name, role
 * - Company info (name, industry, stage, location, website)
 * - Education background
 * - Work experience
 * - Skills
 * - LinkedIn link
 * - All matched commonalities with icons and points
 * - Total match score prominently displayed
 * - "Generate Email" action button
 * 
 * This page is an alternative to FounderDetailModal for direct navigation.
 */
export default function FounderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const founderId = typeof params.id === 'string' ? params.id : '';

  const { data: founder, isLoading, error, refetch } = useFounderDetail(founderId);

  const handleBack = () => {
    router.push('/founders');
  };

  const handleGenerateEmail = () => {
    router.push(`/compose/${founderId}`);
  };

  // Loading state
  if (isLoading) {
    return <FounderDetailSkeleton />;
  }

  // Error state
  if (error) {
    return <ErrorState error={error} onRetry={() => refetch()} onBack={handleBack} />;
  }

  // Not found state
  if (!founder) {
    return <NotFoundState onBack={handleBack} />;
  }

  const totalMatchPoints = founder.commonalities.reduce((sum, c) => sum + c.points, 0);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back button */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={handleBack}
          icon={<ArrowLeftIcon />}
        >
          Back to Founders
        </Button>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Avatar */}
          <FounderAvatar name={founder.name} />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap mb-2">
              <h1 className="text-2xl font-bold text-slate-900">
                {founder.name}
              </h1>
              {/* Match score badge */}
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border ${getScoreBadgeClass(founder.matchScore)}`}
                title={`Match score: ${founder.matchScore}%`}
              >
                <StarIcon />
                <span>{founder.matchScore}% Match</span>
              </div>
            </div>
            
            <p className="text-lg text-slate-600 mb-3">
              {founder.role} at {founder.startup.name}
            </p>

            {/* Links */}
            <div className="flex items-center gap-4 flex-wrap">
              {founder.linkedinUrl && (
                <a
                  href={founder.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <LinkedInIcon />
                  <span>LinkedIn Profile</span>
                </a>
              )}
              {founder.email && (
                <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                  <EmailIcon />
                  <span>{founder.email}</span>
                </span>
              )}
            </div>
          </div>

          {/* Generate Email Button */}
          <div className="flex-shrink-0 w-full sm:w-auto">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              icon={<EmailIcon />}
              onClick={handleGenerateEmail}
            >
              Generate Email
            </Button>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Company Information */}
          <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <BuildingIcon />
              Company Information
            </h2>
            
            <div className="flex items-center gap-3 mb-4">
              <span className="text-lg font-medium text-slate-900">{founder.startup.name}</span>
              <span className={`px-2.5 py-0.5 rounded text-xs font-medium capitalize ${getStageBadgeClass(founder.startup.stage)}`}>
                {founder.startup.stage.replace('-', ' ')}
              </span>
            </div>

            {founder.startup.description && (
              <p className="text-slate-600 mb-4">{founder.startup.description}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2 text-slate-600">
                <TagIcon />
                <span>{founder.startup.industry}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <LocationIcon />
                <span>{founder.startup.location}</span>
              </div>
              {founder.startup.foundedYear && (
                <div className="flex items-center gap-2 text-slate-600">
                  <CalendarIcon />
                  <span>Founded {founder.startup.foundedYear}</span>
                </div>
              )}
              {founder.startup.website && (
                <div className="flex items-center gap-2 text-slate-600">
                  <GlobeIcon />
                  <a
                    href={founder.startup.website.startsWith('http') ? founder.startup.website : `https://${founder.startup.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:text-primary-700 hover:underline truncate"
                  >
                    {founder.startup.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Education */}
          {founder.education && founder.education.length > 0 && (
            <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <AcademicCapIcon />
                Education
              </h2>
              <div className="space-y-4">
                {founder.education.map((edu, index) => (
                  <div key={index} className="pl-4 border-l-2 border-slate-200">
                    <p className="font-medium text-slate-900">{edu.institution}</p>
                    <p className="text-sm text-slate-600">
                      {edu.degree}
                      {edu.year && ` • ${edu.year}`}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Work Experience */}
          {founder.experience && founder.experience.length > 0 && (
            <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <BriefcaseIcon />
                Work Experience
              </h2>
              <div className="space-y-4">
                {founder.experience.map((exp, index) => (
                  <div key={index} className="pl-4 border-l-2 border-slate-200">
                    <p className="font-medium text-slate-900">{exp.role}</p>
                    <p className="text-sm text-slate-600">
                      {exp.company}
                      {exp.duration && ` • ${exp.duration}`}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Skills */}
          {founder.skills && founder.skills.length > 0 && (
            <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <TagIcon />
                Skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {founder.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 bg-slate-100 text-slate-700 text-sm rounded-full"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Bio */}
          {founder.bio && (
            <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">
                About
              </h2>
              <p className="text-slate-600 leading-relaxed">{founder.bio}</p>
            </section>
          )}
        </div>

        {/* Sidebar - Commonalities */}
        <div className="space-y-6">
          <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 sticky top-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Commonalities
              </h2>
              <span className="px-2.5 py-1 bg-primary-100 text-primary-700 text-sm font-semibold rounded-full">
                {totalMatchPoints} pts
              </span>
            </div>

            {founder.commonalities.length > 0 ? (
              <div className="space-y-4">
                {founder.commonalities.map((commonality, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg"
                  >
                    <CommonalityIcon type={commonality.type} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-700 leading-snug">
                        {commonality.description}
                      </p>
                      <span className="inline-block mt-1 text-xs font-semibold text-primary-600">
                        +{commonality.points} points
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-sm text-slate-500">
                  No commonalities found with your profile.
                </p>
                <p className="text-xs text-slate-400 mt-2">
                  Complete your profile to see matching attributes.
                </p>
              </div>
            )}

            {/* Generate Email CTA in sidebar */}
            <div className="mt-6 pt-6 border-t border-slate-200">
              <Button
                variant="primary"
                fullWidth
                icon={<EmailIcon />}
                onClick={handleGenerateEmail}
              >
                Generate Email
              </Button>
              <p className="text-xs text-slate-500 text-center mt-2">
                Create a personalized outreach email
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
