/**
 * LLM Services Module
 *
 * Provides integration with LLM providers for email generation.
 * Currently supports Groq free tier with open-source models.
 *
 * Requirements Reference: 3.1 - Use open-source LLM for email generation
 */

export {
  generateText,
  generateTextStream,
  isGroqConfigured,
  validateGroqConnection,
  GROQ_MODELS,
  type LLMResponse,
  type GenerateTextOptions,
  type GroqModel,
} from "./groq-client";
