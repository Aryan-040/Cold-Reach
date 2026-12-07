'use client';

/**
 * EducationCard Component
 * 
 * A reusable card component for adding and editing education entries.
 * Used in profile setup and profile edit pages.
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for education (multiple entries)
 * - 8.5: THE system SHALL display toast notifications for success/error states
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 */

import React, { useState } from 'react';
import { Card, Input, Button } from '@/components/ui';

/**
 * Education entry data structure
 */
export interface EducationEntry {
  id?: string;
  institution: string;
  degree: string;
  year: number | null;
}

/**
 * EducationCard props
 */
export interface EducationCardProps {
  /** Education entry data for editing mode */
  education?: EducationEntry;
  /** Callback when save is clicked */
  onSave: (data: Omit<EducationEntry, 'id'>) => void;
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
 * EducationCard Component
 * 
 * Displays a form card for adding or editing education entries.
 * 
 * @example
 * // Add mode
 * <EducationCard 
 *   mode="add"
 *   onSave={(data) => handleAddEducation(data)} 
 * />
 * 
 * // Edit mode
 * <EducationCard
 *   mode="edit"
 *   education={{ institution: "IIT Delhi", degree: "B.Tech", year: 2020 }}
 *   onSave={(data) => handleUpdateEducation(data)}
 *   onCancel={() => setIsEditing(false)}
 *   onDelete={() => handleDeleteEducation()}
 * />
 */
export function EducationCard({
  education,
  onSave,
  onCancel,
  onDelete,
  isSaving = false,
  isDeleting = false,
  mode = 'add',
}: EducationCardProps) {
  const [institution, setInstitution] = useState(education?.institution || '');
  const [degree, setDegree] = useState(education?.degree || '');
  const [year, setYear] = useState<string>(education?.year?.toString() || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validate form fields
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!institution.trim()) {
      newErrors.institution = 'Institution is required';
    }
    
    if (!degree.trim()) {
      newErrors.degree = 'Degree is required';
    }
    
    if (year) {
      const yearNum = parseInt(year, 10);
      const currentYear = new Date().getFullYear();
      if (isNaN(yearNum) || yearNum < 1950 || yearNum > currentYear + 5) {
        newErrors.year = `Year must be between 1950 and ${currentYear + 5}`;
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    onSave({
      institution: institution.trim(),
      degree: degree.trim(),
      year: year ? parseInt(year, 10) : null,
    });

    // Clear form for add mode
    if (mode === 'add') {
      setInstitution('');
      setDegree('');
      setYear('');
      setErrors({});
    }
  };

  // Handle cancel for edit mode
  const handleCancel = () => {
    setInstitution(education?.institution || '');
    setDegree(education?.degree || '');
    setYear(education?.year?.toString() || '');
    setErrors({});
    onCancel?.();
  };

  const isDisabled = isSaving || isDeleting;

  return (
    <Card variant="bordered">
      <Card.Header title={mode === 'add' ? 'Add Education' : 'Edit Education'} />
      <Card.Body>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Institution"
            placeholder="e.g., IIT Delhi, Delhi University"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            error={errors.institution}
            disabled={isDisabled}
            fullWidth
            required
          />
          
          <Input
            label="Degree"
            placeholder="e.g., B.Tech Computer Science, MBA"
            value={degree}
            onChange={(e) => setDegree(e.target.value)}
            error={errors.degree}
            disabled={isDisabled}
            fullWidth
            required
          />
          
          <Input
            label="Graduation Year"
            type="number"
            placeholder="e.g., 2020"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            error={errors.year}
            disabled={isDisabled}
            helperText="Optional. Leave blank if not applicable."
            fullWidth
          />
          
          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              type="submit"
              variant="primary"
              loading={isSaving}
              disabled={isDisabled}
            >
              {mode === 'add' ? 'Add Education' : 'Save Changes'}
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

export default EducationCard;
