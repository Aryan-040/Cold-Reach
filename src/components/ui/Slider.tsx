'use client';

import React, { forwardRef, InputHTMLAttributes, useId } from 'react';

// =============================================================================
// Slider Component
// A range slider/input component with label and value display
// =============================================================================

export interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Label text displayed above the slider */
  label?: string;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Step value */
  step?: number;
  /** Current value */
  value?: number;
  /** Whether to show the current value */
  showValue?: boolean;
  /** Format function for displaying the value */
  formatValue?: (value: number) => string;
  /** Helper text displayed below the slider */
  helperText?: string;
  /** Makes the slider take full width of its container */
  fullWidth?: boolean;
}

/**
 * Slider Component
 * 
 * A styled range slider with label and value display.
 * Includes visible focus rings for keyboard navigation (Requirement 8.7).
 * 
 * Requirements Reference:
 * - 2.5: THE system SHALL allow filtering founders by: minimum match score
 * - 8.7: THE system SHALL ensure all interactive elements have visible focus states
 * 
 * @example
 * // Basic slider
 * <Slider 
 *   label="Minimum Score"
 *   min={0}
 *   max={100}
 *   value={score}
 *   onChange={(e) => setScore(Number(e.target.value))}
 *   showValue
 * />
 * 
 * // With custom value format
 * <Slider 
 *   label="Price"
 *   min={0}
 *   max={1000}
 *   value={price}
 *   formatValue={(v) => `$${v}`}
 *   showValue
 * />
 */
export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  (
    {
      label,
      min = 0,
      max = 100,
      step = 1,
      value,
      showValue = false,
      formatValue = (v: number) => String(v),
      helperText,
      fullWidth = false,
      disabled = false,
      className = '',
      id,
      ...props
    },
    ref
  ) => {
    // Generate stable ID for accessibility
    const generatedId = useId();
    const sliderId = id || generatedId;
    const helperId = `${sliderId}-helper`;

    // Calculate the percentage for the filled track
    const percentage = value !== undefined 
      ? ((value - min) / (max - min)) * 100 
      : 0;

    return (
      <div className={`${fullWidth ? 'w-full' : ''}`}>
        {/* Label and value display */}
        {(label || showValue) && (
          <div className="flex items-center justify-between mb-2">
            {label && (
              <label
                htmlFor={sliderId}
                className="block text-sm font-medium text-slate-700"
              >
                {label}
              </label>
            )}
            {showValue && value !== undefined && (
              <span className="text-sm font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded">
                {formatValue(value)}
              </span>
            )}
          </div>
        )}

        {/* Slider container */}
        <div className="relative">
          {/* Track background */}
          <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-slate-200" />
          
          {/* Filled track */}
          <div 
            className="absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-full bg-primary-500 transition-all duration-75"
            style={{ width: `${percentage}%` }}
          />

          {/* Range input */}
          <input
            ref={ref}
            id={sliderId}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            disabled={disabled}
            aria-describedby={helperText ? helperId : undefined}
            className={`
              relative w-full h-2 appearance-none bg-transparent cursor-pointer
              focus:outline-none
              disabled:cursor-not-allowed disabled:opacity-50
              
              /* Thumb styles - Webkit (Chrome, Safari, Edge) */
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:h-5
              [&::-webkit-slider-thumb]:w-5
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-white
              [&::-webkit-slider-thumb]:border-2
              [&::-webkit-slider-thumb]:border-primary-500
              [&::-webkit-slider-thumb]:shadow-md
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:transition-all
              [&::-webkit-slider-thumb]:duration-150
              
              /* Thumb hover state - Webkit */
              [&::-webkit-slider-thumb:hover]:border-primary-600
              [&::-webkit-slider-thumb:hover]:scale-110
              
              /* Thumb focus state - Webkit */
              [&:focus-visible::-webkit-slider-thumb]:ring-2
              [&:focus-visible::-webkit-slider-thumb]:ring-primary-500
              [&:focus-visible::-webkit-slider-thumb]:ring-offset-2
              
              /* Thumb styles - Firefox */
              [&::-moz-range-thumb]:appearance-none
              [&::-moz-range-thumb]:h-5
              [&::-moz-range-thumb]:w-5
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:bg-white
              [&::-moz-range-thumb]:border-2
              [&::-moz-range-thumb]:border-primary-500
              [&::-moz-range-thumb]:shadow-md
              [&::-moz-range-thumb]:cursor-pointer
              [&::-moz-range-thumb]:transition-all
              [&::-moz-range-thumb]:duration-150
              
              /* Track styles - Firefox */
              [&::-moz-range-track]:bg-transparent
              [&::-moz-range-track]:h-2
              
              ${className}
            `.trim().replace(/\s+/g, ' ')}
            {...props}
          />
        </div>

        {/* Min/Max labels */}
        <div className="flex justify-between mt-1 text-xs text-slate-400">
          <span>{formatValue(min)}</span>
          <span>{formatValue(max)}</span>
        </div>

        {/* Helper text */}
        {helperText && (
          <p
            id={helperId}
            className="mt-1.5 text-sm text-slate-500"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Slider.displayName = 'Slider';

export default Slider;
