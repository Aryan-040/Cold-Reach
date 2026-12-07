/**
 * Design System: Outreach
 * TypeScript constants for the design system tokens
 *
 * These values mirror the CSS custom properties and Tailwind config
 * for use in JavaScript/TypeScript components when dynamic styling is needed.
 */

// =============================================================================
// Color Palette
// =============================================================================

export const colors = {
  // Slate - neutral grays with cool undertone
  slate: {
    50: "#F8FAFC",
    100: "#F1F5F9",
    200: "#E2E8F0",
    300: "#CBD5E1",
    400: "#94A3B8",
    500: "#64748B",
    600: "#475569",
    700: "#334155",
    800: "#1E293B",
    900: "#0F172A",
    950: "#020617",
  },

  // Primary - Deep indigo for actions and emphasis
  primary: {
    50: "#EEF2FF",
    100: "#E0E7FF",
    200: "#C7D2FE",
    300: "#A5B4FC",
    400: "#818CF8",
    500: "#6366F1",
    600: "#4F46E5",
    700: "#4338CA",
    800: "#3730A3",
    900: "#312E81",
  },

  // Accent - Teal for highlights and positive states
  accent: {
    50: "#F0FDFA",
    100: "#CCFBF1",
    200: "#99F6E4",
    300: "#5EEAD4",
    400: "#2DD4BF",
    500: "#14B8A6",
    600: "#0D9488",
    700: "#0F766E",
    800: "#115E59",
    900: "#134E4A",
  },

  // Semantic colors
  success: {
    50: "#ECFDF5",
    100: "#D1FAE5",
    500: "#10B981",
    600: "#059669",
    700: "#047857",
  },

  warning: {
    50: "#FFFBEB",
    100: "#FEF3C7",
    500: "#F59E0B",
    600: "#D97706",
    700: "#B45309",
  },

  error: {
    50: "#FEF2F2",
    100: "#FEE2E2",
    500: "#EF4444",
    600: "#DC2626",
    700: "#B91C1C",
  },
} as const;

// Light theme semantic tokens
export const lightTheme = {
  background: "#FFFFFF",
  foreground: "#0F172A",
  surface: "#F8FAFC",
  surfaceElevated: "#FFFFFF",
  muted: "#64748B",
  border: "#E2E8F0",

  primary: "#4F46E5",
  primaryHover: "#4338CA",
  primaryActive: "#3730A3",
  primaryForeground: "#FFFFFF",
  primaryMuted: "#EEF2FF",

  accent: "#14B8A6",
  accentHover: "#0D9488",
  accentForeground: "#FFFFFF",
  accentMuted: "#CCFBF1",

  focusRing: "rgba(99, 102, 241, 0.5)",
} as const;

// Dark theme semantic tokens
export const darkTheme = {
  background: "#0F172A",
  foreground: "#F1F5F9",
  surface: "#1E293B",
  surfaceElevated: "#334155",
  muted: "#94A3B8",
  border: "#334155",

  primary: "#818CF8",
  primaryHover: "#A5B4FC",
  primaryActive: "#C7D2FE",
  primaryForeground: "#0F172A",
  primaryMuted: "#312E81",

  accent: "#2DD4BF",
  accentHover: "#5EEAD4",
  accentForeground: "#0F172A",
  accentMuted: "#134E4A",

  focusRing: "rgba(129, 140, 248, 0.5)",
} as const;

// =============================================================================
// Typography
// =============================================================================

export const fontFamily = {
  sans: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  display:
    "'Source Serif 4', Georgia, Cambria, 'Times New Roman', serif",
  mono: "'JetBrains Mono', 'Fira Code', Consolas, Monaco, monospace",
} as const;

export const fontSize = {
  xs: "0.75rem", // 12px
  sm: "0.875rem", // 14px
  base: "1rem", // 16px
  lg: "1.125rem", // 18px
  xl: "1.25rem", // 20px
  "2xl": "1.5rem", // 24px
  "3xl": "1.875rem", // 30px
  "4xl": "2.25rem", // 36px
  "5xl": "3rem", // 48px
  "6xl": "3.75rem", // 60px
} as const;

export const fontWeight = {
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const lineHeight = {
  none: 1,
  tight: 1.25,
  snug: 1.375,
  normal: 1.5,
  relaxed: 1.625,
  loose: 2,
} as const;

export const letterSpacing = {
  tighter: "-0.05em",
  tight: "-0.025em",
  normal: "0em",
  wide: "0.025em",
  wider: "0.05em",
  widest: "0.1em",
} as const;

// =============================================================================
// Spacing
// =============================================================================

export const spacing = {
  px: "1px",
  0: "0",
  0.5: "0.125rem", // 2px
  1: "0.25rem", // 4px
  1.5: "0.375rem", // 6px
  2: "0.5rem", // 8px
  2.5: "0.625rem", // 10px
  3: "0.75rem", // 12px
  3.5: "0.875rem", // 14px
  4: "1rem", // 16px
  5: "1.25rem", // 20px
  6: "1.5rem", // 24px
  7: "1.75rem", // 28px
  8: "2rem", // 32px
  9: "2.25rem", // 36px
  10: "2.5rem", // 40px
  11: "2.75rem", // 44px
  12: "3rem", // 48px
  14: "3.5rem", // 56px
  16: "4rem", // 64px
  20: "5rem", // 80px
  24: "6rem", // 96px
  28: "7rem", // 112px
  32: "8rem", // 128px
} as const;

// =============================================================================
// Border Radius
// =============================================================================

export const borderRadius = {
  none: "0",
  sm: "0.25rem", // 4px
  DEFAULT: "0.375rem", // 6px
  md: "0.5rem", // 8px
  lg: "0.75rem", // 12px
  xl: "1rem", // 16px
  "2xl": "1.5rem", // 24px
  full: "9999px",
} as const;

// =============================================================================
// Shadows
// =============================================================================

export const boxShadow = {
  sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
  DEFAULT:
    "0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.08)",
  md: "0 4px 6px -1px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.08)",
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.08)",
  xl: "0 20px 25px -5px rgb(0 0 0 / 0.08), 0 8px 10px -6px rgb(0 0 0 / 0.08)",
  "2xl": "0 25px 50px -12px rgb(0 0 0 / 0.15)",
  inner: "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",
  none: "none",
} as const;

// =============================================================================
// Transitions
// =============================================================================

export const transition = {
  fast: "100ms ease",
  normal: "150ms ease",
  slow: "300ms ease",
} as const;

export const transitionDuration = {
  fast: 100,
  normal: 150,
  slow: 300,
} as const;

// =============================================================================
// Z-Index Scale
// =============================================================================

export const zIndex = {
  dropdown: 1000,
  sticky: 1100,
  fixed: 1200,
  modalBackdrop: 1300,
  modal: 1400,
  popover: 1500,
  tooltip: 1600,
} as const;

// =============================================================================
// Breakpoints (for media queries in JS)
// =============================================================================

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

// Media query helpers
export const mediaQueries = {
  sm: `(min-width: ${breakpoints.sm}px)`,
  md: `(min-width: ${breakpoints.md}px)`,
  lg: `(min-width: ${breakpoints.lg}px)`,
  xl: `(min-width: ${breakpoints.xl}px)`,
  "2xl": `(min-width: ${breakpoints["2xl"]}px)`,
  prefersReducedMotion: "(prefers-reduced-motion: reduce)",
  prefersDarkMode: "(prefers-color-scheme: dark)",
} as const;

// =============================================================================
// Content Widths
// =============================================================================

export const maxWidth = {
  prose: "65ch", // Optimal line length for body text
  proseNarrow: "55ch",
  proseWide: "75ch",
  content: "1280px", // Max content width
  container: "1440px", // Max container width
} as const;

// =============================================================================
// Type Exports
// =============================================================================

export type ColorPalette = typeof colors;
export type FontFamily = typeof fontFamily;
export type FontSize = typeof fontSize;
export type Spacing = typeof spacing;
export type BorderRadius = typeof borderRadius;
export type BoxShadow = typeof boxShadow;
export type ZIndex = typeof zIndex;
export type Breakpoints = typeof breakpoints;
