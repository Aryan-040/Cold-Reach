/**
 * Skills API Endpoints
 * 
 * GET /api/users/me/skills - List user's skills
 * POST /api/users/me/skills - Add skills (can be a single skill or an array)
 * DELETE /api/users/me/skills - Remove a skill (body: { skillId })
 * 
 * Requirements Reference:
 * - 1.2: THE system SHALL provide a form with fields for skills (tag input)
 * - 1.5: THE system SHALL allow editing of any profile field at any time
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { skillSchema, skillsArraySchema, deleteSkillSchema } from "@/lib/validators/profile";
import { db } from "@/lib/db";
import { z } from "zod";

/**
 * API Response type following the design document format
 */
interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/**
 * Error codes as defined in the design document
 */
const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * Skill data structure returned by the API
 */
interface SkillEntry {
  id: string;
  name: string;
}

/**
 * Schema for POST request - accepts either a single skill or an array of skills
 */
const addSkillsSchema = z.union([
  z.object({ skill: skillSchema }),
  z.object({ skills: skillsArraySchema }),
]);

/**
 * GET /api/users/me/skills
 * 
 * Returns all skills for the authenticated user.
 * 
 * Requirements:
 * - 1.5: Allows viewing skills while logged in
 * 
 * @returns JSON response with array of skills or error
 */
export const GET = withAuth(async (_req: Request, session) => {
  try {
    const userId = session.user.id;

    // Fetch all user skills via junction table
    const userSkills = await db.orm.public.UserSkill
      .where({ userId })
      .all();

    // Fetch skill names from Skill table
    const skills: SkillEntry[] = [];
    for (const userSkill of userSkills) {
      const skill = await db.orm.public.Skill
        .where({ id: userSkill.skillId })
        .first();
      if (skill) {
        skills.push({
          id: skill.id,
          name: skill.name,
        });
      }
    }

    return NextResponse.json<APIResponse<SkillEntry[]>>(
      {
        success: true,
        data: skills,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching skills:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching skills",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * POST /api/users/me/skills
 * 
 * Adds one or more skills to the authenticated user.
 * Accepts either: { skill: "JavaScript" } or { skills: ["JavaScript", "React"] }
 * 
 * Creates new Skill records if they don't exist in the master table.
 * Skips skills that the user already has (doesn't throw errors for duplicates).
 * 
 * Requirements:
 * - 1.2: Provides ability to add skills (tag input supports multiple)
 * - 9.3: Validates input with Zod schema
 * 
 * @param request - The incoming request with JSON body for skill(s)
 * @returns JSON response with added skills or error
 */
export const POST = withAuth(async (req: Request, session) => {
  try {
    const userId = session.user.id;

    // Parse request body
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid JSON in request body",
          },
        },
        { status: 400 }
      );
    }

    // Validate input using Zod schema
    const zodResult = addSkillsSchema.safeParse(body);
    if (!zodResult.success) {
      const details: Record<string, string[]> = {};
      zodResult.error.issues.forEach((issue) => {
        const field = issue.path.join(".");
        if (!details[field]) {
          details[field] = [];
        }
        details[field].push(issue.message);
      });

      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid input data. Provide either { skill: string } or { skills: string[] }",
            details,
          },
        },
        { status: 400 }
      );
    }

    // Normalize to array of skill names
    const data = zodResult.data;
    const skillNames: string[] = "skill" in data ? [data.skill] : data.skills;

    // Remove duplicates and normalize (trim whitespace)
    const uniqueSkillNames = Array.from(new Set(skillNames.map(s => s.trim())));

    const addedSkills: SkillEntry[] = [];
    const skippedSkills: string[] = [];

    for (const skillName of uniqueSkillNames) {
      // Check if skill exists in master table
      let skill = await db.orm.public.Skill
        .where({ name: skillName })
        .first();

      // If skill doesn't exist, create it
      if (!skill) {
        skill = await db.orm.public.Skill.create({
          name: skillName,
        });
      }

      // Check if user already has this skill
      const existingUserSkill = await db.orm.public.UserSkill
        .where({ userId, skillId: skill.id })
        .first();

      if (existingUserSkill) {
        // User already has this skill, skip
        skippedSkills.push(skillName);
        continue;
      }

      // Create the UserSkill junction record
      await db.orm.public.UserSkill.create({
        userId,
        skillId: skill.id,
      });

      addedSkills.push({
        id: skill.id,
        name: skill.name,
      });
    }

    return NextResponse.json<APIResponse<{ added: SkillEntry[]; skipped: string[] }>>(
      {
        success: true,
        data: {
          added: addedSkills,
          skipped: skippedSkills,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error adding skills:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while adding skills",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/users/me/skills
 * 
 * Removes a skill from the authenticated user.
 * Expects body: { skillId: string }
 * 
 * Note: This only removes the association between user and skill,
 * not the skill from the master table.
 * 
 * Requirements:
 * - 1.5: Allows editing (including deletion) of profile fields
 * 
 * @param request - The incoming request with JSON body containing skillId
 * @returns JSON response with success status or error
 */
export const DELETE = withAuth(async (req: Request, session) => {
  try {
    const userId = session.user.id;

    // Parse request body
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid JSON in request body",
          },
        },
        { status: 400 }
      );
    }

    // Validate input using Zod schema
    const zodResult = deleteSkillSchema.safeParse(body);
    if (!zodResult.success) {
      const details: Record<string, string[]> = {};
      zodResult.error.issues.forEach((issue) => {
        const field = issue.path.join(".");
        if (!details[field]) {
          details[field] = [];
        }
        details[field].push(issue.message);
      });

      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "Invalid input data. Provide { skillId: string }",
            details,
          },
        },
        { status: 400 }
      );
    }

    const { skillId } = zodResult.data;

    // Verify the skill association exists
    const existingUserSkill = await db.orm.public.UserSkill
      .where({ userId, skillId })
      .first();

    if (!existingUserSkill) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Skill not found in your profile",
          },
        },
        { status: 404 }
      );
    }

    // Delete the UserSkill junction record
    await db.orm.public.UserSkill
      .where({ userId, skillId })
      .delete();

    return NextResponse.json<APIResponse<{ deleted: boolean }>>(
      {
        success: true,
        data: { deleted: true },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting skill:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while deleting skill",
        },
      },
      { status: 500 }
    );
  }
});
