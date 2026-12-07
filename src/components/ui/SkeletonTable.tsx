'use client';

import { cn } from '@/lib/utils';
import { Skeleton } from './Skeleton';

export interface SkeletonTableProps {
  /**
   * Number of rows to display
   * @default 5
   */
  rows?: number;
  /**
   * Number of columns to display
   * @default 4
   */
  columns?: number;
  /**
   * Whether to show a header row
   * @default true
   */
  showHeader?: boolean;
  /**
   * Whether to show checkboxes in the first column
   * @default false
   */
  showCheckbox?: boolean;
  /**
   * Column widths as an array of Tailwind width classes
   * @example ['w-24', 'w-48', 'w-32', 'w-20']
   */
  columnWidths?: string[];
  /**
   * Additional CSS classes for the table container
   */
  className?: string;
}

/**
 * SkeletonTable component for table loading states
 * 
 * Renders a skeleton representation of a data table with configurable
 * rows, columns, and optional header.
 * 
 * @example
 * // Basic table skeleton
 * <SkeletonTable rows={5} columns={4} />
 * 
 * // Table with custom column widths
 * <SkeletonTable 
 *   rows={3} 
 *   columns={4} 
 *   columnWidths={['w-8', 'w-48', 'w-32', 'w-24']} 
 *   showCheckbox
 * />
 */
export function SkeletonTable({
  rows = 5,
  columns = 4,
  showHeader = true,
  showCheckbox = false,
  columnWidths,
  className,
}: SkeletonTableProps) {
  const totalColumns = showCheckbox ? columns + 1 : columns;

  // Default column widths if not provided
  const getColumnWidth = (index: number): string => {
    if (showCheckbox && index === 0) return 'w-8';
    
    const adjustedIndex = showCheckbox ? index - 1 : index;
    if (columnWidths && columnWidths[adjustedIndex]) {
      return columnWidths[adjustedIndex];
    }
    
    // Default widths: first column wider, last column narrower
    if (adjustedIndex === 0) return 'w-40';
    if (adjustedIndex === columns - 1) return 'w-24';
    return 'w-32';
  };

  const renderCell = (rowIndex: number, colIndex: number, isHeader: boolean = false) => {
    const width = getColumnWidth(colIndex);
    const isCheckbox = showCheckbox && colIndex === 0;
    
    if (isCheckbox) {
      return (
        <Skeleton
          variant="rect"
          width="w-4"
          height="h-4"
          className="rounded-sm"
        />
      );
    }

    return (
      <Skeleton
        variant="text"
        width={width}
        height={isHeader ? 'h-4' : 'h-3'}
      />
    );
  };

  return (
    <div
      className={cn(
        'rounded-lg border border-border overflow-hidden',
        className
      )}
      role="status"
      aria-label="Loading table"
    >
      <div className="overflow-x-auto">
        <table className="w-full">
          {/* Header */}
          {showHeader && (
            <thead className="bg-surface border-b border-border">
              <tr>
                {Array.from({ length: totalColumns }).map((_, colIndex) => (
                  <th
                    key={`header-${colIndex}`}
                    className={cn(
                      'px-4 py-3 text-left',
                      showCheckbox && colIndex === 0 && 'w-12'
                    )}
                  >
                    {renderCell(-1, colIndex, true)}
                  </th>
                ))}
              </tr>
            </thead>
          )}

          {/* Body */}
          <tbody className="divide-y divide-border bg-surface-elevated">
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <tr key={`row-${rowIndex}`}>
                {Array.from({ length: totalColumns }).map((_, colIndex) => (
                  <td
                    key={`cell-${rowIndex}-${colIndex}`}
                    className={cn(
                      'px-4 py-3',
                      showCheckbox && colIndex === 0 && 'w-12'
                    )}
                  >
                    {renderCell(rowIndex, colIndex)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <span className="sr-only">Loading table data...</span>
    </div>
  );
}
