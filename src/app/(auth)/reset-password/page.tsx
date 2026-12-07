'use client';

import React, { useState, useCallback, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button, Input, Spinner } from '@/components/ui';
import { passwordResetConfirmSchema } from '@/lib/validators/auth';
import { z } from 'zod';

/**
 * Reset Password Page
 * 
 * Provides password reset confirmation with:
 * - Reads token from URL query parameter (?token=xxx)
 * - New password input with strength indicator
 * - Confirm password input
 * - Integration with POST /api/auth/reset-password endpoint
 * - Redirect to login on success
 * - Error handling for invalid/expired tokens
 * 
 * Requirements Reference:
 * - 6.7: THE system SHALL provide password reset functionality via email link
 * - 8.5: THE system SHALL display toast notifications for success/error states
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 */

// Extended schema with confirm password validation
const resetPasswordFormSchema = passwordResetConfirmSchema
  .extend({
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordFormSchema>;

interface FormErrors {
  password?: string;
  confirmPassword?: string;
  token?: string;
  general?: string;
}

/**
 * Password strength levels
 */
type StrengthLevel = 'weak' | 'fair' | 'good' | 'strong';

interface PasswordStrength {
  level: StrengthLevel;
  score: number;
  requirements: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
  };
}

/**
 * Calculate password strength based on requirements
 */
function calculatePasswordStrength(password: string): PasswordStrength {
  const requirements = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
  };

  const score = Object.values(requirements).filter(Boolean).length;

  let level: StrengthLevel;
  if (score <= 1) {
    level = 'weak';
  } else if (score === 2) {
    level = 'fair';
  } else if (score === 3) {
    level = 'good';
  } else {
    level = 'strong';
  }

  return { level, score, requirements };
}

/**
 * Password strength indicator component
 */
function PasswordStrengthIndicator({ password }: { password: string }) {
  const strength = useMemo(() => calculatePasswordStrength(password), [password]);

  if (!password) return null;

  const levelConfig: Record<StrengthLevel, { color: string; bgColor: string; label: string }> = {
    weak: { color: 'bg-error-500', bgColor: 'bg-error-100', label: 'Weak' },
    fair: { color: 'bg-warning-500', bgColor: 'bg-warning-100', label: 'Fair' },
    good: { color: 'bg-primary-500', bgColor: 'bg-primary-100', label: 'Good' },
    strong: { color: 'bg-success-500', bgColor: 'bg-success-100', label: 'Strong' },
  };

  const config = levelConfig[strength.level];

  return (
    <div className="mt-2 space-y-2" aria-live="polite">
      {/* Strength bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full ${config.color} transition-all duration-300`}
            style={{ width: `${(strength.score / 4) * 100}%` }}
          />
        </div>
        <span className={`text-xs font-medium ${config.color.replace('bg-', 'text-')}`}>
          {config.label}
        </span>
      </div>

      {/* Requirements checklist */}
      <ul className="space-y-1 text-sm" role="list" aria-label="Password requirements">
        <RequirementItem met={strength.requirements.minLength} text="At least 8 characters" />
        <RequirementItem met={strength.requirements.hasUppercase} text="At least one uppercase letter" />
        <RequirementItem met={strength.requirements.hasLowercase} text="At least one lowercase letter" />
        <RequirementItem met={strength.requirements.hasNumber} text="At least one number" />
      </ul>
    </div>
  );
}

/**
 * Individual password requirement item
 */
function RequirementItem({ met, text }: { met: boolean; text: string }) {
  return (
    <li className={`flex items-center gap-2 ${met ? 'text-success-600' : 'text-slate-500'}`}>
      {met ? (
        <svg
          className="w-4 h-4 flex-shrink-0"
          fill="currentColor"
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      ) : (
        <svg
          className="w-4 h-4 flex-shrink-0"
          fill="none"
          viewBox="0 0 20 20"
          stroke="currentColor"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7" strokeWidth={2} />
        </svg>
      )}
      <span>{text}</span>
    </li>
  );
}

/**
 * Reset Password Form Component
 */
function ResetPasswordForm() {
  const searchParams = useSearchParams();

  const token = searchParams.get('token') || '';

  const [formData, setFormData] = useState<ResetPasswordFormData>({
    token,
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isInvalidToken, setIsInvalidToken] = useState(false);

  // Update token in form data when URL changes
  useEffect(() => {
    setFormData((prev) => ({ ...prev, token }));
  }, [token]);

  // Check if token is missing
  useEffect(() => {
    if (!token) {
      setIsInvalidToken(true);
      setErrors({ token: 'Password reset link is invalid or missing.' });
    }
  }, [token]);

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
    const result = resetPasswordFormSchema.safeParse(formData);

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

      // Additional password strength check
      const strength = calculatePasswordStrength(formData.password);
      if (strength.score < 4) {
        setErrors({
          password: 'Password must meet all requirements',
        });
        return;
      }

      setIsLoading(true);
      setErrors({});

      try {
        const response = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token: formData.token,
            password: formData.password,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          // Handle error response
          if (data.error?.code === 'INVALID_TOKEN' || data.error?.code === 'EXPIRED_TOKEN') {
            setIsInvalidToken(true);
            setErrors({ token: data.error?.message || 'Invalid or expired reset link.' });
          } else if (data.error?.details) {
            // Map field errors from API
            const newErrors: FormErrors = {};
            Object.entries(data.error.details).forEach(([field, messages]) => {
              newErrors[field as keyof FormErrors] = (messages as string[])[0];
            });
            setErrors(newErrors);
          } else {
            setErrors({ general: data.error?.message || 'Failed to reset password. Please try again.' });
          }
          return;
        }

        // Success - show success message
        setIsSuccess(true);
      } catch (error) {
        console.error('Reset password error:', error);
        setErrors({ general: 'An unexpected error occurred. Please try again.' });
      } finally {
        setIsLoading(false);
      }
    },
    [formData, validateForm]
  );

  /**
   * Toggle password visibility
   */
  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const toggleConfirmPasswordVisibility = useCallback(() => {
    setShowConfirmPassword((prev) => !prev);
  }, []);

  /**
   * Eye icon for password visibility toggle
   */
  const EyeIcon = ({ show, toggle }: { show: boolean; toggle: () => void }) => (
    <button
      type="button"
      onClick={toggle}
      className="text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
      aria-label={show ? 'Hide password' : 'Show password'}
    >
      {show ? (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
          />
        </svg>
      ) : (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
          />
        </svg>
      )}
    </button>
  );

  // Show success message after password reset
  if (isSuccess) {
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
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">Password reset successful</h1>
          <p className="mt-2 text-slate-600">
            Your password has been updated. You can now sign in with your new password.
          </p>
        </div>

        {/* Go to login button */}
        <Link
          href="/login?reset=true"
          className="inline-flex items-center justify-center w-full px-6 py-3 text-base font-medium rounded-md bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 transition-colors duration-150 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          Go to login
        </Link>
      </div>
    );
  }

  // Show error message for invalid/expired token
  if (isInvalidToken) {
    return (
      <div className="animate-fade-in">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-error-100 rounded-full flex items-center justify-center mb-4">
            <svg
              className="w-8 h-8 text-error-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">Invalid reset link</h1>
          <p className="mt-2 text-slate-600">
            {errors.token || 'This password reset link is invalid or has expired.'}
          </p>
        </div>

        {/* Request new reset link */}
        <div className="space-y-4">
          <Link
            href="/forgot-password"
            className="inline-flex items-center justify-center w-full px-6 py-3 text-base font-medium rounded-md bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 transition-colors duration-150 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
          >
            Request new reset link
          </Link>
          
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
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Create new password</h1>
        <p className="mt-2 text-slate-600">
          Enter your new password below. Make sure it&apos;s strong and unique.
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

      {/* Reset password form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* New password input */}
        <div>
          <Input
            label="New password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            id="password"
            value={formData.password}
            onChange={handleChange}
            error={errors.password}
            placeholder="Create a strong password"
            autoComplete="new-password"
            required
            fullWidth
            disabled={isLoading}
            rightAddon={
              <EyeIcon show={showPassword} toggle={togglePasswordVisibility} />
            }
          />
          <PasswordStrengthIndicator password={formData.password} />
        </div>

        {/* Confirm password input */}
        <Input
          label="Confirm new password"
          type={showConfirmPassword ? 'text' : 'password'}
          name="confirmPassword"
          id="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          required
          fullWidth
          disabled={isLoading}
          rightAddon={
            <EyeIcon show={showConfirmPassword} toggle={toggleConfirmPasswordVisibility} />
          }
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
          {isLoading ? 'Resetting password...' : 'Reset password'}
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
function ResetPasswordFallback() {
  return (
    <div className="animate-fade-in">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Create new password</h1>
        <p className="mt-2 text-slate-600">
          Enter your new password below. Make sure it&apos;s strong and unique.
        </p>
      </div>
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    </div>
  );
}

/**
 * Reset Password Page with Suspense boundary
 * Required for useSearchParams() in Next.js 14
 */
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordFallback />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
