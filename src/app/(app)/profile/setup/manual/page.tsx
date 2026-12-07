'use client';

/**
 * Manual Profile Entry Page
 * 
 * A comprehensive form for manually entering profile information including
 * name, LinkedIn URL, about me, education, work experience, and skills.
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for: full name, email, LinkedIn URL,
 *        education (multiple entries), work experience (multiple entries), skills (tag input),
 *        and a free-text "About Me" section.
 * - 1.4: THE system SHALL validate that at least one education entry and either work experience
 *        or skills are present before saving.
 * - 8.5: THE system SHALL display toast notifications for success/error states
 */

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, FormError } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { EducationCard, ExperienceCard, SkillsInput } from '@/components/profile';
import type { EducationEntry } from '@/components/profile/EducationCard';
import type { ExperienceEntry } from '@/components/profile/ExperienceCard';
import type { SkillTag } from '@/components/profile/SkillsInput';
import { profileCompleteSchema } from '@/lib/validators/profile';
import { api } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-client';

/**
 * Education entry with local ID for tracking in state
 */
interface LocalEducation extends Omit<EducationEntry, 'id'> {
  localId: string;
  serverId?: string;
}

/**
 * Experience entry with local ID for tracking in state
 */
interface LocalExperience extends Omit<ExperienceEntry, 'id'> {
  localId: string;
  serverId?: string;
}

/**
 * Generate a unique local ID
 */
function generateLocalId(): string {
  return `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Manual Profile Entry Page Component
 */
export default function ManualProfileEntryPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const queryClient = useQueryClient();

  // Form state
  const [name, setName] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [aboutMe, setAboutMe] = useState('');
  const [education, setEducation] = useState<LocalEducation[]>([]);
  const [experience, setExperience] = useState<LocalExperience[]>([]);
  const [skills, setSkills] = useState<SkillTag[]>([]);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Add education entry
  const handleAddEducation = useCallback((data: Omit<EducationEntry, 'id'>) => {
    const newEntry: LocalEducation = {
      ...data,
      localId: generateLocalId(),
    };
    setEducation(prev => [...prev, newEntry]);
    setValidationErrors(prev => ({ ...prev, education: '' }));
  }, []);

  // Remove education entry
  const handleRemoveEducation = useCallback((localId: string) => {
    setEducation(prev => prev.filter(e => e.localId !== localId));
  }, []);

  // Add experience entry
  const handleAddExperience = useCallback((data: Omit<ExperienceEntry, 'id'>) => {
    const newEntry: LocalExperience = {
      ...data,
      localId: generateLocalId(),
    };
    setExperience(prev => [...prev, newEntry]);
    setValidationErrors(prev => ({ ...prev, experience: '' }));
  }, []);

  // Remove experience entry
  const handleRemoveExperience = useCallback((localId: string) => {
    setExperience(prev => prev.filter(e => e.localId !== localId));
  }, []);

  // Handle skills change
  const handleSkillsChange = useCallback((newSkills: SkillTag[]) => {
    setSkills(newSkills);
    setValidationErrors(prev => ({ ...prev, experience: '' }));
  }, []);

  // Validate form before submission
  const validateForm = (): boolean => {
    // Transform data for validation
    const profileData = {
      name: name.trim(),
      linkedinUrl: linkedinUrl.trim() || undefined,
      aboutMe: aboutMe.trim() || undefined,
      education: education.map(e => ({
        institution: e.institution,
        degree: e.degree,
        year: e.year ?? undefined,
      })),
      experience: experience.map(e => ({
        company: e.company,
        role: e.role,
        duration: e.duration ?? undefined,
        industry: e.industry ?? undefined,
      })),
      skills: skills.map(s => s.name),
    };

    const result = profileCompleteSchema.safeParse(profileData);

    if (!result.success) {
      const errors: Record<string, string> = {};
      
      result.error.issues.forEach(issue => {
        const field = issue.path[0] as string;
        if (!errors[field]) {
          errors[field] = issue.message;
        }
      });

      setValidationErrors(errors);
      return false;
    }

    setValidationErrors({});
    return true;
  };

  // Submit profile data
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showError('Please fix the errors below', 'Some required fields are missing or invalid.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Update basic profile info
      await api.put('/users/me', {
        name: name.trim(),
        linkedinUrl: linkedinUrl.trim() || null,
        aboutMe: aboutMe.trim() || null,
      });

      // 2. Add education entries
      for (const edu of education) {
        await api.post('/users/me/education', {
          institution: edu.institution,
          degree: edu.degree,
          year: edu.year,
        });
      }

      // 3. Add experience entries
      for (const exp of experience) {
        await api.post('/users/me/experience', {
          company: exp.company,
          role: exp.role,
          duration: exp.duration,
          industry: exp.industry,
        });
      }

      // 4. Add skills
      if (skills.length > 0) {
        await api.post('/users/me/skills', {
          skills: skills.map(s => s.name),
        });
      }

      // Invalidate user profile cache
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });

      success('Profile created!', 'Your profile has been saved successfully.');
      
      // Redirect to profile page
      router.push('/profile');
    } catch (err) {
      console.error('Error saving profile:', err);
      showError(
        'Failed to save profile',
        err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Create Your Profile</h1>
        <p className="mt-2 text-slate-600">
          Enter your professional background to find relevant startup founders to connect with.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information Section */}
        <Card variant="bordered">
          <Card.Header title="Basic Information" subtitle="Your name and contact details" />
          <Card.Body>
            <div className="space-y-4">
              <Input
                label="Full Name"
                placeholder="e.g., John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={validationErrors.name}
                disabled={isSubmitting}
                fullWidth
                required
              />

              <Input
                label="LinkedIn URL"
                placeholder="https://linkedin.com/in/yourprofile"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                error={validationErrors.linkedinUrl}
                disabled={isSubmitting}
                helperText="Optional. Helps founders learn more about you."
                fullWidth
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  About Me
                </label>
                <textarea
                  placeholder="Tell founders a bit about yourself, your interests, and what you're looking for..."
                  value={aboutMe}
                  onChange={(e) => setAboutMe(e.target.value)}
                  disabled={isSubmitting}
                  rows={4}
                  maxLength={1000}
                  className={`
                    block w-full rounded-md border bg-white px-3 py-2
                    text-sm text-slate-900 placeholder:text-slate-400
                    transition-colors duration-150 ease-in-out
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-0
                    border-slate-300 focus-visible:ring-primary-500 focus-visible:border-primary-500
                    ${isSubmitting ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : ''}
                    resize-none
                  `}
                />
                <p className="mt-1.5 text-sm text-slate-500">
                  Optional. {1000 - aboutMe.length} characters remaining.
                </p>
              </div>
            </div>
          </Card.Body>
        </Card>

        {/* Education Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Education</h2>
              <p className="text-sm text-slate-600">
                Add your educational background. At least one entry is required.
              </p>
            </div>
            <span className="text-sm text-slate-500">
              {education.length} {education.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {/* Error for education */}
          {validationErrors.education && (
            <FormError errors={[validationErrors.education]} compact />
          )}

          {/* Added education entries */}
          {education.length > 0 && (
            <div className="space-y-3">
              {education.map((edu) => (
                <Card key={edu.localId} variant="bordered">
                  <Card.Body className="py-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-slate-900">{edu.degree}</h3>
                        <p className="text-sm text-slate-600">{edu.institution}</p>
                        {edu.year && (
                          <p className="text-sm text-slate-500">Class of {edu.year}</p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveEducation(edu.localId)}
                        disabled={isSubmitting}
                        aria-label="Remove education entry"
                      >
                        <svg className="h-4 w-4 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              ))}
            </div>
          )}

          {/* Add education form */}
          <EducationCard
            mode="add"
            onSave={handleAddEducation}
            isSaving={isSubmitting}
          />
        </div>

        {/* Work Experience Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Work Experience</h2>
              <p className="text-sm text-slate-600">
                Add your work history. Either experience or skills is required.
              </p>
            </div>
            <span className="text-sm text-slate-500">
              {experience.length} {experience.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {/* Error for experience/skills requirement */}
          {validationErrors.experience && (
            <FormError errors={[validationErrors.experience]} compact />
          )}

          {/* Added experience entries */}
          {experience.length > 0 && (
            <div className="space-y-3">
              {experience.map((exp) => (
                <Card key={exp.localId} variant="bordered">
                  <Card.Body className="py-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-slate-900">{exp.role}</h3>
                        <p className="text-sm text-slate-600">{exp.company}</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {exp.duration && (
                            <span className="text-sm text-slate-500">{exp.duration}</span>
                          )}
                          {exp.industry && (
                            <span className="text-sm text-slate-500">• {exp.industry}</span>
                          )}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveExperience(exp.localId)}
                        disabled={isSubmitting}
                        aria-label="Remove experience entry"
                      >
                        <svg className="h-4 w-4 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              ))}
            </div>
          )}

          {/* Add experience form */}
          <ExperienceCard
            mode="add"
            onSave={handleAddExperience}
            isSaving={isSubmitting}
          />
        </div>

        {/* Skills Section */}
        <Card variant="bordered">
          <Card.Header 
            title="Skills" 
            subtitle="Add skills that highlight your expertise. Either skills or work experience is required."
          />
          <Card.Body>
            <SkillsInput
              skills={skills}
              onSkillsChange={handleSkillsChange}
              label=""
              placeholder="Type a skill and press Enter (e.g., JavaScript, Product Management)"
              helperText="Press Enter to add each skill. Skills help match you with relevant founders."
              disabled={isSubmitting}
              maxSkills={20}
            />
          </Card.Body>
        </Card>

        {/* Submit Section */}
        <Card variant="elevated">
          <Card.Body>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-slate-600">
                <p className="font-medium text-slate-700">Profile Requirements:</p>
                <ul className="mt-1 space-y-1">
                  <li className="flex items-center gap-2">
                    <span className={education.length >= 1 ? 'text-success-500' : 'text-slate-400'}>
                      {education.length >= 1 ? '✓' : '○'}
                    </span>
                    At least 1 education entry
                  </li>
                  <li className="flex items-center gap-2">
                    <span className={(experience.length > 0 || skills.length > 0) ? 'text-success-500' : 'text-slate-400'}>
                      {(experience.length > 0 || skills.length > 0) ? '✓' : '○'}
                    </span>
                    Work experience or skills
                  </li>
                </ul>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={isSubmitting}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Saving...' : 'Save Profile'}
                </Button>
              </div>
            </div>
          </Card.Body>
        </Card>
      </form>
    </div>
  );
}
