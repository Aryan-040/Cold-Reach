/**
 * Profile Components
 * 
 * Reusable components for profile management pages.
 * 
 * Requirements Reference:
 * - 1.1: CV upload and parsing
 * - 1.2: Profile form components for education, experience, and skills
 * - 1.3: Highlighting missing fields for manual entry
 */

// CV Upload
export { CVDropzone } from './CVDropzone';
export type { CVDropzoneProps, ParsedCVData } from './CVDropzone';

// Profile Form Components (for add/edit forms)
export { EducationCard } from './EducationCard';
export type { EducationEntry, EducationCardProps } from './EducationCard';

export { ExperienceCard } from './ExperienceCard';
export type { ExperienceEntry, ExperienceCardProps } from './ExperienceCard';

export { SkillsInput } from './SkillsInput';
export type { SkillTag, SkillsInputProps } from './SkillsInput';

// Editable components for CV review flow (Requirement 1.3)
export { EditableEducationItem } from './EditableEducationItem';
export type { EditableEducationData, EditableEducationItemProps } from './EditableEducationItem';

export { EditableExperienceItem } from './EditableExperienceItem';
export type { EditableExperienceData, EditableExperienceItemProps } from './EditableExperienceItem';
