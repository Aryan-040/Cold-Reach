'use client';

/**
 * Onboarding Page - Resume Upload
 * 
 * A minimal, clean onboarding screen that appears right after sign-in.
 * Similar to Mapped's "Hey, upload your resume." design.
 * 
 * Requirements Reference:
 * - 1.1: User uploads CV for extraction
 * - 1.2: User can manually enter profile information
 */

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Loader2, Zap } from 'lucide-react';
import { useToast } from '@/components/ui';
import { ParsedCVData } from '@/components/profile';

export default function OnboardingPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  /**
   * Handle file upload
   */
  const handleUpload = useCallback(async (file: File) => {
    setIsUploading(true);
    setUploadedFile(file);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/users/me/cv', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || 'Failed to parse CV');
      }

      const data = result.data as ParsedCVData;
      const warnings = result.warnings || [];

      // Store parsed data in sessionStorage for the review page
      sessionStorage.setItem('parsedCV', JSON.stringify(data));
      
      if (warnings.length > 0) {
        sessionStorage.setItem('parsedCVWarnings', JSON.stringify(warnings));
      } else {
        sessionStorage.removeItem('parsedCVWarnings');
      }

      success(
        'Resume parsed!',
        'Review your information before saving.'
      );

      // Navigate to review page
      router.push('/onboarding/review');
    } catch (err) {
      showError('Upload failed', err instanceof Error ? err.message : 'Please try again');
      setUploadedFile(null);
    } finally {
      setIsUploading(false);
    }
  }, [router, success, showError]);

  /**
   * Dropzone configuration
   */
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        handleUpload(acceptedFiles[0]);
      }
    },
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize: 5 * 1024 * 1024, // 5MB
    multiple: false,
    noClick: true,
    noKeyboard: true,
  });

  /**
   * Handle manual entry
   */
  const handleManualEntry = useCallback(() => {
    router.push('/onboarding/manual');
  }, [router]);

  return (
    <div 
      {...getRootProps()}
      className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex flex-col"
    >
      <input {...getInputProps()} />
      
      {/* Drag overlay */}
      {isDragActive && (
        <div className="fixed inset-0 bg-primary-500/10 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl p-12 text-center">
            <Upload className="h-16 w-16 text-primary-500 mx-auto mb-4" />
            <p className="text-xl font-semibold text-slate-900">Drop your resume here</p>
            <p className="text-slate-500 mt-2">PDF or DOCX, up to 5MB</p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-600">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-slate-900">ColdReach</span>
        </div>
        <button
          onClick={handleManualEntry}
          className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          Skip for now →
        </button>
      </header>

      {/* Main content */}
      <main className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-lg text-center">
          {/* Heading */}
          <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
            Hey, upload your resume.
          </h1>
          <p className="mt-3 text-slate-500">
            We&apos;ll extract your background to find the right founders to connect with.
          </p>

          {/* Upload box */}
          <div className="mt-10">
            {isUploading ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
                <Loader2 className="h-10 w-10 text-primary-500 animate-spin mx-auto" />
                <p className="mt-4 text-slate-700 font-medium">
                  Parsing your resume...
                </p>
                {uploadedFile && (
                  <p className="mt-2 text-sm text-slate-500">
                    {uploadedFile.name}
                  </p>
                )}
              </div>
            ) : (
              <button
                onClick={open}
                className="w-full bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:border-slate-300 hover:shadow-md transition-all duration-200 group text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-slate-50 group-hover:bg-slate-100 transition-colors">
                    <Upload className="h-6 w-6 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-slate-900 font-medium">
                      Drag and drop anywhere
                    </p>
                    <p className="text-sm text-primary-600 hover:text-primary-700">
                      or <span className="underline">upload</span>
                    </p>
                  </div>
                </div>
              </button>
            )}
          </div>

          {/* Supported formats */}
          <p className="mt-4 text-xs text-slate-400">
            PDF or DOCX • Max 5MB
          </p>

          {/* Manual entry link */}
          <div className="mt-12">
            <button
              onClick={handleManualEntry}
              className="text-sm text-slate-500 hover:text-slate-700 transition-colors inline-flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              I&apos;d rather enter my details manually
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 text-center">
        <p className="text-xs text-slate-400">
          Your data is processed securely and never shared without permission.
        </p>
      </footer>
    </div>
  );
}
