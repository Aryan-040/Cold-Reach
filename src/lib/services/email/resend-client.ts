/**
 * Resend Email Client Service
 *
 * Provides email sending functionality using the Resend API.
 * Includes test mode support for development without sending to real recipients.
 *
 * Requirements Reference:
 * - 4.1: WHEN in test mode, redirect all emails to user's own email
 * - 4.2: WHEN sending in test mode, prepend "[TEST] To: {email}" to subject
 * - 4.3: Send email using configured SMTP service (Resend)
 * - 4.6: Prevent sending duplicate emails to same founder within 7-day period
 */

import { Resend } from "resend";
import { applyTestModeTransform } from "./test-mode";

/**
 * Initialize Resend client with API key from environment
 * Returns null if API key is not configured
 */
const getResendClient = (): Resend | null => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === "your-resend-api-key-here") {
    return null;
  }
  return new Resend(apiKey);
};

/**
 * Payload for sending an email
 */
export interface SendEmailPayload {
  /** Recipient email address */
  to: string;
  /** Sender email address (defaults to configured EMAIL_FROM) */
  from?: string;
  /** Email subject line */
  subject: string;
  /** Email body content (plain text) */
  body: string;
  /** Optional reply-to email address */
  replyTo?: string;
}

/**
 * Result of sending an email
 */
export interface SendEmailResult {
  /** Whether the email was sent successfully */
  success: boolean;
  /** Message ID from Resend (only on success) */
  messageId?: string;
  /** Error message (only on failure) */
  error?: string;
}

/**
 * Get the default sender email from environment
 */
function getDefaultSender(): string {
  return process.env.EMAIL_FROM || "outreach@yourdomain.com";
}

/**
 * Send an email using Resend
 *
 * Implements test mode logic as per design.md:
 * - If testMode is true, sends to the sender's email instead
 * - Modifies subject to: `[TEST] To: ${originalRecipient} | ${subject}`
 *
 * Requirements:
 * - 4.1: Redirect to user email in test mode
 * - 4.2: Prepend test indicator to subject
 * - 4.3: Send via Resend SMTP
 *
 * @param payload - Email payload containing to, from, subject, body, replyTo
 * @param testMode - Override test mode setting (uses env TEST_MODE if not provided)
 * @returns Promise<SendEmailResult> - Success status, messageId or error
 */
export async function sendEmail(
  payload: SendEmailPayload,
  testMode?: boolean
): Promise<SendEmailResult> {
  const resend = getResendClient();

  if (!resend) {
    return {
      success: false,
      error: "Resend is not configured. Please set RESEND_API_KEY environment variable.",
    };
  }

  const senderEmail = payload.from || getDefaultSender();
  
  // Use the test mode utility to transform recipient and subject
  // The replyTo or sender email is used as the user's email for test mode redirect
  const userEmail = payload.replyTo || senderEmail;
  const transformed = applyTestModeTransform(
    payload.to,
    userEmail,
    payload.subject,
    testMode
  );

  try {
    const { data, error } = await resend.emails.send({
      from: senderEmail,
      to: transformed.to,
      subject: transformed.subject,
      text: payload.body,
      replyTo: payload.replyTo,
    });

    if (error) {
      console.error("Resend error:", error);
      return {
        success: false,
        error: error.message || "Failed to send email via Resend",
      };
    }

    return {
      success: true,
      messageId: data?.id,
    };
  } catch (error) {
    console.error("Error sending email via Resend:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred while sending email";
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Check if Resend is properly configured
 *
 * @returns boolean - True if RESEND_API_KEY is set
 */
export function isResendConfigured(): boolean {
  const apiKey = process.env.RESEND_API_KEY;
  return !!(apiKey && apiKey !== "your-resend-api-key-here");
}

/**
 * Validate Resend connection by making a test API call
 *
 * This validates that the API key is valid and the account is active.
 * Does NOT send any emails - just validates the configuration.
 *
 * @returns Promise<{ connected: boolean; error?: string }> - Connection status
 */
export async function validateResendConnection(): Promise<{
  connected: boolean;
  error?: string;
}> {
  const resend = getResendClient();

  if (!resend) {
    return {
      connected: false,
      error: "Resend is not configured. Please set RESEND_API_KEY environment variable.",
    };
  }

  try {
    // Use the domains list API as a lightweight way to validate the API key
    // This doesn't send any emails, just checks if the key is valid
    const { error } = await resend.domains.list();

    if (error) {
      return {
        connected: false,
        error: error.message || "Invalid API key or account issue",
      };
    }

    return {
      connected: true,
    };
  } catch (error) {
    console.error("Error validating Resend connection:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Failed to validate Resend connection";
    return {
      connected: false,
      error: errorMessage,
    };
  }
}

/**
 * Check if an email can be sent to a founder based on the 7-day duplicate rule
 *
 * Note: This is a helper type/interface. The actual duplicate checking logic
 * should be implemented in the API route where database access is available.
 */
export interface DuplicateCheckResult {
  /** Whether sending is allowed */
  canSend: boolean;
  /** Warning message if there's a recent email */
  warning?: string;
  /** Date of the last email sent to this founder */
  lastSentAt?: Date;
  /** Days until the duplicate window expires */
  daysRemaining?: number;
}

/**
 * Calculate days remaining in the duplicate prevention window
 *
 * @param lastSentAt - Date when the last email was sent
 * @param windowDays - Number of days for duplicate prevention (default: 7)
 * @returns Number of days remaining, or 0 if window has passed
 */
export function calculateDaysRemaining(
  lastSentAt: Date,
  windowDays: number = 7
): number {
  const now = new Date();
  const windowEnd = new Date(lastSentAt);
  windowEnd.setDate(windowEnd.getDate() + windowDays);

  const msRemaining = windowEnd.getTime() - now.getTime();
  const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));

  return Math.max(0, daysRemaining);
}
