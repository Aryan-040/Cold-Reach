/**
 * Email Prompt Templates
 *
 * Provides prompt templates for generating personalized cold emails using LLM.
 * Supports both initial generation and regeneration with variations.
 *
 * Requirements Reference:
 * - 3.2: Generate email with subject line, greeting, commonality reference, value proposition, CTA
 * - 3.3: Email should be 100-200 words
 * - 3.5: Regenerate option that creates alternative versions
 */

import { type UserProfile, type FounderProfile, type Commonality } from "../matching/types";

// ============================================================================
// Type Aliases for Task 34 Compatibility
// ============================================================================

/**
 * User context for email generation
 * Contains the user's professional background information
 * 
 * This is an alias for UserProfile from matching/types.ts for API compatibility
 */
export type UserContext = UserProfile;

/**
 * Founder context for email generation
 * Contains the founder's professional background and company information
 * 
 * This is an alias for FounderProfile from matching/types.ts for API compatibility
 */
export type FounderContext = FounderProfile;

/**
 * Input for building an email prompt
 * Alias for EmailGenerationContext for API compatibility
 */
export interface EmailPromptInput {
  /** User's professional context */
  user: UserContext;
  /** Founder's professional context */
  founder: FounderContext;
  /** Identified commonalities between user and founder */
  commonalities: Commonality[];
}

/**
 * Context for email generation containing user and founder profiles
 */
export interface EmailGenerationContext {
  /** User profile with education, experience, and skills */
  user: UserProfile;
  /** Founder profile with startup details */
  founder: FounderProfile;
  /** Identified commonalities between user and founder */
  commonalities: Commonality[];
}

/**
 * Options for email generation prompt
 */
export interface EmailPromptOptions {
  /** Whether this is a regeneration request */
  regenerate?: boolean;
  /** Previous email subject to avoid similarity */
  previousSubject?: string;
  /** Previous email body to avoid repetition */
  previousBody?: string;
  /** Hint for the type of variation desired (e.g., "more casual", "emphasize skills", "shorter") */
  variationHint?: string;
}

/**
 * Result of email generation
 */
export interface GeneratedEmail {
  /** Email subject line (under 60 characters) */
  subject: string;
  /** Email body content */
  body: string;
}

/**
 * Format user education for prompt
 */
function formatEducation(
  education: Array<{ institution: string; degree: string; year?: number }>
): string {
  if (education.length === 0) return "Not specified";
  return education
    .map((e) => `${e.degree} from ${e.institution}${e.year ? ` (${e.year})` : ""}`)
    .join(", ");
}

/**
 * Format user experience for prompt
 */
function formatExperience(
  experience: Array<{ company: string; role: string; industry?: string }>
): string {
  if (experience.length === 0) return "Not specified";
  return experience.map((e) => `${e.role} at ${e.company}`).join(", ");
}

/**
 * Format commonalities for prompt with emphasis on strongest connections
 */
function formatCommonalities(commonalities: Commonality[]): string {
  if (commonalities.length === 0) {
    return "No specific commonalities identified - focus on genuine interest in their work";
  }

  // Sort by points descending to prioritize strongest connections
  const sorted = [...commonalities].sort((a, b) => b.points - a.points);

  return sorted.map((c) => `- ${c.description} (strength: ${c.points} points)`).join("\n");
}

/**
 * Build the base email generation prompt
 *
 * @param context - Email generation context with user/founder profiles and commonalities
 * @returns Base prompt string for email generation
 */
function buildBasePrompt(context: EmailGenerationContext): string {
  const { user, founder, commonalities } = context;

  return `You are writing a brief, personalized cold email from ${user.name} to ${founder.name}, founder of ${founder.startupName}.

USER BACKGROUND:
- Name: ${user.name}
- Education: ${formatEducation(user.education)}
- Experience: ${formatExperience(user.experience)}
- Skills: ${user.skills.length > 0 ? user.skills.join(", ") : "Not specified"}
${user.location ? `- Location: ${user.location}` : ""}

FOUNDER/STARTUP INFORMATION:
- Founder: ${founder.name}
- Company: ${founder.startupName}
- Industry: ${founder.startupIndustry}
- Location: ${founder.startupLocation}

SHARED CONNECTIONS (prioritized by strength):
${formatCommonalities(commonalities)}`;
}

/**
 * Build the email writing instructions
 *
 * @param options - Options for customizing the prompt
 * @returns Instructions string
 */
function buildWritingInstructions(options?: EmailPromptOptions): string {
  const baseInstructions = `
WRITING GUIDELINES:
1. Open with the strongest shared connection - make it specific and genuine
2. Briefly explain who ${options?.regenerate ? "the sender" : "you"} are (1-2 sentences max)
3. State a clear reason for reaching out that shows genuine interest
4. End with a specific, low-commitment ask (e.g., "Would you have 15 minutes for a quick call?")

CONSTRAINTS:
- Keep the email between 100-200 words - brevity is key
- Subject line must be under 60 characters and attention-grabbing
- Be genuine, not salesy or overly formal
- NO generic phrases like "I hope this email finds you well" or "I'm reaching out because"
- NO excessive flattery or hype words
- Write as a real person would, not as a template`;

  return baseInstructions;
}

/**
 * Build variation instructions for regeneration requests
 *
 * @param options - Regeneration options with previous email and variation hints
 * @returns Variation instructions string
 */
function buildVariationInstructions(options: EmailPromptOptions): string {
  const instructions: string[] = ["\n\nREGENERATION REQUIREMENTS:"];

  instructions.push("Generate a COMPLETELY DIFFERENT email from the previous version.");
  instructions.push("This is a fresh take - try a new angle, different opening, varied structure.");

  if (options.previousSubject) {
    instructions.push(
      `\nPREVIOUS SUBJECT LINE (avoid similar wording): "${options.previousSubject}"`
    );
    instructions.push("Create a distinctly different subject line with a new hook.");
  }

  if (options.previousBody) {
    // Extract first 200 chars for context without making prompt too long
    const bodyPreview =
      options.previousBody.length > 200
        ? options.previousBody.substring(0, 200) + "..."
        : options.previousBody;
    instructions.push(`\nPREVIOUS EMAIL OPENING (avoid repetition):\n"${bodyPreview}"`);
    instructions.push("Use a different opening approach and structure.");
  }

  if (options.variationHint) {
    instructions.push(`\nSPECIFIC VARIATION REQUESTED: ${options.variationHint}`);

    // Add specific guidance based on common variation hints
    const hintLower = options.variationHint.toLowerCase();

    if (hintLower.includes("casual") || hintLower.includes("friendly")) {
      instructions.push(
        "- Use a more conversational, relaxed tone while maintaining professionalism"
      );
    } else if (hintLower.includes("formal") || hintLower.includes("professional")) {
      instructions.push("- Use a more formal, polished tone while staying warm");
    } else if (hintLower.includes("shorter") || hintLower.includes("brief")) {
      instructions.push("- Aim for the lower end of the word count (100-120 words)");
    } else if (hintLower.includes("longer") || hintLower.includes("detailed")) {
      instructions.push("- Aim for the higher end of the word count (180-200 words)");
    } else if (hintLower.includes("skill") || hintLower.includes("technical")) {
      instructions.push("- Emphasize technical skills and relevant expertise more prominently");
    } else if (hintLower.includes("story") || hintLower.includes("personal")) {
      instructions.push("- Include a brief personal story or anecdote that connects to them");
    } else if (hintLower.includes("question") || hintLower.includes("curious")) {
      instructions.push("- Lead with an interesting question or observation about their work");
    } else if (hintLower.includes("direct") || hintLower.includes("straightforward")) {
      instructions.push("- Get to the point quickly with minimal preamble");
    }
  } else {
    instructions.push("\nSuggested variations to try:");
    instructions.push("- Try a different opening hook (question, observation, shared experience)");
    instructions.push("- Emphasize a different commonality than before");
    instructions.push("- Use a different tone (more casual or more professional)");
    instructions.push("- Structure the email differently");
  }

  return instructions.join("\n");
}

/**
 * Build the output format instructions
 */
function buildOutputFormat(): string {
  return `

OUTPUT FORMAT (follow exactly):
Subject: [subject line under 60 characters]

[email body - 100-200 words, no greeting line like "Dear X" needed]`;
}

/**
 * Generate the email prompt for initial email generation
 *
 * @param context - Email generation context with user/founder profiles and commonalities
 * @returns Complete prompt string for initial email generation
 */
export function generateEmailPrompt(context: EmailGenerationContext): string {
  const basePrompt = buildBasePrompt(context);
  const instructions = buildWritingInstructions();
  const outputFormat = buildOutputFormat();

  return `${basePrompt}${instructions}${outputFormat}`;
}

/**
 * Generate the email prompt for regeneration with variation support
 *
 * @param context - Email generation context with user/founder profiles and commonalities
 * @param options - Regeneration options including previous email and variation hints
 * @returns Complete prompt string for email regeneration
 *
 * @example
 * ```typescript
 * const prompt = regenerateEmailPrompt(context, {
 *   previousSubject: "Fellow IIT Delhi alumnus reaching out",
 *   previousBody: "Hi Amit, As a fellow IIT Delhi graduate...",
 *   variationHint: "more casual"
 * });
 * ```
 */
export function regenerateEmailPrompt(
  context: EmailGenerationContext,
  options: EmailPromptOptions
): string {
  const basePrompt = buildBasePrompt(context);
  const instructions = buildWritingInstructions({ ...options, regenerate: true });
  const variationInstructions = buildVariationInstructions(options);
  const outputFormat = buildOutputFormat();

  return `${basePrompt}${instructions}${variationInstructions}${outputFormat}`;
}

/**
 * Parse LLM response to extract subject and body
 *
 * @param response - Raw LLM response text
 * @returns Parsed email with subject and body, or null if parsing fails
 */
export function parseEmailResponse(response: string): GeneratedEmail | null {
  // Try to match the expected format
  const subjectMatch = response.match(/Subject:\s*(.+?)(?:\n|\r\n)/);

  if (!subjectMatch) {
    // Try alternative patterns
    const altSubjectMatch = response.match(/^(.+?)(?:\n\n|\r\n\r\n)/);
    if (altSubjectMatch && altSubjectMatch[1].length < 80) {
      const body = response.substring(altSubjectMatch[0].length).trim();
      return {
        subject: altSubjectMatch[1].trim(),
        body,
      };
    }
    return null;
  }

  const subject = subjectMatch[1].trim();

  // Extract body - everything after the subject line and blank lines
  const subjectEndIndex = response.indexOf(subjectMatch[0]) + subjectMatch[0].length;
  let body = response.substring(subjectEndIndex).trim();

  // Clean up any extra formatting
  body = body.replace(/^\n+/, "").trim();

  if (!body || body.length < 50) {
    return null;
  }

  return {
    subject: subject.substring(0, 60), // Ensure subject is under 60 chars
    body,
  };
}

/**
 * System prompt for email generation
 */
export const EMAIL_GENERATION_SYSTEM_PROMPT = `You are an expert at writing personalized, genuine cold emails that get responses. You understand that the best cold emails:

1. Feel personal and human, not templated
2. Lead with a genuine connection or shared experience
3. Are concise and respect the recipient's time
4. Have a clear, low-friction ask
5. Avoid corporate jargon and salesy language

Your emails consistently achieve high response rates because they feel like they're from a real person who has taken the time to research the recipient.

Always follow the exact output format requested.`;

// ============================================================================
// Task 34 API Compatibility Exports
// ============================================================================

/**
 * Build a well-structured prompt for the Groq LLM to generate a personalized cold email.
 * 
 * This function is an alias for generateEmailPrompt() for API compatibility with Task 34.
 * 
 * The prompt instructs the LLM to:
 * - Open with the strongest shared connection
 * - Briefly explain who the user is (1-2 sentences)
 * - State a clear reason for reaching out
 * - End with a specific, low-commitment ask
 * - Keep email under 150 words, genuine not salesy
 * - Output format: Subject line + body
 *
 * @param input - EmailPromptInput containing user, founder, and commonalities
 * @returns Formatted prompt string for the LLM
 *
 * @example
 * ```typescript
 * const prompt = buildEmailPrompt({
 *   user: { name: "John Doe", education: [...], experience: [...], skills: [...] },
 *   founder: { name: "Jane Smith", startupName: "TechStartup", startupIndustry: "AI", startupLocation: "Bangalore" },
 *   commonalities: [{ type: "education", description: "Both attended IIT Delhi", points: 25 }]
 * });
 * ```
 */
export function buildEmailPrompt(input: EmailPromptInput): string {
  return generateEmailPrompt(input);
}

/**
 * Build a variation prompt for email regeneration with a specific style variation.
 * 
 * This provides a convenient API for generating email variations with predefined styles.
 *
 * @param input - EmailPromptInput containing user, founder, and commonalities
 * @param variation - The type of variation to emphasize
 * @returns Formatted prompt string for the LLM
 */
export function buildEmailPromptVariation(
  input: EmailPromptInput,
  variation: "casual" | "professional" | "curiosity" | "value"
): string {
  const variationHints: Record<string, string> = {
    casual: "more casual and friendly tone",
    professional: "more professional and formal tone",
    curiosity: "lead with genuine curiosity about their work",
    value: "emphasize potential value and what you can contribute",
  };

  return regenerateEmailPrompt(input, {
    regenerate: true,
    variationHint: variationHints[variation],
  });
}
