export type ThemeMode = 'light' | 'dark';

export const lightTheme = {
  mode: 'light' as ThemeMode,
  primary: '#0D5C58',        // Deep forest teal - authoritative, human-centered
  primaryHover: '#094340',   // Darker teal
  primaryTint: '#EDF7F6',    // Soft mint highlight / subtle card fill
  authorityNavy: '#0F172A',  // Deep slate navy for primary legal titles
  ink: '#0F172A',            // Titles, strong text (AAA 14:1)
  inkMuted: '#334155',       // Secondary & body text (AAA 7.5:1)
  subtleSlate: '#64748B',    // Meta-labels, timestamps, footnotes
  label: '#0D5C58',          // Uppercase section labels
  bgScreenshot: '#F8FAF8',
  bg: '#F8FAFC',             // Clean modern slate-white background
  cardSurface: '#FFFFFF',    // Crisp elevated card surface
  surfaceCard: '#FFFFFF',
  danger: '#DC2626',         // Emergency red
  dangerBg: '#FEF2F2',       // Emergency strip fill
  dangerInk: '#991B1B',      // High-contrast emergency text
  dangerBorder: '#FECACA',   // Emergency outline
  warn: '#B45309',
  warnBg: '#FFFBEB',
  goldAccent: '#C27803',
  goldTint: '#FEF3C7',
  successBg: '#ECFDF5',
  outline: '#E2E8F0',        // Clean hairline border
  outlineActive: '#0D5C58',
  highlight: 'rgba(255,255,255,0.98)',
  shade: 'rgba(15,23,42,0.06)',
  success: '#0D5C58',
  warning: '#B45309',
  white: '#FFFFFF',
  radius: {
    card: 24,
    tile: 18,
    chip: 999,
    pill: 999,
    input: 16,
    mic: 999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
};

export const darkTheme = {
  mode: 'dark' as ThemeMode,
  primary: '#2DD4BF',        // Luminous emerald/teal
  primaryHover: '#14B8A6',
  primaryTint: '#134E4A',    // Deep teal highlight
  authorityNavy: '#F8FAFC',  // High contrast white for titles
  ink: '#F8FAFC',            // Titles, strong text (AAA 15:1 against dark bg)
  inkMuted: '#94A3B8',       // Light slate body text
  subtleSlate: '#64748B',
  label: '#2DD4BF',
  bgScreenshot: '#0F172A',
  bg: '#0B0F17',             // Midnight black/slate neomorphic canvas
  cardSurface: '#161F30',    // Elevated card surface in dark mode
  surfaceCard: '#161F30',
  danger: '#EF4444',
  dangerBg: '#3B1215',
  dangerInk: '#FCA5A5',
  dangerBorder: '#7F1D1D',
  warn: '#F59E0B',
  warnBg: '#382405',
  goldAccent: '#F59E0B',
  goldTint: '#382405',
  successBg: '#064E3B',
  outline: '#26334D',        // Subtle dark hairline border
  outlineActive: '#2DD4BF',
  highlight: 'rgba(255,255,255,0.05)',
  shade: 'rgba(0,0,0,0.40)',
  success: '#2DD4BF',
  warning: '#F59E0B',
  white: '#161F30',          // Mapped for backwards-compatible containers
  radius: lightTheme.radius,
  spacing: lightTheme.spacing,
};

// Default export keeps backwards compatibility for existing imports
export const theme = lightTheme;
