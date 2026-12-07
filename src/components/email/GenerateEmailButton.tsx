'use client';

import React, { useState, useCallback } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

// =============================================================================
// GenerateEmailButton Component
// A button that generates personalized cold emails using the LLM API
// (Requirement 3.1: Produce personalized email within 5 seconds)
// =============================================================================

/**
 * Email tone options for email generation
 */
export type EmailTone = 'professional' | 'friendly' | 'casual';

/**
 * Generated email structure returned by the API
 */
export interface GeneratedEmail {
  subject: string;
  body: string;
}

/**
 * Props for the GenerateEmailButton component
 */
export interface GenerateEmailButtonProps {
  /** ID of the founder to generate an email for */
  founderId: string;
  /** Callback when email is successfully generated */
  onGenerated: (email: GeneratedEmail) => void;
  /** Optional callback when an error occurs */
  onError?: (error: string) => void;
  /** Whether the button should be disabled */
  disabled?: boolean;
  /** Tone of the generated email */
  tone?: EmailTone;
  /** Additional class names */
  className?: string;
}

/**
 * API response structure from /api/email/generate
 */
interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/**
 * Response data from the email generation endpoint
 */
interface GenerateEmailResponseData {
  subject: string;
  body: string;
  founderId: string;
  founderName: string;
  commonalities: Array<{
    type: string;
    description: string;
    points: number;
  }>;
}

/**
 * GenerateEmailButton Component
 *
 * A button that triggers email generation via the LLM API endpoint.
 * Handles loading states, error handling, and toast notifications.
 *
 * Requirements:
 * - 3.1: Must generate email within 5 seconds using open-source LLM
 * - 8.4: Display loading states for async operations
 * - 8.5: Display toast notifications for success/error states
 * - 8.7: Ensure visible focus states for keyboard navigation
 *
 * @example
 * <GenerateEmailButton
 *   founderId="clg123abc"
 *   onGenerated={(email) => console.log(email.subject, email.body)}
 *   onError={(error) => console.error(error)}
 *   tone="professional"
 * />
 */
export const GenerateEmailButton: React.FC<GenerateEmailButtonProps> = ({
  founderId,
  onGenerated,
  onError,
  disabled = false,
  tone = 'professional',
  className = '',
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const { error: showError } = useToast();

  /**
   * Handle email generation
   * Makes POST request to /api/email/generate with founderId and tone
   */
  const handleGenerateEmail = useCallback(async () => {
    if (isLoading || disabled) return;

    setIsLoading(true);

    try {
      const response = await fetch('/api/email/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          founderId,
          tone,
        }),
      });

      const result: APIResponse<GenerateEmailResponseData> = await response.json();

      if (!response.ok || !result.success) {
        const errorMessage = result.error?.message || 'Failed to generate email';
        
        // Show toast notification for error
        showError('Email Generation Failed', errorMessage);
        
        // Call onError callback if provided
        if (onError) {
          onError(errorMessage);
        }
        return;
      }

      // Successfully generated email
      if (result.data) {
        onGenerated({
          subject: result.data.subject,
          body: result.data.body,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'An unexpected error occurred';
      
      // Show toast notification for network/unexpected errors
      showError('Email Generation Failed', errorMessage);
      
      // Call onError callback if provided
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [founderId, tone, isLoading, disabled, onGenerated, onError, showError]);

  const isDisabled = disabled || isLoading;

  return (
    <Button
      variant="primary"
      onClick={handleGenerateEmail}
      disabled={isDisabled}
      loading={isLoading}
      icon={isLoading ? undefined : <Sparkles className="h-4 w-4" />}
      className={`
        bg-gradient-to-r from-primary-600 to-primary-700
        hover:from-primary-700 hover:to-primary-800
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      aria-busy={isLoading}
      aria-label={isLoading ? 'Generating email...' : 'Generate email'}
    >
      {isLoading ? 'Generating...' : 'Generate Email'}
    </Button>
  );
};

export default GenerateEmailButton;
