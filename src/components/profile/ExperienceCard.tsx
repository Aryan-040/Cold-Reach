'use client';

/**
 * ExperienceCard Component
 * 
 * A reusable card component for adding and editing work experience entries.
 * Used in profile setup and profile edit pages.
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for work experience (multiple entries)
 * - 8.5: THE system SHALL display toast notifications for success/error states
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 */

import React, { useState } from 'react';
import { Card, Input, Button } from '@/components/ui';

/**
 * Experience entry data structure
 */
export interface ExperienceEntry {
  id?: string;
  company: string;
  role: string;
  duration: string | null;
  industry: string | null;
}

/**
 * ExperienceCard props
 */
export interface ExperienceCardProps {
  /** Experience entry data for editing mode */
  experience?: ExperienceEntry;
  /** Callback when save is clicked */
  onSave: (data: Omit<ExperienceEntry, 'id'>) => void;
  /** Callback when cancel is clicked (for edit mode) */
  onCancel?: () => void;
  /** Callback when delete is clicked */
  onDelete?: () => void;
  /** Whether the form is in saving state */
  isSaving?: boolean;
  /** Whether the form is in deleting state */
  isDeleting?: boolean;
  /** Whether this is an add form or edit form */
  mode?: 'add' | 'edit';
}

/**
 * ExperienceCard Component
 * 
 * Displays a form card for adding or editing work experience entries.
 * 
 * @example
 * // Add mode
 * <ExperienceCard 
 *   mode="add"
 *   onSave={(data) => handleAddExperience(data)} 
 * />
 * 
 * // Edit mode
 * <ExperienceCard
 *   mode="edit"
 *   experience={{ company: "Flipkart", role: "SDE", duration: "2020-2023", industry: "E-commerce" }}
 *   onSave={(data) => handleUpdateExperience(data)}
 *   onCancel={() => setIsEditing(false)}
 *   onDelete={() => handleDeleteExperience()}
 * />
 */
export function ExperienceCard({
  experience,
  onSave,
  onCancel,
  onDelete,
  isSaving = false,
  isDeleting = false,
  mode = 'add',
}: ExperienceCardProps) {
  const [company, setCompany] = useState(experience?.company || '');
  const [role, setRole] = useState(experience?.role || '');
  const [duration, setDuration] = useState(experience?.duration || '');
  const [industry, setIndustry] = useState(experience?.industry || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validate form fields
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!company.trim()) {
      newErrors.company = 'Company is required';
    }
    
    if (!role.trim()) {
      newErrors.role = 'Role is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    onSave({
      company: company.trim(),
      role: role.trim(),
      duration: duration.trim() || null,
      industry: industry.trim() || null,
    });

    // Clear form for add mode
    if (mode === 'add') {
      setCompany('');
      setRole('');
      setDuration('');
      setIndustry('');
      setErrors({});
    }
  };

  // Handle cancel for edit mode
  const handleCancel = () => {
    setCompany(experience?.company || '');
    setRole(experience?.role || '');
    setDuration(experience?.duration || '');
    setIndustry(experience?.industry || '');
    setErrors({});
    onCancel?.();
  };

  const isDisabled = isSaving || isDeleting;

  return (
    <Card variant="bordered">
      <Card.Header title={mode === 'add' ? 'Add Work Experience' : 'Edit Work Experience'} />
      <Card.Body>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Company"
            placeholder="e.g., Flipkart, Zomato, Razorpay"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            error={errors.company}
            disabled={isDisabled}
            fullWidth
            required
          />
          
          <Input
            label="Role / Position"
            placeholder="e.g., Software Engineer, Product Manager"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            error={errors.role}
            disabled={isDisabled}
            fullWidth
            required
          />
          
          <Input
            label="Duration"
            placeholder="e.g., 2020-2023, 2 years"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            disabled={isDisabled}
            helperText="Optional. How long you worked there."
            fullWidth
          />
          
          <Input
            label="Industry"
            placeholder="e.g., E-commerce, Fintech, SaaS"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            disabled={isDisabled}
            helperText="Optional. Helps with founder matching."
            fullWidth
          />
          
          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              type="submit"
              variant="primary"
              loading={isSaving}
              disabled={isDisabled}
            >
              {mode === 'add' ? 'Add Experience' : 'Save Changes'}
            </Button>
            
            {mode === 'edit' && onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={isDisabled}
              >
                Cancel
              </Button>
            )}
            
            {mode === 'edit' && onDelete && (
              <Button
                type="button"
                variant="danger"
                onClick={onDelete}
                loading={isDeleting}
                disabled={isSaving}
              >
                Delete
              </Button>
            )}
          </div>
        </form>
      </Card.Body>
    </Card>
  );
}

export default ExperienceCard;
