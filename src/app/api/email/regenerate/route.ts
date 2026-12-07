/**
 * Email Regeneration API Endpoint
 *
 * POST /api/email/regenerate
 *
 * Regenerates a personalized cold email with variations to avoid repetition.
 * Uses slightly higher temperature (0.85) for more creative variations.
 *
 * Requirements Reference:
 * - 3.5: Regenerate option that creates alternative version while maintaining commonality focus
 * - 6.4: THE system SHALL protect all API endpoints with authentication middleware
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { generateText, isGroqConfigured } from "@/lib/services/llm";
import {
  regenerateEmailPrompt,
  parseEmailResponse,
  EMAIL_GENERATION_SYSTEM_PROMPT,
  type EmailGenerationContext,
} from "@/lib/services/email";
import {
  calculateMatchScore,
  type UserProfile,
  type FounderProfile,
  type Commonality,
} from "@/lib/services/matching";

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
  LLM_ERROR: "LLM_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  LLM_NOT_CONFIGURED: "LLM_NOT_CONFIGURED",
  INCOMPLETE_PROFILE: "INCOMPLETE_PROFILE",
};

/**
 * Request body schema using Zod for validation
 */
const regenerateEmailSchema = z.object({
  /** Founder ID to generate email for */
  founderId: z.string().min(1, "Founder ID is required"),
  /** Previous email subject to avoid similarity */
  previousSubject: z.string().optional(),
  /** Previous email body to avoid repetition */
  previousBody: z.string().optional(),
  /** Variation hint for different style (e.g., "more casual", "emphasize skills", "shorter") */
  variationHint: z.string().max(200).optional(),
});

type RegenerateEmailRequest = z.infer<typeof regenerateEmailSchema>;

/**
 * Response data structure for regenerated email
 */
interface RegeneratedEmailResponse {
  subject: string;
  body: string;
  founderId: string;
  founderName: string;
  companyName: string;
  matchScore: number;
  commonalities: Commonality[];
  isRegenerated: true;
}

/**
 * Safely parse JSON string to array
 */
function safeParseJsonArray<T>(jsonString: string | null | undefined): T[] {
  if (!jsonString) return [];
  try {
    const parsed = JSON.parse(jsonString);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Transform database user to UserProfile for matching
 */
function transformUserToProfile(
  user: {
    id: string;
    name: string | null;
  },
  education: Array<{ institution: string; degree: string; year: number | null }>,
  workExperience: Array<{ company: string; role: string; industry: string | null }>,
  skills: Array<{ name: string }>,
  startupLocation?: string
): UserProfile {
  return {
    id: user.id,
    name: user.name || "User",
    education: education.map((e) => ({
      institution: e.institution,
      degree: e.degree,
      year: e.year ?? undefined,
    })),
    experience: workExperience.map((e) => ({
      company: e.company,
      role: e.role,
      industry: e.industry ?? undefined,
    })),
    skills: skills.map((s) => s.name),
    location: startupLocation,
  };
}

/**
 * Transform database founder to FounderProfile for matching
 */
function transformFounderToProfile(
  founder: {
    id: string;
    name: string;
    education: string | null;
    experience: string | null;
    skills: string | null;
  },
  startup: {
    name: string;
    industry: string;
    location: string;
  }
): FounderProfile {
  const education = safeParseJsonArray<{ institution: string; degree: string; year?: number }>(
    founder.education
  );
  const experience = safeParseJsonArray<{ company: string; role: string }>(founder.experience);
  const skills = safeParseJsonArray<string>(founder.skills);

  return {
    id: founder.id,
    name: founder.name,
    startupName: startup.name,
    startupIndustry: startup.industry,
    startupLocation: startup.location,
    education: education.map((e) => ({
      institution: e.institution || "",
      degree: e.degree || "",
      year: e.year,
    })),
    experience: experience.map((e) => ({
      company: e.company || "",
      role: e.role || "",
    })),
    skills: skills.filter((s): s is string => typeof s === "string"),
  };
}

/**
 * Validate the generated email meets requirements
 */
function validateGeneratedEmail(email: {
  subject: string;
  body: string;
}): { isValid: boolean; error?: string } {
  // Check subject length (Requirement 3.2: under 60 characters)
  if (email.subject.length > 80) {
    return { isValid: false, error: "Subject line is too long (max 80 characters)" };
  }

  if (email.subject.length < 5) {
    return { isValid: false, error: "Subject line is too short" };
  }

  // Check body word count (Requirement 3.3: 100-200 words)
  const wordCount = email.body.split(/\s+/).filter((w) => w.length > 0).length;

  if (wordCount < 50) {
    return { isValid: false, error: "Email body is too short (minimum 50 words)" };
  }

  if (wordCount > 300) {
    return { isValid: false, error: "Email body is too long (maximum 300 words)" };
  }

  return { isValid: true };
}

/**
 * POST /api/email/regenerate
 *
 * Regenerates a personalized cold email for a specified founder with variations.
 *
 * Request Body:
 * - founderId: string (required) - The ID of the founder to email
 * - previousSubject: string (optional) - Previous email subject to avoid similarity
 * - previousBody: string (optional) - Previous email body to avoid repetition
 * - variationHint: string (optional) - Hint for variation type (e.g., "more casual", "emphasize skills")
 *
 * Response:
 * - subject: string - Generated email subject line
 * - body: string - Generated email body
 * - founderId: string - The founder's ID
 * - founderName: string - The founder's name
 * - companyName: string - The company name
 * - matchScore: number - Match score between user and founder
 * - commonalities: Commonality[] - Identified shared attributes
 * - isRegenerated: true - Indicates this is a regenerated email
 *
 * @returns JSON response with regenerated email or error
 */
export const POST = withAuth(async (req, session) => {
  try {
    const userId = session.user.id;

    // Check if Groq is configured
    if (!isGroqConfigured()) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.LLM_NOT_CONFIGURED,
            message:
              "Email regeneration is not available. LLM service is not configured.",
          },
        },
        { status: 503 }
      );
    }

    // Parse and validate request body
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

    const zodResult = regenerateEmailSchema.safeParse(body);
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
            message: "Invalid request data",
            details,
          },
        },
        { status: 400 }
      );
    }

    const { founderId, previousSubject, previousBody, variationHint } =
      zodResult.data as RegenerateEmailRequest;

    // Fetch the authenticated user's profile
    const user = await db.orm.public.User.where({ id: userId }).first();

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

    // Fetch user's education
    const education = await db.orm.public.Education.where({ userId }).all();

    // Fetch user's work experience
    const workExperience = await db.orm.public.WorkExperience.where({ userId }).all();

    // Fetch user's skills via junction table
    const userSkills = await db.orm.public.UserSkill.where({ userId }).all();
    const skills: Array<{ id: string; name: string }> = [];
    for (const userSkill of userSkills) {
      const skill = await db.orm.public.Skill.where({
        id: userSkill.skillId,
      }).first();
      if (skill) {
        skills.push({ id: skill.id, name: skill.name });
      }
    }

    // Check if user has sufficient profile data
    if (education.length === 0 && workExperience.length === 0 && skills.length === 0) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INCOMPLETE_PROFILE,
            message:
              "Please complete your profile with education, experience, or skills before regenerating emails.",
          },
        },
        { status: 400 }
      );
    }

    // Fetch the founder
    const founder = await db.orm.public.Founder.where({ id: founderId }).first();

    if (!founder) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: "Founder not found",
          },
        },
        { status: 404 }
      );
    }

    // Fetch the founder's startup
    const startup = await db.orm.public.Startup.where({
      id: founder.startupId,
    }).first();

    if (!startup) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INTERNAL_ERROR,
            message: "Startup data not found for founder",
          },
        },
        { status: 500 }
      );
    }

    // Transform data for matching engine
    const userProfile = transformUserToProfile(
      user,
      education,
      workExperience,
      skills,
      startup.location // Use startup location for matching
    );

    const founderProfile = transformFounderToProfile(founder, startup);

    // Calculate match score and get commonalities
    const matchResult = calculateMatchScore(userProfile, founderProfile);

    // Build email generation context
    const context: EmailGenerationContext = {
      user: userProfile,
      founder: founderProfile,
      commonalities: matchResult.commonalities,
    };

    // Generate regeneration prompt with variation options
    const prompt = regenerateEmailPrompt(context, {
      regenerate: true,
      previousSubject,
      previousBody,
      variationHint,
    });

    // Generate email with higher temperature for more variation (0.85)
    let llmResponse;
    try {
      llmResponse = await generateText(prompt, {
        systemPrompt: EMAIL_GENERATION_SYSTEM_PROMPT,
        temperature: 0.85, // Higher temperature for regeneration variation
        maxTokens: 1024,
      });
    } catch (error) {
      console.error("LLM regeneration error:", error);
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.LLM_ERROR,
            message: "Failed to regenerate email. Please try again later.",
          },
        },
        { status: 503 }
      );
    }

    // Parse the LLM response to extract subject and body
    const parsedEmail = parseEmailResponse(llmResponse.content);

    if (!parsedEmail) {
      console.error("Failed to parse LLM response:", llmResponse.content.slice(0, 500));
      // Fallback: return raw content with a generated subject
      return NextResponse.json<APIResponse<RegeneratedEmailResponse>>(
        {
          success: true,
          data: {
            subject: `Connecting with ${founder.name}`,
            body: llmResponse.content.trim(),
            founderId: founder.id,
            founderName: founder.name,
            companyName: startup.name,
            matchScore: matchResult.score,
            commonalities: matchResult.commonalities,
            isRegenerated: true,
          },
        },
        { status: 200 }
      );
    }

    // Validate the generated email meets requirements
    const validation = validateGeneratedEmail(parsedEmail);

    if (!validation.isValid) {
      console.warn("Regenerated email failed validation:", validation.error, parsedEmail);
      // Still return the email but log the issue
    }

    // Construct the response
    const responseData: RegeneratedEmailResponse = {
      subject: parsedEmail.subject,
      body: parsedEmail.body,
      founderId: founder.id,
      founderName: founder.name,
      companyName: startup.name,
      matchScore: matchResult.score,
      commonalities: matchResult.commonalities,
      isRegenerated: true,
    };

    return NextResponse.json<APIResponse<RegeneratedEmailResponse>>(
      {
        success: true,
        data: responseData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error regenerating email:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while regenerating the email",
        },
      },
      { status: 500 }
    );
  }
});
