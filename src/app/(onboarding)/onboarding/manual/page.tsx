'use client';

/**
 * Onboarding Manual Entry Page
 * 
 * Allows users to manually enter their profile information
 * instead of uploading a resume.
 * 
 * Requirements Reference:
 * - 1.2: User can manually enter profile information
 */

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft,
  Check,
  Plus, 
  Trash2, 
  Zap,
  GraduationCap,
  Briefcase,
  Lightbulb,
  Loader2
} from 'lucide-react';
import { Button, Input, useToast } from '@/components/ui';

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

export default function OnboardingManualPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [education, setEducation] = useState<EducationEntry[]>([
    { institution: '', degree: '', year: null }
  ]);
  const [experience, setExperience] = useState<ExperienceEntry[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');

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
    const validEducation = education.filter(e => e.institution && e.degree);
    
    if (validEducation.length === 0) {
      showError('Missing education', 'Please add at least one education entry with institution and degree.');
      return;
    }

    const validExperience = experience.filter(e => e.company && e.role);

    if (validExperience.length === 0 && skills.length === 0) {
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
      for (const edu of validEducation) {
        await fetch('/api/users/me/education', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(edu),
        });
      }

      // Add experience entries
      for (const exp of validExperience) {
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

      success('Profile saved!', 'You can now browse founders and start reaching out.');
      router.push('/founders');
    } catch (err) {
      showError('Failed to save', err instanceof Error ? err.message : 'Please try again');
    } finally {
      setIsSaving(false);
    }
  }, [name, linkedinUrl, education, experience, skills, router, success, showError]);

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
          Back to upload
        </button>
      </header>

      {/* Main content */}
      <main className="max-w-2xl mx-auto px-6 py-12">
        <div className="text-center mb-10">
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Tell us about yourself
          </h1>
          <p className="mt-2 text-slate-500">
            Enter your details so we can match you with the right founders.
          </p>
        </div>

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
              label="LinkedIn URL (optional)"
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
              Education <span className="text-red-500">*</span>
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
            {education.map((edu, index) => (
              <div key={index} className="bg-white rounded-xl border border-slate-200 p-4">
                {education.length > 1 && (
                  <div className="flex justify-end mb-2">
                    <button
                      onClick={() => removeEducation(index)}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Institution"
                    value={edu.institution}
                    onChange={(e) => updateEducation(index, 'institution', e.target.value)}
                    placeholder="University name"
                    fullWidth
                    required
                  />
                  <Input
                    label="Degree"
                    value={edu.degree}
                    onChange={(e) => updateEducation(index, 'degree', e.target.value)}
                    placeholder="B.Tech, MBA, etc."
                    fullWidth
                    required
                  />
                  <Input
                    label="Year (optional)"
                    type="number"
                    value={edu.year?.toString() || ''}
                    onChange={(e) => updateEducation(index, 'year', e.target.value ? parseInt(e.target.value) : null)}
                    placeholder="2020"
                    fullWidth
                  />
                </div>
              </div>
            ))}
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
                      label="Duration (optional)"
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
                placeholder="Add a skill (e.g., React, Python, ML)"
                fullWidth
              />
              <Button variant="outline" onClick={addSkill}>
                Add
              </Button>
            </div>
          </div>
        </section>

        {/* Helper text */}
        <div className="mb-8 text-center text-sm text-slate-500">
          <p>Add at least one education entry and either work experience or skills to continue.</p>
        </div>

        {/* Save button */}
        <div className="flex justify-center">
          <Button
            variant="primary"
            size="lg"
            onClick={handleSave}
            loading={isSaving}
            className="px-12"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check className="h-5 w-5 mr-2" />
                Save & Find Founders
              </>
            )}
          </Button>
        </div>
      </main>
    </div>
  );
}
