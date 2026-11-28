export const thinkTheme = {
  bg: '#060B14',              // Cosmic obsidian navy background (ui1.png & ui2.png)
  bgSecondary: '#0B1220',     // Subtle ambient background
  card: 'rgba(13, 21, 38, 0.92)', // Frosted translucent dark card
  cardBorder: 'rgba(255, 255, 255, 0.12)',
  glowRed: 'rgba(239, 68, 68, 0.30)',
  coralRed: '#FF3B30',        // Think Company signature coral red
  vibrantRed: '#EF4444',      // Big "Ask Think" red heading
  textWhite: '#FFFFFF',
  textMuted: '#94A3B8',
  textSecondary: '#CBD5E1',
  pillBg: 'rgba(255, 255, 255, 0.06)',
  pillBorder: 'rgba(255, 255, 255, 0.10)',
  inputBg: '#FFFFFF',
  inputText: '#060B14',
  buttonRed: '#EF4444',
  glowUnderline: '#EF4444',
};

// Contrast-corrected and elevated design tokens
// Blends modern human-centered UX (Think Company reference) with serious legal authority
export const theme = {
  thinkBg: '#060B14',
  thinkCard: 'rgba(13, 21, 38, 0.92)',
  thinkCoral: '#FF3B30',
  thinkRed: '#EF4444',
  thinkGlow: 'rgba(239, 68, 68, 0.30)',
  thinkTextMuted: '#94A3B8',
  thinkPillBg: 'rgba(255, 255, 255, 0.07)',
  thinkPillBorder: 'rgba(255, 255, 255, 0.12)',
  primary: '#0D5C58',        // Deep forest teal - authoritative, human-centered, grounded
  primaryHover: '#094340',   // Darker teal for interaction depth
  primaryTint: '#EDF7F6',    // Soft mint highlight / subtle card fill
  authorityNavy: '#0F172A',  // Deep slate navy for primary legal titles (high gravitas)
  ink: '#0F172A',            // Titles, strong text (AAA 14:1 contrast)
  inkMuted: '#334155',       // Secondary & body text (AAA 7.5:1 contrast on light backgrounds)
  subtleSlate: '#64748B',    // Meta-labels, timestamps, footnotes
  label: '#0D5C58',          // Uppercase section labels
  bgScreenshot: '#F8FAF8',   // Reference screenshot background
  bg: '#F8FAFC',             // Clean modern slate-white background
  cardSurface: '#FFFFFF',    // Crisp elevated card surface
  surfaceCard: '#FFFFFF',    // Alias for card surface
  danger: '#DC2626',         // Emergency red
  dangerBg: '#FEF2F2',       // Emergency strip fill
  dangerInk: '#991B1B',      // High-contrast emergency text
  dangerBorder: '#FECACA',   // Emergency outline
  warn: '#B45309',           // Warning amber
  warnBg: '#FFFBEB',         // Warning background
  goldAccent: '#C27803',     // Warm legal gold seal / bar council badge
  goldTint: '#FEF3C7',       // Gold background badge
  successBg: '#ECFDF5',      // Success background
  outline: '#E2E8F0',        // Clean hairline border
  outlineActive: '#0D5C58',  // Active/focused hairline
  highlight: 'rgba(255,255,255,0.98)', // Clean architectural highlight
  shade: 'rgba(15,23,42,0.06)',        // Refined soft slate shadow (subtle, serious)
  success: '#0D5C58',        // VERIFIED badge
  warning: '#B45309',        // Unverified notice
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
} as const;

export type ThemeTokens = typeof theme;
