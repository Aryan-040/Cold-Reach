/**
 * User Profile API Endpoints
 * 
 * GET /api/users/me - Returns current user's profile with education, experience, and skills
 * PUT /api/users/me - Updates user profile fields (name, linkedinUrl, aboutMe)
 * DELETE /api/users/me - Soft deletes the current user's account and optionally their outreach records
 * 
 * Requirements Reference:
 * - 1.5: WHILE the user is logged in, THE system SHALL allow editing of any profile field at any time
 * - 1.6: THE system SHALL store user profiles persistently in the PostgreSQL database using Prisma ORM
 * - 7.6: THE system SHALL implement soft delete for User and Outreach records (deletedAt timestamp)
 * - 9.2: THE system SHALL return consistent JSON response format: { success: boolean, data?: any, error?: { code: string, message: string } }
 * - 9.3: THE system SHALL implement request validation using Zod schemas for all POST/PUT endpoints
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { profileUpdateSchema } from "@/lib/validators/profile";
import { db } from "@/lib/db";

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
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

/**
 * User profile data structure returned by the API
 * Excludes sensitive fields like passwordHash
 */
interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  linkedinUrl: string | null;
  aboutMe: string | null;
  createdAt: Date;
  updatedAt: Date;
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    year: number | null;
  }>;
  workExperience: Array<{
    id: string;
    company: string;
    role: string;
    duration: string | null;
    industry: string | null;
  }>;
  skills: Array<{
    id: string;
    name: string;
  }>;
}

/**
 * GET /api/users/me
 * 
 * Returns the current authenticated user's profile with related data:
 * - Basic profile info (excluding passwordHash)
 * - Education history
 * - Work experience
 * - Skills
 * 
 * Requirements:
 * - 1.5: Allows viewing profile while logged in
 * - 1.6: Retrieves data from PostgreSQL via Prisma
 * 
 * @returns JSON response with user profile data or error
 */
export const GET = withAuth(async (_req: Request, session) => {
  try {
    const userId = session.user.id;

    // Fetch user with related data
    const user = await db.orm.public.User
      .where({ id: userId })
      .first();

    if (!user) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "User not found",
          },
        },
        { status: 404 }
      );
    }

    // Check if user is soft-deleted
    if (user.deletedAt) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "User account has been deleted",
          },
        },
        { status: 404 }
      );
    }

    // Fetch education records for this user
    const education = await db.orm.public.Education
      .where({ userId })
      .all();

    // Fetch work experience records for this user
    const workExperience = await db.orm.public.WorkExperience
      .where({ userId })
      .all();

    // Fetch skills for this user via UserSkill junction table
    const userSkills = await db.orm.public.UserSkill
      .where({ userId })
      .all();

    // Fetch actual skill names from Skill table
    const skills: Array<{ id: string; name: string }> = [];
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

    // Construct the profile response (exclude passwordHash)
    const profile: UserProfile = {
      id: user.id,
      email: user.email,
      name: user.name,
      linkedinUrl: user.linkedinUrl,
      aboutMe: user.aboutMe,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      education: education.map((edu) => ({
        id: edu.id,
        institution: edu.institution,
        degree: edu.degree,
        year: edu.year,
      })),
      workExperience: workExperience.map((exp) => ({
        id: exp.id,
        company: exp.company,
        role: exp.role,
        duration: exp.duration,
        industry: exp.industry,
      })),
      skills,
    };

    return NextResponse.json<APIResponse<UserProfile>>(
      {
        success: true,
        data: profile,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while fetching profile",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * PUT /api/users/me
 * 
 * Updates the current authenticated user's profile fields.
 * Accepts partial updates for: name, linkedinUrl, aboutMe
 * 
 * Note: Education, work experience, and skills CRUD operations
 * are handled in separate endpoints (task 18).
 * 
 * Requirements:
 * - 1.5: Allows editing of any profile field at any time while logged in
 * - 1.6: Stores changes persistently in PostgreSQL via Prisma
 * - 9.3: Validates input with Zod schema
 * 
 * @param request - The incoming request with JSON body for partial profile update
 * @returns JSON response with updated user profile or error
 */
export const PUT = withAuth(async (req: Request, session) => {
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
    const zodResult = profileUpdateSchema.safeParse(body);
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
            message: "Invalid input data",
            details,
          },
        },
        { status: 400 }
      );
    }

    const { name, linkedinUrl, aboutMe } = zodResult.data;

    // Check if user exists and is not soft-deleted
    const existingUser = await db.orm.public.User
      .where({ id: userId })
      .first();

    if (!existingUser) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "User not found",
          },
        },
        { status: 404 }
      );
    }

    if (existingUser.deletedAt) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "User account has been deleted",
          },
        },
        { status: 404 }
      );
    }

    // Build update object with only provided fields
    const updateData: Partial<{
      name: string | null;
      linkedinUrl: string | null;
      aboutMe: string | null;
    }> = {};

    if (name !== undefined) {
      updateData.name = name;
    }
    if (linkedinUrl !== undefined) {
      // Handle empty string as null for optional URL field
      updateData.linkedinUrl = linkedinUrl === "" ? null : linkedinUrl;
    }
    if (aboutMe !== undefined) {
      updateData.aboutMe = aboutMe;
    }

    // Only update if there are fields to update
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.VALIDATION_ERROR,
            message: "No valid fields provided for update",
          },
        },
        { status: 400 }
      );
    }

    // Update user record
    await db.orm.public.User
      .where({ id: userId })
      .update(updateData);

    // Fetch the updated user to return complete profile
    const updatedUser = await db.orm.public.User
      .where({ id: userId })
      .first();

    if (!updatedUser) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Failed to retrieve updated profile",
          },
        },
        { status: 500 }
      );
    }

    // Fetch related data for complete profile response
    const education = await db.orm.public.Education
      .where({ userId })
      .all();

    const workExperience = await db.orm.public.WorkExperience
      .where({ userId })
      .all();

    const userSkills = await db.orm.public.UserSkill
      .where({ userId })
      .all();

    const skills: Array<{ id: string; name: string }> = [];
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

    // Construct the updated profile response
    const profile: UserProfile = {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      linkedinUrl: updatedUser.linkedinUrl,
      aboutMe: updatedUser.aboutMe,
      createdAt: updatedUser.createdAt,
      updatedAt: updatedUser.updatedAt,
      education: education.map((edu) => ({
        id: edu.id,
        institution: edu.institution,
        degree: edu.degree,
        year: edu.year,
      })),
      workExperience: workExperience.map((exp) => ({
        id: exp.id,
        company: exp.company,
        role: exp.role,
        duration: exp.duration,
        industry: exp.industry,
      })),
      skills,
    };

    return NextResponse.json<APIResponse<UserProfile>>(
      {
        success: true,
        data: profile,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating user profile:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while updating profile",
        },
      },
      { status: 500 }
    );
  }
});

/**
 * DELETE /api/users/me
 * 
 * Soft deletes the current authenticated user's account.
 * Sets deletedAt timestamp on the User record instead of permanently deleting.
 * Optionally cascades soft-delete to the user's Outreach records.
 * 
 * Query Parameters:
 * - cascadeOutreach: 'true' | 'false' (default: 'true')
 *   If true, also soft-deletes all outreach records belonging to this user
 * 
 * Requirements:
 * - 7.6: Implement soft delete for User and Outreach records (deletedAt timestamp)
 * - 6.4: Protected with authentication middleware
 * 
 * @returns JSON response with confirmation or error
 */
export const DELETE = withAuth(async (req: Request, session) => {
  try {
    const userId = session.user.id;
    const url = new URL(req.url);
    
    // Parse cascadeOutreach query parameter (default: true)
    const cascadeOutreachParam = url.searchParams.get("cascadeOutreach");
    const cascadeOutreach = cascadeOutreachParam !== "false"; // Default to true

    // Check if user exists
    const existingUser = await db.orm.public.User
      .where({ id: userId })
      .first();

    if (!existingUser) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "User not found",
          },
        },
        { status: 404 }
      );
    }

    // Check if already soft-deleted
    if (existingUser.deletedAt) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "User account has already been deleted",
          },
        },
        { status: 404 }
      );
    }

    const deletedAt = new Date();
    let outreachDeletedCount = 0;

    // Optionally cascade soft-delete to outreach records
    if (cascadeOutreach) {
      // Fetch all non-deleted outreach records for this user
      const allOutreach = await db.orm.public.Outreach.all();
      const userOutreach = allOutreach.filter(
        (o) => o.userId === userId && o.deletedAt === null
      );

      // Soft delete each outreach record
      for (const outreach of userOutreach) {
        await db.orm.public.Outreach
          .where({ id: outreach.id })
          .update({ deletedAt });
        outreachDeletedCount++;
      }
    }

    // Soft delete the user record
    await db.orm.public.User
      .where({ id: userId })
      .update({ deletedAt });

    return NextResponse.json<APIResponse<{ 
      message: string; 
      deletedAt: string;
      outreachDeletedCount: number;
    }>>(
      {
        success: true,
        data: {
          message: "Account has been successfully deleted",
          deletedAt: deletedAt.toISOString(),
          outreachDeletedCount,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting user account:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while deleting account",
        },
      },
      { status: 500 }
    );
  }
});
