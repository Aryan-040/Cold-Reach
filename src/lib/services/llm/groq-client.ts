/**
 * Groq LLM Client
 *
 * Provides integration with Groq's free tier API for generating personalized
 * cold emails using open-source LLMs (Llama 3, Mistral, etc.)
 *
 * Requirements Reference: 3.1 - System shall produce personalized email within 5 seconds
 */

import Groq from "groq-sdk";

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * Response from LLM generation
 */
export interface LLMResponse {
  /** Generated text content */
  content: string;
  /** Model used for generation */
  model: string;
  /** Token usage statistics */
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
}

/**
 * Options for text generation
 */
export interface GenerateTextOptions {
  /** Maximum tokens to generate (default: 1024) */
  maxTokens?: number;
  /** Temperature for randomness 0-2 (default: 0.7) */
  temperature?: number;
  /** Model to use (default: llama3-70b-8192 or env LLM_MODEL) */
  model?: string;
  /** System prompt to set context */
  systemPrompt?: string;
}

/**
 * Available Groq models
 * - llama-3.3-70b-versatile: Best quality, 280 tokens/sec
 * - llama-3.1-8b-instant: Faster, good for simple tasks, 560 tokens/sec
 * - openai/gpt-oss-120b: High quality alternative, 500 tokens/sec
 * - openai/gpt-oss-20b: Lightweight, fast responses, 1000 tokens/sec
 */
export const GROQ_MODELS = {
  LLAMA3_70B: "llama-3.3-70b-versatile",
  LLAMA3_8B: "llama-3.1-8b-instant",
  GPT_OSS_120B: "openai/gpt-oss-120b",
  GPT_OSS_20B: "openai/gpt-oss-20b",
} as const;

export type GroqModel = (typeof GROQ_MODELS)[keyof typeof GROQ_MODELS];

/**
 * Default model to use if not specified
 */
const DEFAULT_MODEL = process.env.LLM_MODEL || GROQ_MODELS.LLAMA3_70B;

/**
 * Generate text using Groq LLM
 *
 * @param prompt - The user prompt to send to the model
 * @param options - Configuration options for generation
 * @returns LLMResponse with generated content and metadata
 * @throws Error if API call fails
 *
 * @example
 * ```typescript
 * const response = await generateText(
 *   "Write a short introduction for a cold email to a startup founder",
 *   { maxTokens: 500, temperature: 0.7 }
 * );
 * console.log(response.content);
 * ```
 */
export async function generateText(
  prompt: string,
  options?: GenerateTextOptions
): Promise<LLMResponse> {
  const messages: Groq.Chat.ChatCompletionMessageParam[] = [];

  // Add system prompt if provided
  if (options?.systemPrompt) {
    messages.push({
      role: "system",
      content: options.systemPrompt,
    });
  }

  // Add user prompt
  messages.push({
    role: "user",
    content: prompt,
  });

  const completion = await groq.chat.completions.create({
    messages,
    model: options?.model || DEFAULT_MODEL,
    max_tokens: options?.maxTokens || 1024,
    temperature: options?.temperature || 0.7,
  });

  const content = completion.choices[0]?.message?.content || "";

  return {
    content,
    model: completion.model,
    usage: completion.usage
      ? {
          promptTokens: completion.usage.prompt_tokens,
          completionTokens: completion.usage.completion_tokens,
        }
      : undefined,
  };
}

/**
 * Generate text with streaming support
 *
 * @param prompt - The user prompt to send to the model
 * @param options - Configuration options for generation
 * @returns AsyncGenerator yielding text chunks
 *
 * @example
 * ```typescript
 * for await (const chunk of generateTextStream("Write a cold email")) {
 *   process.stdout.write(chunk);
 * }
 * ```
 */
export async function* generateTextStream(
  prompt: string,
  options?: GenerateTextOptions
): AsyncGenerator<string, void, unknown> {
  const messages: Groq.Chat.ChatCompletionMessageParam[] = [];

  if (options?.systemPrompt) {
    messages.push({
      role: "system",
      content: options.systemPrompt,
    });
  }

  messages.push({
    role: "user",
    content: prompt,
  });

  const stream = await groq.chat.completions.create({
    messages,
    model: options?.model || DEFAULT_MODEL,
    max_tokens: options?.maxTokens || 1024,
    temperature: options?.temperature || 0.7,
    stream: true,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) {
      yield content;
    }
  }
}

/**
 * Check if Groq client is properly configured
 *
 * @returns true if GROQ_API_KEY is set
 */
export function isGroqConfigured(): boolean {
  return !!process.env.GROQ_API_KEY;
}

/**
 * Validate Groq connection by making a minimal API call
 *
 * @returns Object with status and optional error message
 */
export async function validateGroqConnection(): Promise<{
  connected: boolean;
  error?: string;
}> {
  if (!isGroqConfigured()) {
    return {
      connected: false,
      error: "GROQ_API_KEY environment variable is not set",
    };
  }

  try {
    // Make a minimal API call to validate connection
    await groq.chat.completions.create({
      messages: [{ role: "user", content: "Hi" }],
      model: GROQ_MODELS.GPT_OSS_20B, // Use lightweight model for validation
      max_tokens: 1,
    });

    return { connected: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error connecting to Groq";
    return {
      connected: false,
      error: message,
    };
  }
}
