'use client';

/**
 * SkillsInput Component
 * 
 * A tag input component for adding and managing skills.
 * Supports adding multiple skills with keyboard navigation.
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for skills (tag input)
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 */

import React, { useState, useRef, KeyboardEvent } from 'react';

/**
 * Skill data structure
 */
export interface SkillTag {
  id?: string;
  name: string;
}

/**
 * SkillsInput props
 */
export interface SkillsInputProps {
  /** Current list of skills */
  skills: SkillTag[];
  /** Callback when skills change */
  onSkillsChange: (skills: SkillTag[]) => void;
  /** Callback when a new skill is added */
  onAddSkill?: (skill: string) => Promise<void>;
  /** Callback when a skill is removed */
  onRemoveSkill?: (skillId: string) => Promise<void>;
  /** Label for the input */
  label?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Helper text */
  helperText?: string;
  /** Error message */
  error?: string;
  /** Whether the input is disabled */
  disabled?: boolean;
  /** Maximum number of skills allowed */
  maxSkills?: number;
}

/**
 * SkillsInput Component
 * 
 * A tag-style input for adding and removing skills.
 * 
 * @example
 * <SkillsInput
 *   skills={[{ id: '1', name: 'JavaScript' }, { id: '2', name: 'React' }]}
 *   onSkillsChange={(skills) => setSkills(skills)}
 *   label="Skills"
 *   placeholder="Type a skill and press Enter"
 * />
 */
export function SkillsInput({
  skills,
  onSkillsChange,
  onAddSkill,
  onRemoveSkill,
  label = 'Skills',
  placeholder = 'Type a skill and press Enter',
  helperText,
  error,
  disabled = false,
  maxSkills = 20,
}: SkillsInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [removingSkillId, setRemovingSkillId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Handle adding a skill
  const handleAddSkill = async () => {
    const trimmedValue = inputValue.trim();
    
    if (!trimmedValue) return;
    
    // Check if skill already exists
    if (skills.some(s => s.name.toLowerCase() === trimmedValue.toLowerCase())) {
      setInputValue('');
      return;
    }
    
    // Check max skills
    if (skills.length >= maxSkills) {
      return;
    }
    
    setIsAdding(true);
    
    try {
      if (onAddSkill) {
        await onAddSkill(trimmedValue);
      } else {
        // Local-only mode
        const newSkill: SkillTag = { name: trimmedValue };
        onSkillsChange([...skills, newSkill]);
      }
      setInputValue('');
    } catch {
      // Error handled by parent
    } finally {
      setIsAdding(false);
    }
  };

  // Handle removing a skill
  const handleRemoveSkill = async (skillToRemove: SkillTag) => {
    if (disabled || isAdding) return;
    
    const skillId = skillToRemove.id;
    
    if (onRemoveSkill && skillId) {
      setRemovingSkillId(skillId);
      try {
        await onRemoveSkill(skillId);
      } catch {
        // Error handled by parent
      } finally {
        setRemovingSkillId(null);
      }
    } else {
      // Local-only mode
      onSkillsChange(skills.filter(s => s.name !== skillToRemove.name));
    }
  };

  // Handle keyboard events
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill();
    } else if (e.key === 'Backspace' && !inputValue && skills.length > 0) {
      // Remove last skill when backspace is pressed on empty input
      const lastSkill = skills[skills.length - 1];
      handleRemoveSkill(lastSkill);
    }
  };

  // Focus input when clicking on the container
  const handleContainerClick = () => {
    inputRef.current?.focus();
  };

  const hasError = Boolean(error);
  const isDisabled = disabled || isAdding;

  return (
    <div className="w-full">
      {/* Label */}
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {skills.length > 0 && (
            <span className="ml-2 text-slate-400 font-normal">
              ({skills.length}/{maxSkills})
            </span>
          )}
        </label>
      )}
      
      {/* Tags Container */}
      <div
        onClick={handleContainerClick}
        className={`
          min-h-[42px] w-full rounded-md border bg-white px-3 py-2
          transition-colors duration-150 ease-in-out cursor-text
          ${hasError
            ? 'border-error-500 focus-within:ring-2 focus-within:ring-error-500'
            : 'border-slate-300 focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500'
          }
          ${isDisabled ? 'bg-slate-50 cursor-not-allowed' : ''}
        `}
      >
        <div className="flex flex-wrap gap-2 items-center">
          {/* Skill Tags */}
          {skills.map((skill, index) => {
            const isRemoving = skill.id === removingSkillId;
            return (
              <span
                key={skill.id || `skill-${index}`}
                className={`
                  inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm
                  bg-primary-100 text-primary-700 border border-primary-200
                  ${isRemoving ? 'opacity-50' : ''}
                  ${isDisabled ? '' : 'hover:bg-primary-200'}
                  transition-colors duration-150
                `}
              >
                <span>{skill.name}</span>
                {!isDisabled && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveSkill(skill);
                    }}
                    disabled={isRemoving}
                    className={`
                      flex items-center justify-center w-4 h-4 rounded-full
                      text-primary-600 hover:text-primary-800 hover:bg-primary-300
                      focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1
                      transition-colors duration-150
                      ${isRemoving ? 'cursor-not-allowed' : 'cursor-pointer'}
                    `}
                    aria-label={`Remove ${skill.name}`}
                  >
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                    </svg>
                  </button>
                )}
              </span>
            );
          })}
          
          {/* Input Field */}
          {skills.length < maxSkills && (
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                // Add skill on blur if there's a value
                if (inputValue.trim()) {
                  handleAddSkill();
                }
              }}
              placeholder={skills.length === 0 ? placeholder : 'Add more...'}
              disabled={isDisabled}
              className={`
                flex-1 min-w-[120px] outline-none border-0 p-0
                text-sm text-slate-900 placeholder:text-slate-400
                bg-transparent
                ${isDisabled ? 'cursor-not-allowed' : ''}
              `}
            />
          )}
          
          {/* Loading indicator */}
          {isAdding && (
            <svg className="animate-spin h-4 w-4 text-primary-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          )}
        </div>
      </div>
      
      {/* Error Message */}
      {error && (
        <p className="mt-1.5 text-sm text-error-500 flex items-center gap-1" role="alert">
          <svg className="h-4 w-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </p>
      )}
      
      {/* Helper Text */}
      {!error && helperText && (
        <p className="mt-1.5 text-sm text-slate-500">{helperText}</p>
      )}
    </div>
  );
}

export default SkillsInput;
