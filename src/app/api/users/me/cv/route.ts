/**
 * CV Upload API Endpoint
 * 
 * POST /api/users/me/cv - Upload and parse CV file (PDF or DOCX)
 * 
 * Requirements Reference:
 * - 1.1: WHEN the user uploads a PDF or DOCX file, THE system SHALL extract and 
 *        display fields within 10 seconds
 * - 1.3: WHEN CV parsing fails to extract a required field, THE system SHALL 
 *        highlight the missing field
 * - 9.2: THE system SHALL return consistent JSON response format
 * 
 * File Validation:
 * - Maximum file size: 5MB
 * - Allowed types: PDF, DOCX
 */

import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-utils";
import { 
  parseCV, 
  MAX_FILE_SIZE, 
  SUPPORTED_MIME_TYPES
} from "@/lib/services/cv-parser";

/**
 * API Response type following the design document format
 */
interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  warnings?: string[];
}

/**
 * Response data for successful CV parsing
 */
interface CVUploadResponse {
  name: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  education: Array<{
    institution: string;
    degree: string;
    year: number | null;
  }>;
  experience: Array<{
    company: string;
    role: string;
    duration: string | null;
  }>;
  skills: string[];
  interests: string[];
}

/**
 * Error codes for CV upload endpoint
 */
const ERROR_CODES = {
  NO_FILE: "NO_FILE",
  INVALID_FILE_TYPE: "INVALID_FILE_TYPE",
  FILE_TOO_LARGE: "FILE_TOO_LARGE",
  CV_PARSE_ERROR: "CV_PARSE_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

/**
 * Type guard to check if a MIME type is supported
 */
function isSupportedMimeType(mimeType: string): mimeType is "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document" {
  return mimeType === SUPPORTED_MIME_TYPES.PDF || mimeType === SUPPORTED_MIME_TYPES.DOCX;
}

/**
 * POST /api/users/me/cv
 * 
 * Upload and parse a CV file (PDF or DOCX).
 * 
 * Request: multipart/form-data with 'cv' field containing the file
 * 
 * Response includes:
 * - Parsed CV data (name, email, education, experience, skills, etc.)
 * - Warnings array listing any fields that couldn't be extracted
 * 
 * Requirements:
 * - 1.1: Extract and display CV fields within 10 seconds
 * - 1.3: Highlight missing fields (returned as warnings array)
 * 
 * @param req - The incoming request with multipart form data
 * @returns JSON response with parsed CV data or error
 */
export const POST = withAuth(async (req: Request) => {
  try {
    // Parse multipart form data
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NO_FILE,
            message: "Invalid form data. Please upload a file using multipart/form-data.",
          },
        },
        { status: 400 }
      );
    }

    // Get the CV file from form data
    const file = formData.get("cv") as File | null;

    if (!file) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.NO_FILE,
            message: "No file provided. Please upload a CV file with field name 'cv'.",
          },
        },
        { status: 400 }
      );
    }

    // Validate file type
    if (!isSupportedMimeType(file.type)) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.INVALID_FILE_TYPE,
            message: `Invalid file type: ${file.type || "unknown"}. Only PDF and DOCX files are allowed.`,
          },
        },
        { status: 400 }
      );
    }

    // After this check, file.type is narrowed to supported MIME types
    const mimeType = file.type;

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      const maxSizeMB = MAX_FILE_SIZE / (1024 * 1024);
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.FILE_TOO_LARGE,
            message: `File size (${fileSizeMB}MB) exceeds maximum allowed size of ${maxSizeMB}MB.`,
          },
        },
        { status: 400 }
      );
    }

    // Convert file to buffer for parsing
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse the CV (mimeType is validated above to be a supported type)
    const result = await parseCV(buffer, mimeType);

    // Check if parsing failed
    if (!result.success || !result.data) {
      return NextResponse.json<APIResponse>(
        {
          success: false,
          error: {
            code: ERROR_CODES.CV_PARSE_ERROR,
            message: result.error?.message || "Failed to parse CV file.",
          },
        },
        { status: 400 }
      );
    }

    // Build warnings array for missing required fields (Requirement 1.3)
    const warnings: string[] = [];
    
    if (!result.data.name) {
      warnings.push("name");
    }
    if (!result.data.email) {
      warnings.push("email");
    }
    if (result.data.education.length === 0) {
      warnings.push("education");
    }
    if (result.data.experience.length === 0) {
      warnings.push("experience");
    }
    if (result.data.skills.length === 0) {
      warnings.push("skills");
    }

    // Construct response data (exclude rawText for cleaner response)
    const responseData: CVUploadResponse = {
      name: result.data.name,
      email: result.data.email,
      phone: result.data.phone,
      linkedinUrl: result.data.linkedinUrl,
      education: result.data.education,
      experience: result.data.experience,
      skills: result.data.skills,
      interests: result.data.interests,
    };

    // Return parsed data with warnings for missing fields
    return NextResponse.json<APIResponse<CVUploadResponse>>(
      {
        success: true,
        data: responseData,
        warnings: warnings.length > 0 ? warnings : undefined,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error processing CV upload:", error);
    return NextResponse.json<APIResponse>(
      {
        success: false,
        error: {
          code: ERROR_CODES.INTERNAL_ERROR,
          message: "An unexpected error occurred while processing the CV.",
        },
      },
      { status: 500 }
    );
  }
});
