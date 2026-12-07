/**
 * Email Generation API Endpoint
 *
 * POST /api/email/generate - Generates a personalized cold email for a founder
 *
 * Requirements Reference:
 * - 3.1: WHEN the user clicks "Generate Email" for a founder, THE system SHALL
 *        produce a personalized email within 5 seconds using an open-source LLM
 * - 3.2: THE generated email SHALL include: subject line, greeting, commonality reference,
 *        value proposition, call to action, and professional closing
 * - 3.3: THE generated email SHALL be between 100-200 words
 * - 6.4: THE system SHALL protect all API endpoints with authentication middleware
 * - 9.2: THE system SHALL return consistent JSON response format
 * - 9.3: THE system SHALL implement request validation using Zod schemas
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, type AuthenticatedHandler } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import {
  generateText,
  isGroqConfigured,
} from "@/lib/services/llm";
import {
  generateEmailPrompt,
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
};

/**
 * Request body schema using Zod for validation
 */
const generateEmailSchema = z.object({
  founderId: z.string().min(1, "Founder ID is required"),
  tone: z
    .enum(["professional", "friendly", "casual"])
    .optional()
    .default("professional"),
});

type GenerateEmailRequest = z.infer<typeof generateEmailSchema>;

/**
 * Response data structure for generated email
 */
interface GeneratedEmailResponse {
  subject: string;
  body: string;
  founderId: string;
  founderName: string;
  commonalities: Commonality[];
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
  const experience = safeParseJsonArray<{ company: string; role: string }>(
    founder.experience
  );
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
 * POST /api/email/generate
 *
 * Generates a personalized cold email for a specified founder.
 *
 * Request Body:
 * - founderId: string (required) - The ID of the founder to email
 * - tone: 'professional' | 'friendly' | 'casual' (optional) - Email tone
 *
 * Response:
 * - subject: string - Generated email subject line
 * - body: string - Generated email body
 * - founderId: string - The founder's ID
 * - founderName: string - The founder's name
 * - commonalities: Commonality[] - Identified shared attributes
 *
 * @returns JSON response with generated email or error
 */
const handler: AuthenticatedHandler = async (req, session) => {
  try {
    const userId = session.user.id;

    // Check if Groq is configured
    if (!isGroqConfigured()) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.LLM_ERROR,
            message:
              "Email generation is not available. LLM service is not configured.",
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

    const zodResult = generateEmailSchema.safeParse(body);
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

    const { founderId } = zodResult.data as GenerateEmailRequest;
    // Note: tone parameter is accepted but not currently used by the prompt template
    // It's available for future enhancement

    // Fetch the authenticated user's profile with relations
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
    const workExperience = await db.orm.public.WorkExperience.where({
      userId,
    }).all();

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
            code: ERROR_CODES.VALIDATION_ERROR,
            message:
              "Please complete your profile with education, experience, or skills before generating emails.",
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

    // Build the email generation context
    const emailContext: EmailGenerationContext = {
      user: userProfile,
      founder: founderProfile,
      commonalities: matchResult.commonalities,
    };

    // Generate the prompt using the email service
    const userPrompt = generateEmailPrompt(emailContext);

    // Generate email using Groq LLM
    // Requirement 3.1: Within 5 seconds - Groq is fast enough for this
    let llmResponse;
    try {
      llmResponse = await generateText(userPrompt, {
        systemPrompt: EMAIL_GENERATION_SYSTEM_PROMPT,
        maxTokens: 512,
        temperature: 0.7,
      });
    } catch (error) {
      console.error("LLM generation error:", error);
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.LLM_ERROR,
            message:
              "Failed to generate email. Please try again later.",
          },
        },
        { status: 503 }
      );
    }

    // Parse the LLM response to extract subject and body
    const parsedEmail = parseEmailResponse(llmResponse.content);

    if (!parsedEmail) {
      console.error(
        "Failed to parse LLM response:",
        llmResponse.content.slice(0, 500)
      );
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.LLM_ERROR,
            message:
              "Failed to parse generated email. Please try regenerating.",
          },
        },
        { status: 500 }
      );
    }

    // Construct the response
    const responseData: GeneratedEmailResponse = {
      subject: parsedEmail.subject,
      body: parsedEmail.body,
      founderId: founder.id,
      founderName: founder.name,
      commonalities: matchResult.commonalities,
    };

    return NextResponse.json<APIResponse<GeneratedEmailResponse>>(
      {
        success: true,
        data: responseData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error generating email:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while generating the email",
        },
      },
      { status: 500 }
    );
  }
};

export const POST = withAuth(handler);
