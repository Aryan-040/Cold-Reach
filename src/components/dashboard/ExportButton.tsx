'use client';

import { useState, useCallback } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

/**
 * ExportButton Component
 * 
 * A button component for exporting outreach history as CSV.
 * Triggers a download from /api/outreach/export with optional filters.
 * 
 * Requirements Reference:
 * - 5.6: THE system SHALL provide CSV export of outreach history with all fields
 * - 8.4: THE system SHALL provide loading states for all async operations
 * - 8.5: THE system SHALL display toast notifications for success/error states
 */

export interface ExportButtonProps {
  /** Optional filters to apply to the export */
  filters?: {
    /** Status values to filter by (e.g., ['SENT', 'DRAFT']) */
    status?: string[];
    /** Start date filter (ISO date string) */
    startDate?: string;
    /** End date filter (ISO date string) */
    endDate?: string;
  };
  /** Disable the button (e.g., when no data to export) */
  disabled?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * ExportButton Component
 * 
 * Downloads outreach history as a CSV file with optional filtering.
 * Shows loading state during export and handles errors gracefully.
 * 
 * @example
 * // Basic usage
 * <ExportButton />
 * 
 * // With filters
 * <ExportButton filters={{ status: ['SENT'], startDate: '2024-01-01' }} />
 * 
 * // Disabled state
 * <ExportButton disabled={true} />
 */
export function ExportButton({ 
  filters, 
  disabled = false, 
  className = '' 
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { error: showError } = useToast();

  const handleExport = useCallback(async () => {
    if (isExporting || disabled) return;

    setIsExporting(true);
    
    try {
      // Build query parameters from filters
      const params = new URLSearchParams();
      
      if (filters?.status && filters.status.length > 0) {
        // API expects comma-separated values for status filter
        params.set('status', filters.status.join(','));
      }
      
      if (filters?.startDate) {
        params.set('startDate', filters.startDate);
      }
      
      if (filters?.endDate) {
        params.set('endDate', filters.endDate);
      }

      // Build the URL with query parameters
      const queryString = params.toString();
      const url = `/api/outreach/export${queryString ? `?${queryString}` : ''}`;
      
      // Generate filename with current date
      const today = new Date().toISOString().split('T')[0];
      const filename = `outreach-export-${today}.csv`;

      // Create a temporary anchor element to trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      
      // Append to body, click, and remove
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
    } catch (err) {
      console.error('Export failed:', err);
      showError(
        'Export failed',
        'Unable to download the CSV file. Please try again.'
      );
    } finally {
      // Add a small delay before removing loading state
      // to give visual feedback even for fast downloads
      setTimeout(() => {
        setIsExporting(false);
      }, 500);
    }
  }, [filters, disabled, isExporting, showError]);

  return (
    <Button
      variant="secondary"
      onClick={handleExport}
      loading={isExporting}
      disabled={disabled || isExporting}
      icon={!isExporting ? <Download className="h-4 w-4" /> : undefined}
      className={className}
      aria-label="Export outreach history as CSV"
    >
      {isExporting ? 'Exporting...' : 'Export CSV'}
    </Button>
  );
}

export default ExportButton;
