'use client';

import React, { useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { Button, Input, Spinner } from '@/components/ui';
import { passwordResetRequestSchema } from '@/lib/validators/auth';
import { z } from 'zod';

/**
 * Forgot Password Page
 * 
 * Provides email input for password reset request with:
 * - Email input form
 * - Integration with POST /api/auth/forgot-password endpoint
 * - Success message after submission (always shows same message for security)
 * - Link back to login
 * 
 * Requirements Reference:
 * - 6.7: THE system SHALL provide password reset functionality via email link
 * - 8.5: THE system SHALL display toast notifications for success/error states
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 */

type ForgotPasswordFormData = z.infer<typeof passwordResetRequestSchema>;

interface FormErrors {
  email?: string;
  general?: string;
}

/**
 * Forgot Password Form Component
 */
function ForgotPasswordForm() {
  const [formData, setFormData] = useState<ForgotPasswordFormData>({
    email: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  /**
   * Handle input change
   */
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));

      // Clear specific field error when user starts typing
      if (errors[name as keyof FormErrors]) {
        setErrors((prev) => ({ ...prev, [name]: undefined }));
      }
    },
    [errors]
  );

  /**
   * Validate form data
   */
  const validateForm = useCallback((): boolean => {
    const result = passwordResetRequestSchema.safeParse(formData);

    if (!result.success) {
      const newErrors: FormErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof FormErrors;
        if (!newErrors[field]) {
          newErrors[field] = issue.message;
        }
      });
      setErrors(newErrors);
      return false;
    }

    setErrors({});
    return true;
  }, [formData]);

  /**
   * Handle form submission
   */
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      // Client-side validation
      if (!validateForm()) {
        return;
      }

      setIsLoading(true);
      setErrors({});

      try {
        const response = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: formData.email,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          // Handle error response
          if (data.error?.details) {
            // Map field errors from API
            const newErrors: FormErrors = {};
            Object.entries(data.error.details).forEach(([field, messages]) => {
              newErrors[field as keyof FormErrors] = (messages as string[])[0];
            });
            setErrors(newErrors);
          } else {
            setErrors({ general: data.error?.message || 'Failed to send reset email. Please try again.' });
          }
          return;
        }

        // Success - show success message
        // Note: We always show success even if email doesn't exist for security reasons
        setIsSubmitted(true);
      } catch (error) {
        console.error('Forgot password error:', error);
        setErrors({ general: 'An unexpected error occurred. Please try again.' });
      } finally {
        setIsLoading(false);
      }
    },
    [formData, validateForm]
  );

  // Show success message after submission
  if (isSubmitted) {
    return (
      <div className="animate-fade-in">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-success-100 rounded-full flex items-center justify-center mb-4">
            <svg
              className="w-8 h-8 text-success-600"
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
          <h1 className="text-2xl font-semibold text-slate-900">Check your email</h1>
          <p className="mt-2 text-slate-600 max-w-sm mx-auto">
            If an account exists with <span className="font-medium">{formData.email}</span>, 
            we&apos;ve sent a link to reset your password.
          </p>
        </div>

        {/* Info box */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-slate-600">
            Didn&apos;t receive the email? Check your spam folder, or{' '}
            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                setFormData({ email: '' });
              }}
              className="font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus-visible:underline"
            >
              try again with a different email
            </button>
            .
          </p>
        </div>

        {/* Back to login link */}
        <Link
          href="/login"
          className="flex items-center justify-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus-visible:underline"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Forgot your password?</h1>
        <p className="mt-2 text-slate-600">
          Enter your email address and we&apos;ll send you a link to reset your password.
        </p>
      </div>

      {/* General error message */}
      {errors.general && (
        <div
          className="mb-6 p-4 bg-error-50 border border-error-200 rounded-lg text-error-700 text-sm"
          role="alert"
        >
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span>{errors.general}</span>
          </div>
        </div>
      )}

      {/* Forgot password form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Email input */}
        <Input
          label="Email address"
          type="email"
          name="email"
          id="email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="you@example.com"
          autoComplete="email"
          required
          fullWidth
          disabled={isLoading}
        />

        {/* Submit button */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={isLoading}
          disabled={isLoading}
        >
          {isLoading ? 'Sending...' : 'Send reset link'}
        </Button>
      </form>

      {/* Back to login link */}
      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus-visible:underline"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Back to login
        </Link>
      </div>
    </div>
  );
}

/**
 * Loading fallback for Suspense
 */
function ForgotPasswordFallback() {
  return (
    <div className="animate-fade-in">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Forgot your password?</h1>
        <p className="mt-2 text-slate-600">
          Enter your email address and we&apos;ll send you a link to reset your password.
        </p>
      </div>
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    </div>
  );
}

/**
 * Forgot Password Page with Suspense boundary
 */
export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<ForgotPasswordFallback />}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
