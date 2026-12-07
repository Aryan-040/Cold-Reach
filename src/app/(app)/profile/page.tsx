"use client";

/**
 * Profile Edit Page
 *
 * Requirements Reference:
 * - 1.5: WHILE the user is logged in, THE system SHALL allow editing of any profile field at any time.
 * - 1.2: Manual entry form with fields for: full name, email, LinkedIn URL, education,
 *        work experience, skills, and "About Me" section.
 * - 1.4: Validation requiring at least one education entry and either work experience or skills.
 *
 * Features:
 * - View/Edit mode toggle
 * - Editable sections: Basic info, Education, Experience, Skills
 * - Optimistic updates with save button
 * - Incomplete profile banner
 */

import React, { useState, useCallback, useEffect, useMemo } from "react";
import {
  useUser,
  useUpdateUser,
  type UserProfile,
  type Education,
  type WorkExperience,
  type Skill,
} from "@/hooks/useUser";
import {
  Button,
  Input,
  Card,
  SkeletonProfile,
  useToast,
  EducationCard,
  ExperienceCard,
  SkillsInput,
  FormError,
} from "@/components";
import type { EducationEntry, ExperienceEntry, SkillTag } from "@/components/profile";

// =============================================================================
// Types
// =============================================================================

interface EditableEducation extends Omit<Education, "id"> {
  id?: string;
  tempId?: string;
}

interface EditableExperience extends Omit<WorkExperience, "id"> {
  id?: string;
  tempId?: string;
}

// =============================================================================
// Profile Completeness Check
// =============================================================================

function isProfileComplete(user: UserProfile | undefined): boolean {
  if (!user) return false;

  const hasName = !!user.name;
  const hasEducation = user.education && user.education.length > 0;
  const hasExperienceOrSkills =
    (user.experience && user.experience.length > 0) ||
    (user.skills && user.skills.length > 0);

  return hasName && hasEducation && hasExperienceOrSkills;
}

function getMissingFields(user: UserProfile | undefined): string[] {
  if (!user) return ["profile data"];

  const missing: string[] = [];
  if (!user.name) missing.push("name");
  if (!user.education || user.education.length === 0) missing.push("education");
  if (
    (!user.experience || user.experience.length === 0) &&
    (!user.skills || user.skills.length === 0)
  ) {
    missing.push("work experience or skills");
  }

  return missing;
}

// =============================================================================
// Incomplete Profile Banner
// =============================================================================

function IncompleteProfileBanner({
  missingFields,
}: {
  missingFields: string[];
}) {
  return (
    <div className="rounded-lg border border-warning-200 bg-warning-50 p-4 mb-6">
      <div className="flex items-start gap-3">
        <svg
          className="h-5 w-5 text-warning-500 mt-0.5 flex-shrink-0"
          fill="currentColor"
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
            clipRule="evenodd"
          />
        </svg>
        <div>
          <h3 className="text-sm font-medium text-warning-800">
            Complete your profile to find better matches
          </h3>
          <p className="mt-1 text-sm text-warning-700">
            Missing: {missingFields.join(", ")}. Complete your profile to
            improve founder matching and generate more personalized emails.
          </p>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Profile Header Component (View Mode)
// =============================================================================

interface ProfileHeaderProps {
  user: UserProfile;
  isEditing: boolean;
  onToggleEdit: () => void;
  isSaving: boolean;
}

function ProfileHeader({
  user,
  isEditing,
  onToggleEdit,
  isSaving,
}: ProfileHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div className="flex items-center gap-4">
        {/* Avatar placeholder */}
        <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-xl">
          {user.name
            ? user.name.charAt(0).toUpperCase()
            : user.email.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user.name || "No name set"}
          </h1>
          <p className="text-sm text-slate-500">{user.email}</p>
          {user.linkedinUrl && (
            <a
              href={user.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1 mt-1"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
              </svg>
              LinkedIn Profile
            </a>
          )}
        </div>
      </div>
      <Button
        variant={isEditing ? "secondary" : "primary"}
        onClick={onToggleEdit}
        disabled={isSaving}
      >
        {isEditing ? "Cancel" : "Edit Profile"}
      </Button>
    </div>
  );
}

// =============================================================================
// Basic Info View
// =============================================================================

function BasicInfoView({ user }: { user: UserProfile }) {
  return (
    <Card className="mb-6">
      <Card.Header title="Basic Information" />
      <Card.Body>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-slate-500">Full Name</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {user.name || "Not set"}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Email</dt>
            <dd className="mt-1 text-sm text-slate-900">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">LinkedIn URL</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {user.linkedinUrl || "Not set"}
            </dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-sm font-medium text-slate-500">About Me</dt>
            <dd className="mt-1 text-sm text-slate-900 whitespace-pre-wrap">
              {user.aboutMe || "Not set"}
            </dd>
          </div>
        </dl>
      </Card.Body>
    </Card>
  );
}

// =============================================================================
// Basic Info Edit Form
// =============================================================================

interface BasicInfoEditProps {
  user: UserProfile;
  formData: {
    name: string;
    linkedinUrl: string;
    aboutMe: string;
  };
  onFormChange: (field: string, value: string) => void;
}

function BasicInfoEdit({ user, formData, onFormChange }: BasicInfoEditProps) {
  return (
    <Card className="mb-6">
      <Card.Header title="Basic Information" />
      <Card.Body>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            value={formData.name}
            onChange={(e) => onFormChange("name", e.target.value)}
            placeholder="Enter your full name"
            fullWidth
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Email
            </label>
            <p className="text-sm text-slate-500 py-2">
              {user.email} (cannot be changed)
            </p>
          </div>
          <Input
            label="LinkedIn URL"
            value={formData.linkedinUrl}
            onChange={(e) => onFormChange("linkedinUrl", e.target.value)}
            placeholder="https://linkedin.com/in/username"
            fullWidth
          />
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              About Me
            </label>
            <textarea
              value={formData.aboutMe}
              onChange={(e) => onFormChange("aboutMe", e.target.value)}
              rows={4}
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:border-primary-500"
              placeholder="Tell us about yourself, your interests, and what you're looking for..."
            />
          </div>
        </div>
      </Card.Body>
    </Card>
  );
}

// =============================================================================
// Education View
// =============================================================================

function EducationView({ education }: { education: Education[] }) {
  return (
    <Card className="mb-6">
      <Card.Header title="Education" />
      <Card.Body>
        {education.length === 0 ? (
          <p className="text-sm text-slate-500">
            No education entries added yet.
          </p>
        ) : (
          <ul className="space-y-4">
            {education.map((edu) => (
              <li key={edu.id} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                  <svg
                    className="w-4 h-4 text-slate-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 14l9-5-9-5-9 5 9 5z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-slate-900">{edu.institution}</p>
                  <p className="text-sm text-slate-600">{edu.degree}</p>
                  {edu.year && (
                    <p className="text-sm text-slate-500">{edu.year}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card.Body>
    </Card>
  );
}

// =============================================================================
// Education Edit Section
// =============================================================================

interface EducationEditProps {
  editableEducation: EditableEducation[];
  onAddEducation: () => void;
  onUpdateEducation: (index: number, data: Omit<EducationEntry, "id">) => void;
  onRemoveEducation: (index: number) => void;
}

function EducationEdit({
  editableEducation,
  onAddEducation,
  onUpdateEducation,
  onRemoveEducation,
}: EducationEditProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const handleSave = (index: number, data: Omit<EducationEntry, "id">) => {
    onUpdateEducation(index, data);
    setEditingIndex(null);
  };

  const handleAddSave = (data: Omit<EducationEntry, "id">) => {
    onUpdateEducation(editableEducation.length, data);
    onAddEducation();
    setShowAddForm(false);
  };

  return (
    <Card className="mb-6">
      <Card.Header
        title="Education"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowAddForm(true)}
            disabled={showAddForm}
          >
            + Add Education
          </Button>
        }
      />
      <Card.Body>
        {editableEducation.length === 0 && !showAddForm ? (
          <p className="text-sm text-slate-500">
            No education entries. Click &quot;Add Education&quot; to add one.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Existing education entries */}
            {editableEducation.map((edu, index) => (
              <div
                key={edu.id || edu.tempId}
                className="border border-slate-200 rounded-lg p-4"
              >
                {editingIndex === index ? (
                  <EducationCard
                    mode="edit"
                    education={{
                      id: edu.id,
                      institution: edu.institution,
                      degree: edu.degree,
                      year: edu.year,
                    }}
                    onSave={(data) => handleSave(index, data)}
                    onCancel={() => setEditingIndex(null)}
                    onDelete={() => {
                      onRemoveEducation(index);
                      setEditingIndex(null);
                    }}
                  />
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <svg
                          className="w-4 h-4 text-slate-500"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 14l9-5-9-5-9 5 9 5z"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">
                          {edu.institution || "No institution"}
                        </p>
                        <p className="text-sm text-slate-600">
                          {edu.degree || "No degree"}
                        </p>
                        {edu.year && (
                          <p className="text-sm text-slate-500">{edu.year}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingIndex(index)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onRemoveEducation(index)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Add new education form */}
            {showAddForm && (
              <div className="border border-dashed border-slate-300 rounded-lg p-4">
                <EducationCard
                  mode="add"
                  onSave={handleAddSave}
                  onCancel={() => setShowAddForm(false)}
                />
              </div>
            )}
          </div>
        )}
      </Card.Body>
    </Card>
  );
}

// =============================================================================
// Experience View
// =============================================================================

function ExperienceView({ experience }: { experience: WorkExperience[] }) {
  return (
    <Card className="mb-6">
      <Card.Header title="Work Experience" />
      <Card.Body>
        {experience.length === 0 ? (
          <p className="text-sm text-slate-500">
            No work experience entries added yet.
          </p>
        ) : (
          <ul className="space-y-4">
            {experience.map((exp) => (
              <li key={exp.id} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                  <svg
                    className="w-4 h-4 text-slate-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-slate-900">{exp.role}</p>
                  <p className="text-sm text-slate-600">{exp.company}</p>
                  {exp.duration && (
                    <p className="text-sm text-slate-500">{exp.duration}</p>
                  )}
                  {exp.industry && (
                    <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">
                      {exp.industry}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card.Body>
    </Card>
  );
}

// =============================================================================
// Experience Edit Section
// =============================================================================

interface ExperienceEditProps {
  editableExperience: EditableExperience[];
  onAddExperience: () => void;
  onUpdateExperience: (
    index: number,
    data: Omit<ExperienceEntry, "id">
  ) => void;
  onRemoveExperience: (index: number) => void;
}

function ExperienceEdit({
  editableExperience,
  onAddExperience,
  onUpdateExperience,
  onRemoveExperience,
}: ExperienceEditProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const handleSave = (index: number, data: Omit<ExperienceEntry, "id">) => {
    onUpdateExperience(index, data);
    setEditingIndex(null);
  };

  const handleAddSave = (data: Omit<ExperienceEntry, "id">) => {
    onUpdateExperience(editableExperience.length, data);
    onAddExperience();
    setShowAddForm(false);
  };

  return (
    <Card className="mb-6">
      <Card.Header
        title="Work Experience"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowAddForm(true)}
            disabled={showAddForm}
          >
            + Add Experience
          </Button>
        }
      />
      <Card.Body>
        {editableExperience.length === 0 && !showAddForm ? (
          <p className="text-sm text-slate-500">
            No experience entries. Click &quot;Add Experience&quot; to add one.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Existing experience entries */}
            {editableExperience.map((exp, index) => (
              <div
                key={exp.id || exp.tempId}
                className="border border-slate-200 rounded-lg p-4"
              >
                {editingIndex === index ? (
                  <ExperienceCard
                    mode="edit"
                    experience={{
                      id: exp.id,
                      company: exp.company,
                      role: exp.role,
                      duration: exp.duration,
                      industry: exp.industry,
                    }}
                    onSave={(data) => handleSave(index, data)}
                    onCancel={() => setEditingIndex(null)}
                    onDelete={() => {
                      onRemoveExperience(index);
                      setEditingIndex(null);
                    }}
                  />
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <svg
                          className="w-4 h-4 text-slate-500"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">
                          {exp.role || "No role"}
                        </p>
                        <p className="text-sm text-slate-600">
                          {exp.company || "No company"}
                        </p>
                        {exp.duration && (
                          <p className="text-sm text-slate-500">{exp.duration}</p>
                        )}
                        {exp.industry && (
                          <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">
                            {exp.industry}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingIndex(index)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onRemoveExperience(index)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Add new experience form */}
            {showAddForm && (
              <div className="border border-dashed border-slate-300 rounded-lg p-4">
                <ExperienceCard
                  mode="add"
                  onSave={handleAddSave}
                  onCancel={() => setShowAddForm(false)}
                />
              </div>
            )}
          </div>
        )}
      </Card.Body>
    </Card>
  );
}

// =============================================================================
// Skills View
// =============================================================================

function SkillsView({ skills }: { skills: Skill[] }) {
  return (
    <Card className="mb-6">
      <Card.Header title="Skills" />
      <Card.Body>
        {skills.length === 0 ? (
          <p className="text-sm text-slate-500">No skills added yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill.id}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-700"
              >
                {skill.name}
              </span>
            ))}
          </div>
        )}
      </Card.Body>
    </Card>
  );
}

// =============================================================================
// Skills Edit Section
// =============================================================================

interface SkillsEditProps {
  skills: SkillTag[];
  onSkillsChange: (skills: SkillTag[]) => void;
}

function SkillsEdit({ skills, onSkillsChange }: SkillsEditProps) {
  return (
    <Card className="mb-6">
      <Card.Header title="Skills" />
      <Card.Body>
        <SkillsInput
          skills={skills}
          onSkillsChange={onSkillsChange}
          label=""
          placeholder="Type a skill and press Enter"
          helperText="Skills help match you with founders who share similar expertise. Press Enter or Tab to add a skill."
        />
      </Card.Body>
    </Card>
  );
}

// =============================================================================
// Main Profile Page Component
// =============================================================================

export default function ProfilePage() {
  const { data: user, isLoading, error } = useUser();
  const { mutate: updateUser, isPending: isSaving } = useUpdateUser();
  const { success, error: showError } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    linkedinUrl: "",
    aboutMe: "",
  });
  const [editableEducation, setEditableEducation] = useState<
    EditableEducation[]
  >([]);
  const [editableExperience, setEditableExperience] = useState<
    EditableExperience[]
  >([]);
  const [editableSkills, setEditableSkills] = useState<SkillTag[]>([]);

  // Initialize form data when user data loads or edit mode starts
  useEffect(() => {
    if (user && isEditing) {
      setFormData({
        name: user.name || "",
        linkedinUrl: user.linkedinUrl || "",
        aboutMe: user.aboutMe || "",
      });
      setEditableEducation(
        user.education.map((edu) => ({
          id: edu.id,
          institution: edu.institution,
          degree: edu.degree,
          year: edu.year,
        }))
      );
      setEditableExperience(
        user.experience.map((exp) => ({
          id: exp.id,
          company: exp.company,
          role: exp.role,
          duration: exp.duration,
          industry: exp.industry,
        }))
      );
      setEditableSkills(
        user.skills.map((skill) => ({
          id: skill.id,
          name: skill.name,
        }))
      );
    }
  }, [user, isEditing]);

  // Form change handlers
  const handleFormChange = useCallback((field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  // Education handlers
  const handleAddEducation = useCallback(() => {
    // Placeholder - actual entry is added in the EducationEdit component
  }, []);

  const handleUpdateEducation = useCallback(
    (index: number, data: Omit<EducationEntry, "id">) => {
      setEditableEducation((prev) => {
        // If updating existing entry
        if (index < prev.length) {
          return prev.map((edu, i) =>
            i === index
              ? {
                  ...edu,
                  institution: data.institution,
                  degree: data.degree,
                  year: data.year,
                }
              : edu
          );
        }
        // If adding new entry
        return [
          ...prev,
          {
            tempId: `new-${Date.now()}`,
            institution: data.institution,
            degree: data.degree,
            year: data.year,
          },
        ];
      });
    },
    []
  );

  const handleRemoveEducation = useCallback((index: number) => {
    setEditableEducation((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Experience handlers
  const handleAddExperience = useCallback(() => {
    // Placeholder - actual entry is added in the ExperienceEdit component
  }, []);

  const handleUpdateExperience = useCallback(
    (index: number, data: Omit<ExperienceEntry, "id">) => {
      setEditableExperience((prev) => {
        // If updating existing entry
        if (index < prev.length) {
          return prev.map((exp, i) =>
            i === index
              ? {
                  ...exp,
                  company: data.company,
                  role: data.role,
                  duration: data.duration,
                  industry: data.industry,
                }
              : exp
          );
        }
        // If adding new entry
        return [
          ...prev,
          {
            tempId: `new-${Date.now()}`,
            company: data.company,
            role: data.role,
            duration: data.duration,
            industry: data.industry,
          },
        ];
      });
    },
    []
  );

  const handleRemoveExperience = useCallback((index: number) => {
    setEditableExperience((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Toggle edit mode
  const handleToggleEdit = useCallback(() => {
    setIsEditing((prev) => !prev);
    setValidationErrors([]); // Clear validation errors when toggling
  }, []);

  // Save profile
  const handleSave = useCallback(() => {
    // Reset validation errors
    setValidationErrors([]);
    
    // Validate education and experience entries
    const validEducation = editableEducation.filter(
      (edu) => edu.institution.trim() && edu.degree.trim()
    );
    const validExperience = editableExperience.filter(
      (exp) => exp.company.trim() && exp.role.trim()
    );
    const validSkills = editableSkills.map((s) => s.name.trim()).filter(Boolean);

    // Collect validation errors (Requirement 1.4)
    const errors: string[] = [];
    
    if (validEducation.length === 0) {
      errors.push("At least one education entry with institution and degree is required.");
    }

    if (validExperience.length === 0 && validSkills.length === 0) {
      errors.push("Either work experience or skills must be provided.");
    }

    // If there are validation errors, display them and stop
    if (errors.length > 0) {
      setValidationErrors(errors);
      showError(
        "Validation Error",
        "Please fix the errors before saving."
      );
      return;
    }

    const updatePayload = {
      name: formData.name || undefined,
      linkedinUrl: formData.linkedinUrl || null,
      aboutMe: formData.aboutMe || null,
      education: validEducation.map((edu) => ({
        institution: edu.institution,
        degree: edu.degree,
        year: edu.year,
      })),
      experience: validExperience.map((exp) => ({
        company: exp.company,
        role: exp.role,
        duration: exp.duration,
        industry: exp.industry,
      })),
      skills: validSkills,
    };

    updateUser(updatePayload, {
      onSuccess: () => {
        success("Profile Updated", "Your profile has been saved successfully.");
        setIsEditing(false);
        setValidationErrors([]);
      },
      onError: (err) => {
        showError(
          "Update Failed",
          err.message || "Failed to update profile. Please try again."
        );
      },
    });
  }, [
    formData,
    editableEducation,
    editableExperience,
    editableSkills,
    updateUser,
    success,
    showError,
  ]);

  // Computed values
  const profileComplete = useMemo(
    () => isProfileComplete(user),
    [user]
  );
  const missingFields = useMemo(() => getMissingFields(user), [user]);

  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <SkeletonProfile
          avatarSize="lg"
          showBio
          showActions
          detailRows={4}
          layout="horizontal"
        />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <Card.Body>
            <div className="text-center py-8">
              <svg
                className="mx-auto h-12 w-12 text-error-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                Failed to load profile
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {error instanceof Error
                  ? error.message
                  : "An unexpected error occurred."}
              </p>
            </div>
          </Card.Body>
        </Card>
      </div>
    );
  }

  // No user data
  if (!user) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <Card.Body>
            <div className="text-center py-8">
              <h2 className="text-lg font-semibold text-slate-900">
                No profile data
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Unable to load your profile. Please try again later.
              </p>
            </div>
          </Card.Body>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Page Title */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Your Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your professional profile to improve founder matching.
        </p>
      </div>

      {/* Incomplete Profile Banner */}
      {!profileComplete && !isEditing && (
        <IncompleteProfileBanner missingFields={missingFields} />
      )}

      {/* Profile Header */}
      <ProfileHeader
        user={user}
        isEditing={isEditing}
        onToggleEdit={handleToggleEdit}
        isSaving={isSaving}
      />

      {/* Basic Info Section */}
      {isEditing ? (
        <BasicInfoEdit
          user={user}
          formData={formData}
          onFormChange={handleFormChange}
        />
      ) : (
        <BasicInfoView user={user} />
      )}

      {/* Education Section */}
      {isEditing ? (
        <EducationEdit
          editableEducation={editableEducation}
          onAddEducation={handleAddEducation}
          onUpdateEducation={handleUpdateEducation}
          onRemoveEducation={handleRemoveEducation}
        />
      ) : (
        <EducationView education={user.education} />
      )}

      {/* Experience Section */}
      {isEditing ? (
        <ExperienceEdit
          editableExperience={editableExperience}
          onAddExperience={handleAddExperience}
          onUpdateExperience={handleUpdateExperience}
          onRemoveExperience={handleRemoveExperience}
        />
      ) : (
        <ExperienceView experience={user.experience} />
      )}

      {/* Skills Section */}
      {isEditing ? (
        <SkillsEdit
          skills={editableSkills}
          onSkillsChange={setEditableSkills}
        />
      ) : (
        <SkillsView skills={user.skills} />
      )}

      {/* Save Button (visible in edit mode) */}
      {isEditing && (
        <div className="pb-8">
          {/* Form-level validation errors */}
          {validationErrors.length > 0 && (
            <FormError
              errors={validationErrors}
              className="mb-6"
            />
          )}
          
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={handleToggleEdit}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave} loading={isSaving}>
              Save Profile
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
