import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility function to merge Tailwind CSS classes conditionally
 * 
 * Uses clsx for conditional class composition and tailwind-merge
 * to intelligently merge conflicting Tailwind classes.
 * 
 * @example
 * cn('px-4 py-2', isActive && 'bg-blue-500', className)
 * cn('text-sm', { 'text-red-500': hasError })
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
