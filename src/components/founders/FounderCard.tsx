'use client';

import React from 'react';
import { Card, Button } from '@/components/ui';
import type { FounderSummary } from '@/hooks/useFounders';

// =============================================================================
// FounderCard Component
// Displays founder information in a card format with match score
// Requirements Reference: 2.2 - Display founders with match score and primary commonality
// =============================================================================

export interface FounderCardProps {
  /** Founder data to display */
  founder: FounderSummary;
  /** Handler for clicking the "Generate Email" button */
  onGenerateEmail?: (founderId: string) => void;
  /** Handler for clicking the card (view details) */
  onViewDetails?: (founderId: string) => void;
  /** Legacy click handler (passes full founder object) */
  onClick?: (founder: FounderSummary) => void;
  /** Whether the card is currently selected/highlighted */
  isSelected?: boolean;
  /** Whether the card is in a compact view */
  compact?: boolean;
}

/**
 * Returns the CSS class for match score badge based on score value
 * - Green (70+): High match
 * - Yellow (40-69): Medium match
 * - Gray (below 40): Low match
 */
function getScoreBadgeClass(score: number): string {
  if (score >= 70) {
    return 'bg-green-100 text-green-700 border-green-200';
  } else if (score >= 40) {
    return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  } else {
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

/**
 * Returns stage badge styling
 */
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

// User icon for placeholder avatar
const UserIcon = () => (
  <svg
    className="w-6 h-6 text-slate-400"
    fill="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
  </svg>
);

// Building icon for company
const BuildingIcon = () => (
  <svg
    className="w-4 h-4 text-slate-400 flex-shrink-0"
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

// Location icon
const LocationIcon = () => (
  <svg
    className="w-4 h-4 text-slate-400 flex-shrink-0"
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

// Star/check icon for match score
const MatchIcon = () => (
  <svg
    className="w-3.5 h-3.5"
    fill="currentColor"
    viewBox="0 0 20 20"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
      clipRule="evenodd"
    />
  </svg>
);

// Email icon
const EmailIcon = () => (
  <svg
    className="w-4 h-4"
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

// Lightning bolt icon for commonality
const CommonalityIcon = () => (
  <svg
    className="w-4 h-4 text-primary-500 flex-shrink-0"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M13 10V3L4 14h7v7l9-11h-7z"
    />
  </svg>
);

// LinkedIn icon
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

/**
 * Avatar component displaying founder initials
 */
function FounderAvatar({ name, className }: { name: string; className?: string }) {
  // Extract initials from name (first letter of first and last name)
  const initials = name
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  return (
    <div
      className={`flex-shrink-0 w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm ${className || ''}`}
      aria-hidden="true"
    >
      {initials || <UserIcon />}
    </div>
  );
}

/**
 * FounderCard Component
 * 
 * Displays a founder's summary information including:
 * - Avatar with initials
 * - Name, role, and company
 * - Match score with color-coded badge (green 70+, yellow 40-69, gray below)
 * - Primary commonality reason
 * - Industry and stage badges
 * - Location information
 * - Action button for email generation
 * 
 * @example
 * ```tsx
 * <FounderCard
 *   founder={founder}
 *   onGenerateEmail={(id) => handleGenerateEmail(id)}
 *   onViewDetails={(id) => openFounderDetail(id)}
 * />
 * ```
 */
export function FounderCard({ 
  founder, 
  onGenerateEmail, 
  onViewDetails, 
  onClick,
  isSelected,
  compact = false 
}: FounderCardProps) {
  // Determine if card is clickable
  const isClickable = Boolean(onViewDetails || onClick);

  const handleCardClick = () => {
    if (onClick) {
      onClick(founder);
    } else if (onViewDetails) {
      onViewDetails(founder.id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && isClickable) {
      e.preventDefault();
      handleCardClick();
    }
  };

  const handleGenerateEmailClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click when clicking button
    if (onGenerateEmail) {
      onGenerateEmail(founder.id);
    }
  };

  return (
    <Card
      variant="default"
      interactive={isClickable}
      className={`
        relative overflow-hidden
        ${isSelected ? 'ring-2 ring-primary-500 ring-offset-2' : ''}
      `}
      onClick={isClickable ? handleCardClick : undefined}
      onKeyDown={isClickable ? handleKeyDown : undefined}
      tabIndex={isClickable ? 0 : undefined}
      role={isClickable ? 'button' : undefined}
      aria-pressed={isSelected}
      aria-label={
        isClickable
          ? `View details for ${founder.name}, ${founder.role} at ${founder.startup.name}`
          : undefined
      }
    >
      {/* Match Score Badge - positioned at top right */}
      <div className="absolute top-3 right-3">
        <div
          className={`
            inline-flex items-center gap-1 px-2.5 py-1 
            rounded-full text-xs font-semibold border
            ${getScoreBadgeClass(founder.matchScore)}
          `}
          title={`Match score: ${founder.matchScore}%`}
          aria-label={`Match score: ${founder.matchScore}%`}
        >
          <MatchIcon />
          <span>{founder.matchScore}%</span>
        </div>
      </div>

      <Card.Body className={compact ? 'p-3' : 'pt-3'}>
        {/* Header: Avatar + Name + Role */}
        <div className="flex items-start gap-3 mb-3 pr-20">
          {/* Avatar with initials */}
          <FounderAvatar 
            name={founder.name} 
            className={compact ? 'w-10 h-10 text-xs' : undefined}
          />
          
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-slate-900 truncate">
              {founder.name}
            </h3>
            <p className="text-sm text-slate-600 truncate">
              {founder.role}
            </p>
          </div>
        </div>

        {/* Company info */}
        <div className="flex items-center gap-2 mb-2 text-sm text-slate-700">
          <BuildingIcon />
          <span className="truncate font-medium">{founder.startup.name}</span>
        </div>

        {/* Location */}
        <div className="flex items-center gap-2 mb-3 text-sm text-slate-500">
          <LocationIcon />
          <span className="truncate">{founder.startup.location}</span>
        </div>

        {/* Industry & Stage badges */}
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">
            {founder.startup.industry}
          </span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${getStageBadgeClass(founder.startup.stage)}`}>
            {founder.startup.stage.replace('-', ' ')}
          </span>
        </div>

        {/* Primary commonality */}
        {founder.primaryCommonality && (
          <div className="mt-3 p-2.5 bg-slate-50 rounded-md">
            <div className="flex items-start gap-2">
              <CommonalityIcon />
              <p className="text-sm text-slate-600 leading-snug line-clamp-2">
                {founder.primaryCommonality}
              </p>
            </div>
          </div>
        )}

        {/* Action buttons - only show if onGenerateEmail is provided */}
        {onGenerateEmail && (
          <div className="mt-4 flex items-center justify-end gap-2">
            {founder.linkedinUrl && (
              <a
                href={founder.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center p-2 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                onClick={(e) => e.stopPropagation()}
                aria-label={`View ${founder.name}'s LinkedIn profile`}
              >
                <LinkedInIcon />
              </a>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={handleGenerateEmailClick}
              icon={<EmailIcon />}
            >
              Generate Email
            </Button>
          </div>
        )}
      </Card.Body>
    </Card>
  );
}

export default FounderCard;
