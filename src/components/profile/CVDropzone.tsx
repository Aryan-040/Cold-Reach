'use client';

import React, { useCallback, useState } from 'react';
import { useDropzone, FileRejection } from 'react-dropzone';

// =============================================================================
// CV Dropzone Component
// A styled dropzone for uploading CV files (PDF/DOCX) with drag & drop support
// (Requirements: 1.1, 1.3)
// =============================================================================

/** Accepted file types for CV upload */
const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
};

/** Maximum file size (5MB) */
const MAX_FILE_SIZE = 5 * 1024 * 1024;

/** Parsed CV data returned from the API */
export interface ParsedCVData {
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

/** API response format */
interface CVUploadResponse {
  success: boolean;
  data?: ParsedCVData;
  warnings?: string[];
  error?: {
    code: string;
    message: string;
  };
}

export interface CVDropzoneProps {
  /** Callback when CV is successfully parsed */
  onSuccess: (data: ParsedCVData, warnings?: string[]) => void;
  /** Callback when an error occurs */
  onError?: (error: string) => void;
  /** Custom class name */
  className?: string;
  /** Whether to show inline error messages */
  showInlineError?: boolean;
}

/**
 * Upload icon component
 */
const UploadIcon: React.FC<{ className?: string }> = ({ className = 'h-12 w-12' }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.5}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
    />
  </svg>
);

/**
 * Document icon for displaying selected file
 */
const DocumentIcon: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.5}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
    />
  </svg>
);

/**
 * Loading spinner component
 */
const Spinner: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg
    className={`animate-spin ${className}`}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

/**
 * CVDropzone Component
 * 
 * A drag-and-drop file upload component for CV files. Supports PDF and DOCX files
 * up to 5MB. Displays upload progress and handles errors gracefully.
 * 
 * Requirements Reference:
 * - 1.1: User uploads CV for extraction (PDF/DOCX, max 5MB)
 * - 1.3: Show errors and allow user to correct
 * 
 * @example
 * <CVDropzone
 *   onSuccess={(data, warnings) => {
 *     console.log('Parsed CV:', data);
 *     // Navigate to review page
 *   }}
 *   onError={(error) => {
 *     toast.error(error);
 *   }}
 * />
 */
export function CVDropzone({
  onSuccess,
  onError,
  className = '',
  showInlineError = true,
}: CVDropzoneProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  /**
   * Clear all state
   */
  const resetState = useCallback(() => {
    setIsUploading(false);
    setUploadProgress(0);
    setError(null);
    setSelectedFile(null);
  }, []);

  /**
   * Upload the file to the API and handle the response
   */
  const uploadFile = useCallback(async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);
    setError(null);
    setSelectedFile(file);

    try {
      // Create form data
      const formData = new FormData();
      formData.append('cv', file);

      // Simulate upload progress (since we can't track real progress with fetch)
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      // Send to API
      const response = await fetch('/api/users/me/cv', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const result: CVUploadResponse = await response.json();

      if (!response.ok || !result.success) {
        const errorMessage = result.error?.message || 'Failed to parse CV. Please try again.';
        setError(errorMessage);
        onError?.(errorMessage);
        setIsUploading(false);
        return;
      }

      // Success - call the callback with parsed data
      if (result.data) {
        onSuccess(result.data, result.warnings);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setIsUploading(false);
    }
  }, [onSuccess, onError]);

  /**
   * Handle dropped files
   */
  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      // Clear any previous errors
      setError(null);

      // Handle rejected files
      if (rejectedFiles.length > 0) {
        const rejection = rejectedFiles[0];
        const errorCode = rejection.errors[0]?.code;
        
        let errorMessage: string;
        switch (errorCode) {
          case 'file-too-large':
            errorMessage = 'File is too large. Maximum size is 5MB.';
            break;
          case 'file-invalid-type':
            errorMessage = 'Invalid file type. Please upload a PDF or DOCX file.';
            break;
          default:
            errorMessage = 'File upload failed. Please try again.';
        }
        
        setError(errorMessage);
        onError?.(errorMessage);
        return;
      }

      // Upload the first accepted file
      if (acceptedFiles.length > 0) {
        uploadFile(acceptedFiles[0]);
      }
    },
    [uploadFile, onError]
  );

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragAccept,
    isDragReject,
  } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
    maxSize: MAX_FILE_SIZE,
    multiple: false,
    disabled: isUploading,
  });

  /**
   * Get border color based on drag state
   */
  const getBorderColor = () => {
    if (isDragReject || error) return 'border-error-500';
    if (isDragAccept) return 'border-success-500';
    if (isDragActive) return 'border-primary-500';
    return 'border-slate-300';
  };

  /**
   * Get background color based on drag state
   */
  const getBackgroundColor = () => {
    if (isDragReject || error) return 'bg-error-50';
    if (isDragAccept) return 'bg-success-50';
    if (isDragActive) return 'bg-primary-50';
    return 'bg-white hover:bg-slate-50';
  };

  return (
    <div className={className}>
      <div
        {...getRootProps()}
        className={`
          relative
          flex flex-col items-center justify-center
          p-8 md:p-12
          border-2 border-dashed rounded-xl
          cursor-pointer
          transition-all duration-200 ease-in-out
          focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
          ${getBorderColor()}
          ${getBackgroundColor()}
          ${isUploading ? 'pointer-events-none opacity-70' : ''}
        `}
        role="button"
        tabIndex={0}
        aria-label="Upload CV file"
        aria-disabled={isUploading}
      >
        <input {...getInputProps()} aria-label="CV file input" />

        {/* Loading state */}
        {isUploading && (
          <div className="text-center">
            <Spinner className="h-12 w-12 text-primary-500 mx-auto mb-4" />
            <p className="text-lg font-medium text-slate-900">
              Parsing your CV...
            </p>
            {selectedFile && (
              <p className="mt-1 text-sm text-slate-500">
                {selectedFile.name}
              </p>
            )}
            {/* Progress bar */}
            <div className="mt-4 w-full max-w-xs mx-auto">
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-500 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                  role="progressbar"
                  aria-valuenow={uploadProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500 text-center">
                {uploadProgress}% complete
              </p>
            </div>
          </div>
        )}

        {/* Normal state */}
        {!isUploading && !error && (
          <div className="text-center">
            <UploadIcon className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <p className="text-lg font-medium text-slate-900">
              {isDragActive
                ? 'Drop your CV here'
                : 'Drag and drop your CV here'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              or{' '}
              <span className="text-primary-600 font-medium hover:text-primary-700">
                browse to upload
              </span>
            </p>
            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <DocumentIcon className="h-4 w-4" />
                PDF, DOCX
              </span>
              <span>•</span>
              <span>Max 5MB</span>
            </div>
          </div>
        )}

        {/* Error state */}
        {!isUploading && error && showInlineError && (
          <div className="text-center">
            <div className="flex items-center justify-center h-12 w-12 mx-auto mb-4 rounded-full bg-error-100">
              <svg
                className="h-6 w-6 text-error-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <p className="text-lg font-medium text-error-700">
              Upload failed
            </p>
            <p className="mt-1 text-sm text-error-600">
              {error}
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resetState();
              }}
              className="mt-4 text-sm font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus-visible:underline"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default CVDropzone;
