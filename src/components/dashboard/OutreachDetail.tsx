'use client';

import React, { useCallback } from 'react';
import { Modal, Button, Spinner, Skeleton } from '@/components/ui';
import { 
  useOutreachDetail, 
  useUpdateOutreachStatus, 
  type OutreachStatus,
  type OutreachDetail as OutreachDetailData,
} from '@/hooks/useOutreach';
import { useToast } from '@/components/ui/Toast';

// =============================================================================
// OutreachDetail Component
// A detailed view of an outreach entry with status update functionality
// =============================================================================

/**
 * Props interface for OutreachDetail component
 * 
 * Requirements Reference:
 * - 5.5: WHEN the user clicks on an outreach entry, THE system SHALL display 
 *        the full email content, founder details, and allow marking manual 
 *        status updates (replied, meeting scheduled, not interested)
 */
export interface OutreachDetailProps {
  /** Outreach data from the API (optional - will fetch if only id provided) */
  outreach?: OutreachDetailData;
  /** Outreach ID (used if outreach data not provided directly) */
  outreachId?: string;
  /** Callback when status is updated */
  onStatusUpdate?: (newStatus: OutreachStatus) => void;
  /** Callback when modal/view is closed */
  onClose?: () => void;
  /** Whether the modal is open (when used as modal) */
  isOpen?: boolean;
  /** Whether to render as a modal or inline component */
  asModal?: boolean;
}

// =============================================================================
// Icon Components
// =============================================================================

const CloseIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const CheckIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const CalendarIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
    />
  </svg>
);

const XCircleIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

const LinkedInIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const GlobeIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
    />
  </svg>
);

const EnvelopeIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
    />
  </svg>
);

// =============================================================================
// Status Badge Configuration
// =============================================================================

interface StatusConfig {
  label: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
}

const STATUS_CONFIG: Record<OutreachStatus, StatusConfig> = {
  DRAFT: {
    label: 'Draft',
    bgColor: 'bg-slate-100',
    textColor: 'text-slate-700',
    borderColor: 'border-slate-200',
  },
  SENT: {
    label: 'Sent',
    bgColor: 'bg-blue-100',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-200',
  },
  REPLIED: {
    label: 'Replied',
    bgColor: 'bg-green-100',
    textColor: 'text-green-700',
    borderColor: 'border-green-200',
  },
  MEETING_SCHEDULED: {
    label: 'Meeting Scheduled',
    bgColor: 'bg-purple-100',
    textColor: 'text-purple-700',
    borderColor: 'border-purple-200',
  },
  NOT_INTERESTED: {
    label: 'Not Interested',
    bgColor: 'bg-red-100',
    textColor: 'text-red-700',
    borderColor: 'border-red-200',
  },
};

/**
 * Status update button configuration
 * Only available when current status is SENT
 */
interface StatusUpdateOption {
  status: 'REPLIED' | 'MEETING_SCHEDULED' | 'NOT_INTERESTED';
  label: string;
  icon: React.ReactNode;
  variant: 'success' | 'primary' | 'danger';
}

const STATUS_UPDATE_OPTIONS: StatusUpdateOption[] = [
  {
    status: 'REPLIED',
    label: 'Replied',
    icon: <CheckIcon className="w-4 h-4" />,
    variant: 'success',
  },
  {
    status: 'MEETING_SCHEDULED',
    label: 'Meeting Scheduled',
    icon: <CalendarIcon className="w-4 h-4" />,
    variant: 'primary',
  },
  {
    status: 'NOT_INTERESTED',
    label: 'Not Interested',
    icon: <XCircleIcon className="w-4 h-4" />,
    variant: 'danger',
  },
];

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Format a date string into a human-readable format
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format stage string for display (e.g., 'series-a' -> 'Series A')
 */
function formatStage(stage: string): string {
  return stage
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// =============================================================================
// StatusBadge Component
// =============================================================================

interface StatusBadgeProps {
  status: OutreachStatus;
  className?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const config = STATUS_CONFIG[status];
  
  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold
        border ${config.bgColor} ${config.textColor} ${config.borderColor}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {config.label}
    </span>
  );
};

// =============================================================================
// StatusUpdateButtons Component
// =============================================================================

interface StatusUpdateButtonsProps {
  outreachId: string;
  currentStatus: OutreachStatus;
  onStatusUpdate?: (newStatus: OutreachStatus) => void;
}

const StatusUpdateButtons: React.FC<StatusUpdateButtonsProps> = ({
  outreachId,
  currentStatus,
  onStatusUpdate,
}) => {
  const { toast } = useToast();
  const { mutate: updateStatus, isPending } = useUpdateOutreachStatus();

  const handleStatusUpdate = useCallback(
    (newStatus: 'REPLIED' | 'MEETING_SCHEDULED' | 'NOT_INTERESTED') => {
      updateStatus(
        { id: outreachId, status: newStatus },
        {
          onSuccess: () => {
            toast({
              type: 'success',
              title: 'Status Updated',
              message: `Outreach marked as ${STATUS_CONFIG[newStatus].label.toLowerCase()}.`,
            });
            onStatusUpdate?.(newStatus);
          },
          onError: (error) => {
            toast({
              type: 'error',
              title: 'Update Failed',
              message: error instanceof Error ? error.message : 'Failed to update status.',
            });
          },
        }
      );
    },
    [outreachId, updateStatus, toast, onStatusUpdate]
  );

  // Only show update buttons for SENT status
  if (currentStatus !== 'SENT') {
    return null;
  }

  // Button styling based on variant
  const getButtonClasses = (variant: 'success' | 'primary' | 'danger'): string => {
    const baseClasses = `
      inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md
      border transition-all duration-150
      focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
      disabled:opacity-50 disabled:cursor-not-allowed
    `;

    const variantClasses = {
      success: `
        bg-green-50 text-green-700 border-green-200
        hover:bg-green-100 hover:border-green-300
        focus-visible:ring-green-500
      `,
      primary: `
        bg-purple-50 text-purple-700 border-purple-200
        hover:bg-purple-100 hover:border-purple-300
        focus-visible:ring-purple-500
      `,
      danger: `
        bg-red-50 text-red-700 border-red-200
        hover:bg-red-100 hover:border-red-300
        focus-visible:ring-red-500
      `,
    };

    return `${baseClasses} ${variantClasses[variant]}`.trim().replace(/\s+/g, ' ');
  };

  return (
    <div className="border-t border-slate-200 pt-4 mt-6">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Update Status</h3>
      <div className="flex flex-wrap gap-2">
        {STATUS_UPDATE_OPTIONS.map((option) => (
          <button
            key={option.status}
            onClick={() => handleStatusUpdate(option.status)}
            disabled={isPending}
            className={getButtonClasses(option.variant)}
            aria-label={`Mark as ${option.label}`}
          >
            {isPending ? <Spinner size="sm" /> : option.icon}
            <span>{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// =============================================================================
// FounderInfo Component
// =============================================================================

interface FounderInfoProps {
  founder: OutreachDetailData['founder'];
}

const FounderInfo: React.FC<FounderInfoProps> = ({ founder }) => {
  return (
    <div className="bg-slate-50 rounded-lg p-4 mb-6">
      {/* Founder header */}
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className="flex-shrink-0 w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-lg"
          aria-hidden="true"
        >
          {founder.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
        </div>
        
        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-slate-900">
            {founder.name}
          </h3>
          <p className="text-sm text-slate-600">
            {founder.role} @ {founder.startup.name}
          </p>
          
          {/* Contact links */}
          <div className="flex items-center gap-4 mt-2">
            {founder.email && (
              <a
                href={`mailto:${founder.email}`}
                className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-primary-600 transition-colors"
                title={founder.email}
              >
                <EnvelopeIcon className="w-4 h-4" />
                <span className="truncate max-w-[180px]">{founder.email}</span>
              </a>
            )}
            {founder.linkedinUrl && (
              <a
                href={founder.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 transition-colors"
              >
                <LinkedInIcon className="w-4 h-4" />
                <span>LinkedIn</span>
              </a>
            )}
          </div>
        </div>
      </div>
      
      {/* Company details */}
      <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <span className="text-slate-500">Industry:</span>{' '}
          <span className="text-slate-900 font-medium">{founder.startup.industry}</span>
        </div>
        <div>
          <span className="text-slate-500">Stage:</span>{' '}
          <span className="text-slate-900 font-medium">{formatStage(founder.startup.stage)}</span>
        </div>
        <div>
          <span className="text-slate-500">Location:</span>{' '}
          <span className="text-slate-900 font-medium">{founder.startup.location}</span>
        </div>
        {founder.startup.website && (
          <div>
            <span className="text-slate-500">Website:</span>{' '}
            <a
              href={founder.startup.website.startsWith('http') ? founder.startup.website : `https://${founder.startup.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-600 hover:text-primary-700 hover:underline font-medium"
            >
              <GlobeIcon className="w-3.5 h-3.5" />
              <span className="truncate max-w-[120px]">
                {founder.startup.website.replace(/^https?:\/\//, '')}
              </span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

// =============================================================================
// Skeleton Loading Component
// =============================================================================

const OutreachDetailSkeleton: React.FC = () => (
  <div className="animate-pulse">
    {/* Founder info skeleton */}
    <div className="bg-slate-50 rounded-lg p-4 mb-6">
      <div className="flex items-start gap-3">
        <Skeleton variant="circle" width="w-12" height="h-12" />
        <div className="flex-1">
          <Skeleton variant="text" width="w-32" height="h-5" className="mb-2" />
          <Skeleton variant="text" width="w-48" height="h-4" className="mb-2" />
          <Skeleton variant="text" width="w-40" height="h-4" />
        </div>
      </div>
    </div>
    
    {/* Subject skeleton */}
    <Skeleton variant="text" width="w-24" height="h-4" className="mb-2" />
    <Skeleton variant="text" width="w-full" height="h-6" className="mb-6" />
    
    {/* Body skeleton */}
    <Skeleton variant="text" width="w-full" height="h-4" className="mb-2" />
    <Skeleton variant="text" width="w-full" height="h-4" className="mb-2" />
    <Skeleton variant="text" width="w-3/4" height="h-4" className="mb-2" />
    <Skeleton variant="text" width="w-5/6" height="h-4" className="mb-2" />
    <Skeleton variant="text" width="w-2/3" height="h-4" className="mb-6" />
    
    {/* Status and buttons skeleton */}
    <div className="border-t border-slate-200 pt-4 mt-6">
      <Skeleton variant="text" width="w-32" height="h-5" className="mb-3" />
      <div className="flex gap-2">
        <Skeleton variant="rect" width="w-24" height="h-10" />
        <Skeleton variant="rect" width="w-36" height="h-10" />
        <Skeleton variant="rect" width="w-28" height="h-10" />
      </div>
    </div>
  </div>
);

// =============================================================================
// Error State Component
// =============================================================================

interface ErrorStateProps {
  onClose?: () => void;
  message?: string;
}

const ErrorState: React.FC<ErrorStateProps> = ({ onClose, message }) => (
  <div className="text-center py-8">
    <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
      <XCircleIcon className="w-6 h-6 text-red-600" />
    </div>
    <h3 className="text-lg font-medium text-slate-900 mb-2">
      Failed to load outreach details
    </h3>
    <p className="text-sm text-slate-500 mb-4">
      {message || 'Please try again later or contact support if the problem persists.'}
    </p>
    {onClose && (
      <Button variant="outline" onClick={onClose}>
        Close
      </Button>
    )}
  </div>
);

// =============================================================================
// Main OutreachDetail Content Component
// =============================================================================

interface OutreachContentProps {
  outreach: OutreachDetailData;
  onStatusUpdate?: (newStatus: OutreachStatus) => void;
  onClose?: () => void;
}

const OutreachContent: React.FC<OutreachContentProps> = ({
  outreach,
  onStatusUpdate,
  onClose,
}) => {
  return (
    <div>
      {/* Close button (for inline mode) */}
      {onClose && (
        <div className="flex justify-end mb-4">
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-500 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 transition-colors"
            aria-label="Close"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>
      )}
      
      {/* Founder information */}
      <FounderInfo founder={outreach.founder} />
      
      {/* Subject line */}
      <div className="mb-4">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
          Subject
        </label>
        <p className="text-lg font-medium text-slate-900">{outreach.subject}</p>
      </div>
      
      {/* Email body - full content, not truncated */}
      <div className="mb-6">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
          Email Body
        </label>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
            {outreach.body}
          </p>
        </div>
      </div>
      
      {/* Status and timestamp section */}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-slate-500">Status:</span>
          <StatusBadge status={outreach.status} />
        </div>
        
        {outreach.sentAt && (
          <div className="flex items-center gap-2 text-slate-600">
            <span className="text-slate-500">Sent:</span>
            <span>{formatDate(outreach.sentAt)}</span>
          </div>
        )}
        
        <div className="flex items-center gap-2 text-slate-600">
          <span className="text-slate-500">Created:</span>
          <span>{formatDate(outreach.createdAt)}</span>
        </div>
      </div>
      
      {/* Status update buttons - only for SENT status */}
      <StatusUpdateButtons
        outreachId={outreach.id}
        currentStatus={outreach.status}
        onStatusUpdate={onStatusUpdate}
      />
    </div>
  );
};

// =============================================================================
// Main OutreachDetail Component (Modal Mode)
// =============================================================================

/**
 * OutreachDetail Component
 * 
 * Displays full outreach details including email content, founder information,
 * and status update buttons. Can be used as a modal or inline component.
 * 
 * Requirements Reference:
 * - 5.5: WHEN the user clicks on an outreach entry, THE system SHALL display 
 *        the full email content, founder details, and allow marking manual 
 *        status updates (replied, meeting scheduled, not interested)
 * - 8.4: THE system SHALL provide loading states and skeleton screens for all async operations
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 * 
 * Features:
 * - Full email body display (not truncated)
 * - Founder info with LinkedIn/email links
 * - Company details (industry, stage, location, website)
 * - Status badge with visual styling
 * - Status update buttons (only for SENT status):
 *   - Replied ✓
 *   - Meeting Scheduled 📅
 *   - Not Interested ✗
 * - Loading and error states
 * - Can be used as modal or inline component
 * 
 * @example
 * // As a modal
 * <OutreachDetail
 *   outreachId={selectedId}
 *   isOpen={isModalOpen}
 *   asModal={true}
 *   onClose={() => setIsModalOpen(false)}
 *   onStatusUpdate={(status) => console.log('Updated to:', status)}
 * />
 * 
 * @example
 * // As inline component with pre-fetched data
 * <OutreachDetail
 *   outreach={outreachData}
 *   asModal={false}
 *   onStatusUpdate={(status) => handleStatusUpdate(status)}
 * />
 */
export const OutreachDetail: React.FC<OutreachDetailProps> = ({
  outreach: providedOutreach,
  outreachId,
  onStatusUpdate,
  onClose,
  isOpen = true,
  asModal = true,
}) => {
  // If outreach data not provided, fetch it using the hook
  const shouldFetch = !providedOutreach && !!outreachId;
  const { data: fetchedOutreach, isLoading, error } = useOutreachDetail(
    outreachId || '',
    { enabled: shouldFetch && isOpen }
  );

  // Use provided data or fetched data
  const outreach = providedOutreach || fetchedOutreach;

  // If rendering as modal
  if (asModal) {
    return (
      <Modal
        open={isOpen}
        onClose={onClose || (() => {})}
        size="lg"
        closeOnBackdropClick={true}
        closeOnEscape={true}
      >
        <Modal.Header title="Outreach Details" onClose={onClose} />
        <Modal.Body className="max-h-[70vh] overflow-y-auto">
          {isLoading && <OutreachDetailSkeleton />}
          {error && <ErrorState onClose={onClose} message={(error as Error)?.message} />}
          {outreach && !isLoading && !error && (
            <OutreachContent
              outreach={outreach}
              onStatusUpdate={onStatusUpdate}
            />
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    );
  }

  // Render as inline component
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6">
      {isLoading && <OutreachDetailSkeleton />}
      {error && <ErrorState onClose={onClose} message={(error as Error)?.message} />}
      {outreach && !isLoading && !error && (
        <OutreachContent
          outreach={outreach}
          onStatusUpdate={onStatusUpdate}
          onClose={onClose}
        />
      )}
    </div>
  );
};

export default OutreachDetail;
