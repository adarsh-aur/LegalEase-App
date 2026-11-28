// Contrast-corrected design tokens sampled from the Home screenshot (§3.1)
export const theme = {
  primary: '#0F766E',        // mic tile, logo tile, primary buttons, active states (teal)
  primaryTint: '#ECFDF5',    // lawyer tile, selected chip fill, soft highlights
  ink: '#002C22',            // titles, strong text
  inkMuted: '#3A6F62',       // body/secondary text (5.29:1 contrast on #F1F6F2)
  label: '#3F7A6C',          // uppercase section labels (4.56:1 contrast on #F1F6F2)
  bgScreenshot: '#F8FAF8',   // screenshot page background (reference)
  bg: '#F1F6F2',             // actual app background & card surface
  danger: '#DC2626',         // danger actions / alerts (accessible red)
  dangerBg: '#FEF2F2',       // emergency pill/strip fill
  dangerInk: '#9F0712',      // emergency text/icon (7.64:1 contrast)
  dangerBorder: '#FECACA',   // emergency outline
  warn: '#B45309',           // warning text
  warnBg: '#FFFBEB',         // warning background
  successBg: '#ECFDF5',      // success background
  outline: '#BFD9D2',        // chip/card hairline
  highlight: 'rgba(255,255,255,0.95)', // neomorphic light shadow (top-left)
  shade: 'rgba(15,60,50,0.16)',        // neomorphic dark shadow (bottom-right, green-tinted grey)
  success: '#0F766E',        // VERIFIED badge
  warning: '#B45309',        // unverified removed notice
  white: '#FFFFFF',
  surfaceCard: '#F1F6F2',
  radius: {
    card: 28,
    tile: 20,
    chip: 999,
    pill: 999,
    input: 20,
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
