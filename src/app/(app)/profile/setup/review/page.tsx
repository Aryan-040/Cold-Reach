'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import { useToast } from '@/components/ui/Toast';
import { FormError } from '@/components/ui/FormError';
import { FormWarning } from '@/components/ui/FormWarning';
import { 
  EditableEducationItem, 
  type EditableEducationData 
} from '@/components/profile/EditableEducationItem';
import { 
  EditableExperienceItem, 
  type EditableExperienceData 
} from '@/components/profile/EditableExperienceItem';
import { SkillsInput, type SkillTag } from '@/components/profile/SkillsInput';
import { api } from '@/lib/api';

/**
 * CV Parsing Review Page
 * 
 * Displays parsed CV data in editable form fields with ability to:
 * - Edit all fields (name, email, LinkedIn, education, experience, skills)
 * - Highlight missing fields that couldn&apos;t be parsed
 * - Add/remove education and experience entries
 * - Submit profile to save to database
 * 
 * Requirements Reference:
 * - 1.3: WHEN CV parsing fails to extract a required field, THE system SHALL highlight
 *        the missing field and allow manual entry
 * - 1.2: THE system SHALL provide a form with fields for: full name, email, LinkedIn URL,
 *        education (multiple entries), work experience (multiple entries), skills (tag input)
 * - 1.4: THE system SHALL validate that at least one education entry and either work
 *        experience or skills are present before saving
 */

interface MissingFields {
  name?: boolean;
  email?: boolean;
  linkedinUrl?: boolean;
  education?: Array<{ index: number; fields: Array<'institution' | 'degree' | 'year'> }>;
  experience?: Array<{ index: number; fields: Array<'company' | 'role' | 'duration' | 'industry'> }>;
  skills?: boolean;
}

/**
 * Returns warning styles for fields that couldn&apos;t be parsed
 */
function getMissingFieldStyle(isMissing: boolean): string {
  if (!isMissing) return '';
  return 'border-warning-500 bg-warning-50 focus-visible:ring-warning-500 focus-visible:border-warning-500';
}

export default function ProfileReviewPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { success: toastSuccess, error: toastError } = useToast();

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [education, setEducation] = useState<EditableEducationData[]>([]);
  const [experience, setExperience] = useState<EditableExperienceData[]>([]);
  const [skills, setSkills] = useState<SkillTag[]>([]);
  const [missingFields, setMissingFields] = useState<MissingFields>({});

  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Validation state
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Load parsed CV data from sessionStorage on mount
  useEffect(() => {
    const loadParsedData = () => {
      try {
        // Try to get data from sessionStorage (support both key names for compatibility)
        const storedData = sessionStorage.getItem('parsedCVData') || sessionStorage.getItem('parsedCV');
        const warningsData = sessionStorage.getItem('parsedCVWarnings');
        
        if (storedData) {
          // Parse the raw CV data from the CV parser
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const rawData: any = JSON.parse(storedData);
          
          // Build missing fields based on what wasn&apos;t extracted
          const missing: MissingFields = {};
          if (!rawData.name) missing.name = true;
          if (!rawData.linkedinUrl) missing.linkedinUrl = true;
          if (!rawData.skills || rawData.skills.length === 0) missing.skills = true;
          
          // Check education entries for missing fields
          if (rawData.education && Array.isArray(rawData.education)) {
            const eduMissing: Array<{ index: number; fields: Array<'institution' | 'degree' | 'year'> }> = [];
            rawData.education.forEach((edu: { institution?: string; degree?: string; year?: number | null }, idx: number) => {
              const fields: Array<'institution' | 'degree' | 'year'> = [];
              if (!edu.institution) fields.push('institution');
              if (!edu.degree) fields.push('degree');
              if (!edu.year) fields.push('year');
              if (fields.length > 0) {
                eduMissing.push({ index: idx, fields });
              }
            });
            if (eduMissing.length > 0) missing.education = eduMissing;
          }
          
          // Check experience entries for missing fields
          if (rawData.experience && Array.isArray(rawData.experience)) {
            const expMissing: Array<{ index: number; fields: Array<'company' | 'role' | 'duration' | 'industry'> }> = [];
            rawData.experience.forEach((exp: { company?: string; role?: string; duration?: string | null; industry?: string | null }, idx: number) => {
              const fields: Array<'company' | 'role' | 'duration' | 'industry'> = [];
              if (!exp.company) fields.push('company');
              if (!exp.role) fields.push('role');
              if (!exp.duration) fields.push('duration');
              if (fields.length > 0) {
                expMissing.push({ index: idx, fields });
              }
            });
            if (expMissing.length > 0) missing.experience = expMissing;
          }
          
          // Apply warnings if available
          if (warningsData) {
            const warnings: string[] = JSON.parse(warningsData);
            // Add any warning-indicated fields as missing
            warnings.forEach(warning => {
              const lowerWarning = warning.toLowerCase();
              if (lowerWarning.includes('name')) missing.name = true;
              if (lowerWarning.includes('linkedin')) missing.linkedinUrl = true;
              if (lowerWarning.includes('skill')) missing.skills = true;
            });
          }
          
          // Transform education to expected format
          const educationData: EditableEducationData[] = rawData.education?.length > 0
            ? rawData.education.map((edu: { institution?: string; degree?: string; year?: number | null }) => ({
                institution: edu.institution || '',
                degree: edu.degree || '',
                year: edu.year ?? null,
              }))
            : [{ institution: '', degree: '', year: null }];
          
          // Transform experience to expected format
          const experienceData: EditableExperienceData[] = rawData.experience?.length > 0
            ? rawData.experience.map((exp: { company?: string; role?: string; duration?: string | null; industry?: string | null }) => ({
                company: exp.company || '',
                role: exp.role || '',
                duration: exp.duration ?? null,
                industry: exp.industry ?? null,
              }))
            : [];
          
          // Transform skills to SkillTag format
          const skillsData: SkillTag[] = (rawData.skills || []).map((skill: string) => ({
            name: skill,
          }));
          
          setName(rawData.name || '');
          setEmail(rawData.email || '');
          setLinkedinUrl(rawData.linkedinUrl || '');
          setEducation(educationData);
          setExperience(experienceData);
          setSkills(skillsData);
          setMissingFields(missing);
        } else {
          // Check if there&apos;s data in URL params (fallback)
          const urlData = searchParams.get('data');
          if (urlData) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const data: any = JSON.parse(decodeURIComponent(urlData));
            setName(data.name || '');
            setEmail(data.email || '');
            setLinkedinUrl(data.linkedinUrl || '');
            setEducation(data.education?.length > 0 
              ? data.education 
              : [{ institution: '', degree: '', year: null }]
            );
            setExperience(data.experience?.length > 0 
              ? data.experience 
              : []
            );
            setSkills((data.skills || []).map((s: string) => ({ name: s })));
            setMissingFields(data.missingFields || {});
          } else {
            // No data found - redirect back to upload page
            toastError('No CV data found', 'Please upload your CV first.');
            router.push('/profile/setup');
            return;
          }
        }
      } catch (error) {
        console.error('Failed to parse CV data:', error);
        toastError('Error loading data', 'Failed to load parsed CV data.');
        router.push('/profile/setup');
        return;
      }
      
      setIsLoading(false);
    };

    loadParsedData();
  }, [searchParams, router, toastError]);

  // Education handlers
  const handleEducationChange = (index: number, data: EditableEducationData) => {
    const newEducation = [...education];
    newEducation[index] = data;
    setEducation(newEducation);
  };

  const handleEducationRemove = (index: number) => {
    if (education.length <= 1) {
      toastError('Cannot remove', 'At least one education entry is required.');
      return;
    }
    const newEducation = education.filter((_, i) => i !== index);
    setEducation(newEducation);
  };

  const handleAddEducation = () => {
    setEducation([...education, { institution: '', degree: '', year: null }]);
  };

  // Experience handlers
  const handleExperienceChange = (index: number, data: EditableExperienceData) => {
    const newExperience = [...experience];
    newExperience[index] = data;
    setExperience(newExperience);
  };

  const handleExperienceRemove = (index: number) => {
    const newExperience = experience.filter((_, i) => i !== index);
    setExperience(newExperience);
  };

  const handleAddExperience = () => {
    setExperience([...experience, { company: '', role: '', duration: null, industry: null }]);
  };

  // Skills handlers
  const handleSkillsChange = (newSkills: SkillTag[]) => {
    setSkills(newSkills);
  };

  // Validation
  const validateForm = (): boolean => {
    const errors: string[] = [];

    // Check for at least one valid education entry
    const validEducation = education.filter(e => e.institution.trim() && e.degree.trim());
    if (validEducation.length === 0) {
      errors.push('At least one complete education entry (institution and degree) is required.');
    }

    // Check for work experience OR skills (Requirement 1.4)
    const validExperience = experience.filter(e => e.company.trim() && e.role.trim());
    if (validExperience.length === 0 && skills.length === 0) {
      errors.push('Either work experience or skills must be provided.');
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  // Save profile
  const handleSaveProfile = async () => {
    if (!validateForm()) {
      toastError('Validation Error', 'Please fix the errors before saving.');
      return;
    }

    setIsSaving(true);
    
    try {
      // 1. Update basic user info (name, linkedinUrl)
      await api.put('/users/me', {
        name: name.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
      });

      // 2. Add each education entry
      const validEducation = education.filter(e => e.institution.trim() && e.degree.trim());
      for (const edu of validEducation) {
        await api.post('/users/me/education', {
          institution: edu.institution.trim(),
          degree: edu.degree.trim(),
          year: edu.year,
        });
      }

      // 3. Add each experience entry
      const validExperience = experience.filter(e => e.company.trim() && e.role.trim());
      for (const exp of validExperience) {
        await api.post('/users/me/experience', {
          company: exp.company.trim(),
          role: exp.role.trim(),
          duration: exp.duration?.trim() || null,
          industry: exp.industry?.trim() || null,
        });
      }

      // 4. Add skills
      if (skills.length > 0) {
        const skillNames = skills.map(s => s.name);
        await api.post('/users/me/skills', { skills: skillNames });
      }

      // Clear sessionStorage
      sessionStorage.removeItem('parsedCVData');
      sessionStorage.removeItem('parsedCV');
      sessionStorage.removeItem('parsedCVWarnings');

      toastSuccess('Profile saved!', 'Your profile has been created successfully.');
      
      // Redirect to profile page
      router.push('/profile');
    } catch (error) {
      console.error('Failed to save profile:', error);
      toastError('Save failed', 'Failed to save your profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Get missing fields for education/experience
  const getEducationMissingFields = (index: number): Array<'institution' | 'degree' | 'year'> => {
    const eduMissing = missingFields.education?.find(e => e.index === index);
    return eduMissing?.fields || [];
  };

  const getExperienceMissingFields = (index: number): Array<'company' | 'role' | 'duration' | 'industry'> => {
    const expMissing = missingFields.experience?.find(e => e.index === index);
    return expMissing?.fields || [];
  };

  if (isLoading) {
    return <LoadingOverlay message="Loading CV data..." />;
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Review Your Profile</h1>
        <p className="mt-2 text-slate-600">
          We&apos;ve extracted the following information from your CV. Please review and edit as needed.
        </p>
        
        {/* Warning about missing fields */}
        {Object.keys(missingFields).length > 0 && (
          <FormWarning
            title="Some fields couldn't be extracted"
            warnings="Fields highlighted in yellow/orange couldn't be automatically extracted from your CV. Please fill them in manually."
            className="mt-4"
          />
        )}
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <FormError
          errors={validationErrors}
          className="mb-6"
        />
      )}

      {/* Basic Information */}
      <Card variant="bordered" className="mb-6">
        <Card.Header title="Basic Information" subtitle="Your personal details" />
        <Card.Body>
          <div className="space-y-4">
            {/* Name */}
            <div>
              <Input
                label="Full Name"
                placeholder="e.g., Rahul Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                fullWidth
                className={getMissingFieldStyle(!!missingFields.name)}
              />
              {missingFields.name && (
                <p className="mt-1 text-xs text-warning-600 flex items-center gap-1">
                  <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                  This field couldn&apos;t be extracted. Please enter manually.
                </p>
              )}
            </div>

            {/* Email (read-only - comes from auth) */}
            <div>
              <Input
                label="Email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                fullWidth
                disabled
                helperText="Email is linked to your account and cannot be changed here."
              />
            </div>

            {/* LinkedIn URL */}
            <div>
              <Input
                label="LinkedIn URL"
                placeholder="https://linkedin.com/in/yourprofile"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                fullWidth
                className={getMissingFieldStyle(!!missingFields.linkedinUrl)}
              />
              {missingFields.linkedinUrl && (
                <p className="mt-1 text-xs text-warning-600 flex items-center gap-1">
                  <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                  This field couldn&apos;t be extracted. Please enter manually.
                </p>
              )}
            </div>
          </div>
        </Card.Body>
      </Card>

      {/* Education */}
      <Card variant="bordered" className="mb-6">
        <Card.Header 
          title="Education" 
          subtitle="Your educational background"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddEducation}
              icon={
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              }
            >
              Add
            </Button>
          }
        />
        <Card.Body>
          {education.length === 0 ? (
            <div className="text-center py-8">
              <svg className="mx-auto h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
              <p className="mt-2 text-sm text-slate-500">No education entries yet.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddEducation}
                className="mt-4"
              >
                Add Education
              </Button>
            </div>
          ) : (
            education.map((edu, index) => (
              <EditableEducationItem
                key={index}
                data={edu}
                index={index}
                missingFields={getEducationMissingFields(index)}
                onChange={handleEducationChange}
                onRemove={handleEducationRemove}
                canRemove={education.length > 1}
              />
            ))
          )}
        </Card.Body>
      </Card>

      {/* Experience */}
      <Card variant="bordered" className="mb-6">
        <Card.Header 
          title="Work Experience" 
          subtitle="Your professional experience"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddExperience}
              icon={
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              }
            >
              Add
            </Button>
          }
        />
        <Card.Body>
          {experience.length === 0 ? (
            <div className="text-center py-8">
              <svg className="mx-auto h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <p className="mt-2 text-sm text-slate-500">No work experience entries yet.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddExperience}
                className="mt-4"
              >
                Add Experience
              </Button>
            </div>
          ) : (
            experience.map((exp, index) => (
              <EditableExperienceItem
                key={index}
                data={exp}
                index={index}
                missingFields={getExperienceMissingFields(index)}
                onChange={handleExperienceChange}
                onRemove={handleExperienceRemove}
                canRemove={true}
              />
            ))
          )}
        </Card.Body>
      </Card>

      {/* Skills */}
      <Card variant="bordered" className="mb-8">
        <Card.Header title="Skills" subtitle="Your technical and professional skills" />
        <Card.Body>
          <SkillsInput
            skills={skills}
            onSkillsChange={handleSkillsChange}
            label=""
            placeholder="Type a skill and press Enter (e.g., JavaScript, React, Python)"
            error={missingFields.skills ? "Skills couldn't be extracted. Please enter manually." : undefined}
          />
        </Card.Body>
      </Card>

      {/* Action Buttons */}
      <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200">
        <Button
          variant="outline"
          onClick={() => router.push('/profile/setup')}
          disabled={isSaving}
        >
          Back to Upload
        </Button>
        
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={() => router.push('/profile')}
            disabled={isSaving}
          >
            Skip for Now
          </Button>
          <Button
            variant="primary"
            onClick={handleSaveProfile}
            loading={isSaving}
          >
            Save Profile
          </Button>
        </div>
      </div>
    </div>
  );
}
