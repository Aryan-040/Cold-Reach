/**
 * Profile Validation Schemas
 * 
 * This module provides Zod schemas for validating user profile-related inputs.
 * 
 * Requirements Reference:
 * - 1.4: WHEN the user submits their profile, THE system SHALL validate that at least one education entry 
 *        and either work experience or skills are present before saving
 * - 9.3: THE system SHALL implement request validation using Zod schemas for all POST/PUT endpoints
 */

import { z } from "zod";

/**
 * Education entry schema
 * Validates individual education entries
 * 
 * @example
 * ```typescript
 * const result = educationSchema.safeParse({
 *   institution: "IIT Delhi",
 *   degree: "B.Tech Computer Science",
 *   year: 2020
 * });
 * ```
 */
export const educationSchema = z.object({
  institution: z.string().min(1, "Institution is required"),
  degree: z.string().min(1, "Degree is required"),
  year: z.number().int().min(1950).max(new Date().getFullYear() + 5).optional(),
});

/**
 * Work experience entry schema
 * Validates individual work experience entries
 * 
 * @example
 * ```typescript
 * const result = workExperienceSchema.safeParse({
 *   company: "Flipkart",
 *   role: "Software Engineer",
 *   duration: "2020-2023",
 *   industry: "E-commerce"
 * });
 * ```
 */
export const workExperienceSchema = z.object({
  company: z.string().min(1, "Company is required"),
  role: z.string().min(1, "Role is required"),
  duration: z.string().optional(),
  industry: z.string().optional(),
});

/**
 * Profile update schema
 * Validates partial profile updates (all fields optional)
 * Used for PUT /api/users/me endpoint
 * 
 * @example
 * ```typescript
 * const result = profileUpdateSchema.safeParse({
 *   name: "John Doe",
 *   linkedinUrl: "https://linkedin.com/in/johndoe"
 * });
 * ```
 */
export const profileUpdateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").optional(),
  linkedinUrl: z.string().url("Invalid LinkedIn URL").optional().or(z.literal("")),
  aboutMe: z.string().max(1000, "About me must be under 1000 characters").optional(),
});

/**
 * Profile complete schema
 * Validates full profile creation/completion with required fields
 * Enforces requirement 1.4: at least one education entry AND (work experience OR skills)
 * 
 * @example
 * ```typescript
 * const result = profileCompleteSchema.safeParse({
 *   name: "John Doe",
 *   education: [{ institution: "IIT Delhi", degree: "B.Tech" }],
 *   skills: ["JavaScript", "React"]
 * });
 * ```
 */
export const profileCompleteSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  linkedinUrl: z.string().url("Invalid LinkedIn URL").optional().or(z.literal("")),
  aboutMe: z.string().max(1000, "About me must be under 1000 characters").optional(),
  education: z.array(educationSchema).min(1, "At least one education entry is required"),
  experience: z.array(workExperienceSchema).optional(),
  skills: z.array(z.string().min(1, "Skill cannot be empty")).optional(),
}).refine(
  (data) => (data.experience && data.experience.length > 0) || (data.skills && data.skills.length > 0),
  { 
    message: "Either work experience or skills must be provided", 
    path: ["experience"] 
  }
);

/**
 * Skill input schema
 * Validates individual skill entries
 */
export const skillSchema = z.string().min(1, "Skill cannot be empty").max(100, "Skill name too long");

/**
 * Skills array schema
 * Validates an array of skills for bulk operations
 */
export const skillsArraySchema = z.array(skillSchema);

/**
 * Education update schema
 * Validates partial education updates (all fields optional except id)
 * Used for PUT /api/users/me/education/:id endpoint
 */
export const educationUpdateSchema = z.object({
  institution: z.string().min(1, "Institution is required").optional(),
  degree: z.string().min(1, "Degree is required").optional(),
  year: z.number().int().min(1950).max(new Date().getFullYear() + 5).nullable().optional(),
});

/**
 * Work experience update schema
 * Validates partial work experience updates (all fields optional)
 * Used for PUT /api/users/me/experience/:id endpoint
 */
export const workExperienceUpdateSchema = z.object({
  company: z.string().min(1, "Company is required").optional(),
  role: z.string().min(1, "Role is required").optional(),
  duration: z.string().nullable().optional(),
  industry: z.string().nullable().optional(),
});

/**
 * Delete skill request schema
 * Validates the skillId in delete requests
 */
export const deleteSkillSchema = z.object({
  skillId: z.string().min(1, "Skill ID is required"),
});

/**
 * Type exports for use in API routes
 */
export type EducationInput = z.infer<typeof educationSchema>;
export type EducationUpdateInput = z.infer<typeof educationUpdateSchema>;
export type WorkExperienceInput = z.infer<typeof workExperienceSchema>;
export type WorkExperienceUpdateInput = z.infer<typeof workExperienceUpdateSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ProfileCompleteInput = z.infer<typeof profileCompleteSchema>;
export type SkillInput = z.infer<typeof skillSchema>;
export type SkillsArrayInput = z.infer<typeof skillsArraySchema>;
export type DeleteSkillInput = z.infer<typeof deleteSkillSchema>;
