'use client';

import React, { useState, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, Input, Spinner } from '@/components/ui';
import { registerSchema } from '@/lib/validators/auth';
import { z } from 'zod';

/**
 * Registration Page
 * 
 * Provides email/password registration with:
 * - Name, email, password, confirm password inputs
 * - Password strength indicator
 * - Client-side validation using registerSchema
 * - Integration with POST /api/auth/register endpoint
 * - Redirect to login on success
 * 
 * Requirements Reference:
 * - 6.1: THE system SHALL provide email/password registration with email verification
 * - 8.5: THE system SHALL display toast notifications for success/error states
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 */

// Extended schema with confirm password validation
const registerFormSchema = registerSchema
  .extend({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerFormSchema>;

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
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
 * Registration Page Component
 */
function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formData, setFormData] = useState<RegisterFormData>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
    const result = registerFormSchema.safeParse(formData);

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
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          // Handle error response
          if (data.error?.code === 'DUPLICATE_EMAIL') {
            setErrors({ email: 'An account with this email already exists' });
          } else if (data.error?.details) {
            // Map field errors from API
            const newErrors: FormErrors = {};
            Object.entries(data.error.details).forEach(([field, messages]) => {
              newErrors[field as keyof FormErrors] = (messages as string[])[0];
            });
            setErrors(newErrors);
          } else {
            setErrors({ general: data.error?.message || 'Registration failed. Please try again.' });
          }
          return;
        }

        // Success - redirect to login with success message
        const redirectTo = searchParams.get('redirect') || '/login';
        router.push(`${redirectTo}?registered=true`);
      } catch (error) {
        console.error('Registration error:', error);
        setErrors({ general: 'An unexpected error occurred. Please try again.' });
      } finally {
        setIsLoading(false);
      }
    },
    [formData, validateForm, router, searchParams]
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
  const EyeIcon = ({ show }: { show: boolean }) => (
    <button
      type="button"
      onClick={show ? togglePasswordVisibility : toggleConfirmPasswordVisibility}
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

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Create your account</h1>
        <p className="mt-2 text-slate-600">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus-visible:underline"
          >
            Sign in
          </Link>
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

      {/* Registration form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Name input */}
        <Input
          label="Full name"
          type="text"
          name="name"
          id="name"
          value={formData.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="John Doe"
          autoComplete="name"
          required
          fullWidth
          disabled={isLoading}
        />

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

        {/* Password input */}
        <div>
          <Input
            label="Password"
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
            rightAddon={<EyeIcon show={showPassword} />}
          />
          <PasswordStrengthIndicator password={formData.password} />
        </div>

        {/* Confirm password input */}
        <Input
          label="Confirm password"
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
          rightAddon={<EyeIcon show={showConfirmPassword} />}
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
          {isLoading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      {/* Terms notice */}
      <p className="mt-6 text-center text-sm text-slate-500">
        By creating an account, you agree to our{' '}
        <Link
          href="/terms"
          className="font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus-visible:underline"
        >
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link
          href="/privacy"
          className="font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus-visible:underline"
        >
          Privacy Policy
        </Link>
      </p>
    </div>
  );
}

/**
 * Loading fallback for Suspense
 */
function RegisterPageFallback() {
  return (
    <div className="animate-fade-in">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Create your account</h1>
        <p className="mt-2 text-slate-600">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus-visible:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    </div>
  );
}

/**
 * Registration Page with Suspense boundary
 * Required for useSearchParams() in Next.js 14
 */
export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterPageFallback />}>
      <RegisterForm />
    </Suspense>
  );
}
