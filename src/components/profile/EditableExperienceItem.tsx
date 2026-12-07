'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

/**
 * EditableExperienceItem Component
 * 
 * Inline editable card for displaying and editing work experience entries during CV review.
 * Supports highlighting missing fields that couldn't be parsed from CV.
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for work experience (multiple entries)
 * - 1.3: WHEN CV parsing fails to extract a required field, THE system SHALL highlight
 *        the missing field and allow manual entry
 */

export interface EditableExperienceData {
  id?: string;
  company: string;
  role: string;
  duration: string | null;
  industry: string | null;
}

export interface EditableExperienceItemProps {
  /** Experience data to display/edit */
  data: EditableExperienceData;
  /** Index for unique identification */
  index: number;
  /** Fields that couldn't be parsed (should be highlighted) */
  missingFields?: Array<'company' | 'role' | 'duration' | 'industry'>;
  /** Callback when data changes */
  onChange: (index: number, data: EditableExperienceData) => void;
  /** Callback when remove button is clicked */
  onRemove: (index: number) => void;
  /** Whether the card can be removed */
  canRemove?: boolean;
}

/**
 * Returns warning styles for fields that couldn't be parsed
 */
function getMissingFieldStyle(isMissing: boolean): string {
  if (!isMissing) return '';
  return 'border-warning-500 bg-warning-50 focus-visible:ring-warning-500 focus-visible:border-warning-500';
}

export function EditableExperienceItem({
  data,
  index,
  missingFields = [],
  onChange,
  onRemove,
  canRemove = true,
}: EditableExperienceItemProps) {
  const handleFieldChange = (field: keyof EditableExperienceData, value: string | null) => {
    onChange(index, { ...data, [field]: value });
  };

  const isMissing = (field: 'company' | 'role' | 'duration' | 'industry') => missingFields.includes(field);

  return (
    <Card variant="bordered" className="mb-3">
      <Card.Header>
        <div className="flex items-center justify-between w-full">
          <span className="text-sm font-medium text-slate-700">
            Experience #{index + 1}
          </span>
          {canRemove && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRemove(index)}
              aria-label="Remove experience entry"
              className="text-error-500 hover:text-error-600 hover:bg-error-50"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
          )}
        </div>
      </Card.Header>
      <Card.Body>
        <div className="space-y-4">
          {/* Company */}
          <div>
            <Input
              label="Company"
              placeholder="e.g., Flipkart, Zomato, Razorpay"
              value={data.company}
              onChange={(e) => handleFieldChange('company', e.target.value)}
              fullWidth
              className={getMissingFieldStyle(isMissing('company'))}
            />
            {isMissing('company') && (
              <p className="mt-1 text-xs text-warning-600 flex items-center gap-1">
                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                This field couldn&apos;t be extracted. Please enter manually.
              </p>
            )}
          </div>

          {/* Role */}
          <div>
            <Input
              label="Role / Position"
              placeholder="e.g., Software Engineer, Product Manager"
              value={data.role}
              onChange={(e) => handleFieldChange('role', e.target.value)}
              fullWidth
              className={getMissingFieldStyle(isMissing('role'))}
            />
            {isMissing('role') && (
              <p className="mt-1 text-xs text-warning-600 flex items-center gap-1">
                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                This field couldn&apos;t be extracted. Please enter manually.
              </p>
            )}
          </div>

          {/* Duration */}
          <div>
            <Input
              label="Duration"
              placeholder="e.g., Jan 2022 - Present, 2 years"
              value={data.duration || ''}
              onChange={(e) => handleFieldChange('duration', e.target.value || null)}
              fullWidth
              className={getMissingFieldStyle(isMissing('duration'))}
            />
            {isMissing('duration') && (
              <p className="mt-1 text-xs text-warning-600 flex items-center gap-1">
                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                This field couldn&apos;t be extracted. Please enter manually.
              </p>
            )}
          </div>

          {/* Industry */}
          <div>
            <Input
              label="Industry (Optional)"
              placeholder="e.g., Fintech, E-commerce, SaaS"
              value={data.industry || ''}
              onChange={(e) => handleFieldChange('industry', e.target.value || null)}
              fullWidth
              className={getMissingFieldStyle(isMissing('industry'))}
            />
            {isMissing('industry') && (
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
  );
}

export default EditableExperienceItem;
