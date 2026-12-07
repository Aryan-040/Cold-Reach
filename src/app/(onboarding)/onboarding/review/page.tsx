'use client';

/**
 * Onboarding Review Page
 * 
 * Shows parsed CV data for the user to review and edit before saving.
 * 
 * Requirements Reference:
 * - 1.3: WHEN CV parsing fails to extract a required field, THE system SHALL highlight
 *        the missing field and allow manual entry.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Check, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  Zap,
  GraduationCap,
  Briefcase,
  Lightbulb,
  ArrowLeft,
  Loader2
} from 'lucide-react';
import { Button, Input, useToast } from '@/components/ui';
import { ParsedCVData } from '@/components/profile';

interface EducationEntry {
  institution: string;
  degree: string;
  year: number | null;
}

interface ExperienceEntry {
  company: string;
  role: string;
  duration: string | null;
}

export default function OnboardingReviewPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [education, setEducation] = useState<EducationEntry[]>([]);
  const [experience, setExperience] = useState<ExperienceEntry[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');

  // Load parsed data from sessionStorage
  useEffect(() => {
    const parsedData = sessionStorage.getItem('parsedCV');
    const parsedWarnings = sessionStorage.getItem('parsedCVWarnings');

    if (!parsedData) {
      router.push('/onboarding');
      return;
    }

    try {
      const data: ParsedCVData = JSON.parse(parsedData);
      setName(data.name || '');
      setEmail(data.email || '');
      setLinkedinUrl(data.linkedinUrl || '');
      setEducation(data.education || []);
      setExperience(data.experience || []);
      setSkills(data.skills || []);

      if (parsedWarnings) {
        setWarnings(JSON.parse(parsedWarnings));
      }
    } catch {
      router.push('/onboarding');
      return;
    }

    setIsLoading(false);
  }, [router]);

  // Education handlers
  const addEducation = useCallback(() => {
    setEducation(prev => [...prev, { institution: '', degree: '', year: null }]);
  }, []);

  const updateEducation = useCallback((index: number, field: keyof EducationEntry, value: string | number | null) => {
    setEducation(prev => prev.map((edu, i) => 
      i === index ? { ...edu, [field]: value } : edu
    ));
  }, []);

  const removeEducation = useCallback((index: number) => {
    setEducation(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Experience handlers
  const addExperience = useCallback(() => {
    setExperience(prev => [...prev, { company: '', role: '', duration: null }]);
  }, []);

  const updateExperience = useCallback((index: number, field: keyof ExperienceEntry, value: string | null) => {
    setExperience(prev => prev.map((exp, i) => 
      i === index ? { ...exp, [field]: value } : exp
    ));
  }, []);

  const removeExperience = useCallback((index: number) => {
    setExperience(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Skills handlers
  const addSkill = useCallback(() => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills(prev => [...prev, newSkill.trim()]);
      setNewSkill('');
    }
  }, [newSkill, skills]);

  const removeSkill = useCallback((skill: string) => {
    setSkills(prev => prev.filter(s => s !== skill));
  }, []);

  // Save profile
  const handleSave = useCallback(async () => {
    // Validate required fields
    if (education.length === 0) {
      showError('Missing education', 'Please add at least one education entry.');
      return;
    }

    if (experience.length === 0 && skills.length === 0) {
      showError('Missing experience or skills', 'Please add work experience or skills.');
      return;
    }

    setIsSaving(true);

    try {
      // Update basic profile
      const profileResponse = await fetch('/api/users/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || undefined,
          linkedinUrl: linkedinUrl || null,
        }),
      });

      if (!profileResponse.ok) {
        throw new Error('Failed to update profile');
      }

      // Add education entries
      for (const edu of education.filter(e => e.institution && e.degree)) {
        await fetch('/api/users/me/education', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(edu),
        });
      }

      // Add experience entries
      for (const exp of experience.filter(e => e.company && e.role)) {
        await fetch('/api/users/me/experience', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(exp),
        });
      }

      // Add skills
      if (skills.length > 0) {
        await fetch('/api/users/me/skills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ skills }),
        });
      }

      // Clear session storage
      sessionStorage.removeItem('parsedCV');
      sessionStorage.removeItem('parsedCVWarnings');

      success('Profile saved!', 'You can now browse founders and start reaching out.');
      router.push('/founders');
    } catch (err) {
      showError('Failed to save', err instanceof Error ? err.message : 'Please try again');
    } finally {
      setIsSaving(false);
    }
  }, [name, linkedinUrl, education, experience, skills, router, success, showError]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-600">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-slate-900">ColdReach</span>
        </div>
        <button
          onClick={() => router.push('/onboarding')}
          className="text-sm text-slate-500 hover:text-slate-700 transition-colors inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      </header>

      {/* Main content */}
      <main className="max-w-2xl mx-auto px-6 py-12">
        <div className="text-center mb-10">
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Review your profile
          </h1>
          <p className="mt-2 text-slate-500">
            Make sure everything looks right before we find your matches.
          </p>
        </div>

        {/* Warnings */}
        {warnings.length > 0 && (
          <div className="mb-8 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-amber-800">Some fields need attention</p>
                <ul className="mt-2 text-sm text-amber-700 space-y-1">
                  {warnings.map((warning, i) => (
                    <li key={i}>• {warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Basic Info */}
        <section className="mb-8">
          <h2 className="text-lg font-medium text-slate-900 mb-4">Basic Info</h2>
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              fullWidth
            />
            <Input
              label="Email"
              value={email}
              disabled
              placeholder="From your account"
              fullWidth
            />
            <Input
              label="LinkedIn URL"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/yourprofile"
              fullWidth
            />
          </div>
        </section>

        {/* Education */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-slate-900 flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-slate-400" />
              Education
            </h2>
            <button
              onClick={addEducation}
              className="text-sm text-primary-600 hover:text-primary-700 inline-flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          <div className="space-y-4">
            {education.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-slate-300 p-6 text-center">
                <p className="text-slate-500 text-sm">No education entries yet</p>
                <button
                  onClick={addEducation}
                  className="mt-2 text-sm text-primary-600 hover:text-primary-700"
                >
                  Add your first education
                </button>
              </div>
            ) : (
              education.map((edu, index) => (
                <div key={index} className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex justify-end mb-2">
                    <button
                      onClick={() => removeEducation(index)}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Institution"
                      value={edu.institution}
                      onChange={(e) => updateEducation(index, 'institution', e.target.value)}
                      placeholder="University name"
                      fullWidth
                    />
                    <Input
                      label="Degree"
                      value={edu.degree}
                      onChange={(e) => updateEducation(index, 'degree', e.target.value)}
                      placeholder="B.Tech, MBA, etc."
                      fullWidth
                    />
                    <Input
                      label="Year"
                      type="number"
                      value={edu.year?.toString() || ''}
                      onChange={(e) => updateEducation(index, 'year', e.target.value ? parseInt(e.target.value) : null)}
                      placeholder="2020"
                      fullWidth
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Experience */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-slate-900 flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-slate-400" />
              Work Experience
            </h2>
            <button
              onClick={addExperience}
              className="text-sm text-primary-600 hover:text-primary-700 inline-flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          <div className="space-y-4">
            {experience.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-slate-300 p-6 text-center">
                <p className="text-slate-500 text-sm">No work experience yet</p>
                <button
                  onClick={addExperience}
                  className="mt-2 text-sm text-primary-600 hover:text-primary-700"
                >
                  Add your first role
                </button>
              </div>
            ) : (
              experience.map((exp, index) => (
                <div key={index} className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex justify-end mb-2">
                    <button
                      onClick={() => removeExperience(index)}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Company"
                      value={exp.company}
                      onChange={(e) => updateExperience(index, 'company', e.target.value)}
                      placeholder="Company name"
                      fullWidth
                    />
                    <Input
                      label="Role"
                      value={exp.role}
                      onChange={(e) => updateExperience(index, 'role', e.target.value)}
                      placeholder="Software Engineer"
                      fullWidth
                    />
                    <Input
                      label="Duration"
                      value={exp.duration || ''}
                      onChange={(e) => updateExperience(index, 'duration', e.target.value || null)}
                      placeholder="2020-2023"
                      fullWidth
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Skills */}
        <section className="mb-10">
          <h2 className="text-lg font-medium text-slate-900 flex items-center gap-2 mb-4">
            <Lightbulb className="h-5 w-5 text-slate-400" />
            Skills
          </h2>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex flex-wrap gap-2 mb-4">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-primary-50 text-primary-700 rounded-full text-sm"
                >
                  {skill}
                  <button
                    onClick={() => removeSkill(skill)}
                    className="ml-1 hover:text-primary-900"
                  >
                    ×
                  </button>
                </span>
              ))}
              {skills.length === 0 && (
                <p className="text-slate-400 text-sm">No skills added yet</p>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                placeholder="Add a skill"
                fullWidth
              />
              <Button variant="outline" onClick={addSkill}>
                Add
              </Button>
            </div>
          </div>
        </section>

        {/* Save button */}
        <div className="flex justify-center">
          <Button
            variant="primary"
            size="lg"
            onClick={handleSave}
            loading={isSaving}
            className="px-12"
          >
            <Check className="h-5 w-5 mr-2" />
            Save & Find Founders
          </Button>
        </div>
      </main>
    </div>
  );
}
