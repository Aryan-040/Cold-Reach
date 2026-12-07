'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CVDropzone, ParsedCVData } from '@/components/profile';
import { Button, Card, useToast } from '@/components/ui';

// =============================================================================
// Profile Setup Page
// Initial profile setup with CV upload or manual entry option
// (Requirements: 1.1, 1.2)
// =============================================================================

/**
 * CheckCircle icon for completed steps
 */
const CheckCircleIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.5}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

/**
 * Document upload icon
 */
const DocumentUploadIcon: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.5}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
    />
  </svg>
);

/**
 * Pencil/Edit icon for manual entry
 */
const PencilIcon: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.5}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
    />
  </svg>
);

/**
 * Sparkles icon for AI features
 */
const SparklesIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.5}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z"
    />
  </svg>
);

/**
 * Setup method options
 */
type SetupMethod = 'upload' | 'manual' | null;

/**
 * Benefits list items
 */
const benefits = [
  'AI-powered matching with Indian startup founders',
  'Personalized outreach emails based on shared background',
  'Track your outreach history and responses',
];

/**
 * ProfileSetupPage Component
 * 
 * A welcoming profile setup page with two options:
 * - Upload CV (drag & drop zone)
 * - Enter manually (button to skip to manual form)
 * 
 * Requirements Reference:
 * - 1.1: User uploads CV for extraction
 * - 1.2: User can manually enter profile information
 * 
 * After CV upload, redirects to /profile/setup/review with parsed data
 * Manual entry redirects to /profile/setup/manual
 */
export default function ProfileSetupPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [selectedMethod, setSelectedMethod] = useState<SetupMethod>(null);

  /**
   * Handle successful CV parsing
   * Store the parsed data and redirect to review page
   */
  const handleCVSuccess = useCallback((data: ParsedCVData, warnings?: string[]) => {
    // Store parsed data in sessionStorage for the review page
    sessionStorage.setItem('parsedCV', JSON.stringify(data));
    
    if (warnings && warnings.length > 0) {
      sessionStorage.setItem('parsedCVWarnings', JSON.stringify(warnings));
    } else {
      sessionStorage.removeItem('parsedCVWarnings');
    }

    success(
      'CV parsed successfully!',
      warnings && warnings.length > 0
        ? `Some fields need your attention: ${warnings.join(', ')}`
        : 'Review your information before saving.'
    );

    // Navigate to review page
    router.push('/profile/setup/review');
  }, [router, success]);

  /**
   * Handle CV upload error
   */
  const handleCVError = useCallback((errorMessage: string) => {
    showError('CV Upload Failed', errorMessage);
  }, [showError]);

  /**
   * Handle manual entry selection
   */
  const handleManualEntry = useCallback(() => {
    router.push('/profile/setup/manual');
  }, [router]);

  /**
   * Toggle method selection
   */
  const selectMethod = useCallback((method: SetupMethod) => {
    setSelectedMethod((prev) => (prev === method ? null : method));
  }, []);

  return (
    <div className="min-h-[calc(100vh-200px)] flex flex-col">
      {/* Header section */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          Set Up Your Profile
        </h1>
        <p className="mt-3 text-lg text-slate-600 max-w-2xl mx-auto">
          Your profile helps us find startup founders with shared backgrounds, 
          making your outreach more personal and effective.
        </p>
      </div>

      {/* Benefits section */}
      <Card className="mb-8 bg-primary-50 border-primary-100">
        <Card.Body className="py-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-2 text-primary-700">
              <SparklesIcon className="h-5 w-5 flex-shrink-0" />
              <span className="font-medium">What you&apos;ll unlock:</span>
            </div>
            <ul className="flex flex-col sm:flex-row gap-2 sm:gap-6">
              {benefits.map((benefit, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 text-sm text-primary-700"
                >
                  <CheckCircleIcon className="h-4 w-4 text-primary-500 flex-shrink-0" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card.Body>
      </Card>

      {/* Method selection */}
      <div className="flex-1">
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* CV Upload Option */}
          <button
            type="button"
            onClick={() => selectMethod('upload')}
            className={`
              text-left p-6 rounded-xl border-2 transition-all duration-200
              focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
              ${selectedMethod === 'upload'
                ? 'border-primary-500 bg-primary-50 shadow-md'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
              }
            `}
          >
            <div className="flex items-start gap-4">
              <div
                className={`
                  flex items-center justify-center h-14 w-14 rounded-xl flex-shrink-0
                  ${selectedMethod === 'upload'
                    ? 'bg-primary-100 text-primary-600'
                    : 'bg-slate-100 text-slate-500'
                  }
                `}
              >
                <DocumentUploadIcon className="h-7 w-7" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Upload Your CV
                  </h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-100 text-accent-700">
                    Recommended
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Upload your CV and we&apos;ll automatically extract your education, 
                  work experience, and skills. You can review and edit everything before saving.
                </p>
                <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                  <span>PDF or DOCX</span>
                  <span>•</span>
                  <span>Max 5MB</span>
                  <span>•</span>
                  <span>~10 seconds</span>
                </div>
              </div>
            </div>
          </button>

          {/* Manual Entry Option */}
          <button
            type="button"
            onClick={() => selectMethod('manual')}
            className={`
              text-left p-6 rounded-xl border-2 transition-all duration-200
              focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
              ${selectedMethod === 'manual'
                ? 'border-primary-500 bg-primary-50 shadow-md'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
              }
            `}
          >
            <div className="flex items-start gap-4">
              <div
                className={`
                  flex items-center justify-center h-14 w-14 rounded-xl flex-shrink-0
                  ${selectedMethod === 'manual'
                    ? 'bg-primary-100 text-primary-600'
                    : 'bg-slate-100 text-slate-500'
                  }
                `}
              >
                <PencilIcon className="h-7 w-7" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-slate-900">
                  Enter Manually
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Prefer to type it out? Enter your education, work experience, 
                  skills, and interests directly in a form.
                </p>
                <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                  <span>Full control</span>
                  <span>•</span>
                  <span>Add details as needed</span>
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* Action area - shows based on selected method */}
        {selectedMethod === 'upload' && (
          <div className="animate-slide-up">
            <Card>
              <Card.Header title="Upload Your CV" subtitle="Drag and drop or click to browse" />
              <Card.Body>
                <CVDropzone
                  onSuccess={handleCVSuccess}
                  onError={handleCVError}
                />
              </Card.Body>
            </Card>
          </div>
        )}

        {selectedMethod === 'manual' && (
          <div className="animate-slide-up">
            <Card>
              <Card.Body className="text-center py-8">
                <PencilIcon className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-900">
                  Ready to enter your information?
                </h3>
                <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                  You&apos;ll be able to add your education history, work experience, 
                  skills, and a brief about section.
                </p>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleManualEntry}
                  className="mt-6"
                >
                  Continue to Form
                </Button>
              </Card.Body>
            </Card>
          </div>
        )}

        {/* Help text when no method is selected */}
        {!selectedMethod && (
          <div className="text-center py-8 text-slate-500">
            <p className="text-sm">
              Select an option above to get started
            </p>
          </div>
        )}
      </div>

      {/* Footer note */}
      <div className="mt-8 text-center text-sm text-slate-500">
        <p>
          Already have a profile?{' '}
          <a
            href="/profile"
            className="text-primary-600 font-medium hover:text-primary-700"
          >
            View and edit your profile
          </a>
        </p>
      </div>
    </div>
  );
}
