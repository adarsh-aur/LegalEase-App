import { TextStyle } from 'react-native';
import { theme } from './tokens';

export type SupportedLang = 'en' | 'hi' | 'bn' | 'mr' | 'kn' | 'ml';

export function isIndic(lang?: string): boolean {
  return lang !== undefined && lang !== 'en';
}

/**
 * Robust font family resolution:
 * Uses Google Plus Jakarta Sans across all weights for Latin/English,
 * with graceful system fallback for complex Indic ligatures and diacritics.
 */
export function getFontFamily(
  lang: string = 'en',
  weight: 'normal' | 'medium' | 'semibold' | 'bold' = 'normal'
): string | undefined {
  if (isIndic(lang)) {
    return undefined; // System OS text engine renders Devanagari, Bengali, Kannada, Malayalam accurately
  }
  switch (weight) {
    case 'bold':
      return 'PlusJakartaSans_700Bold';
    case 'semibold':
      return 'PlusJakartaSans_600SemiBold';
    case 'medium':
      return 'PlusJakartaSans_500Medium';
    default:
      return 'PlusJakartaSans_400Regular';
  }
}

/**
 * Harmonizes line height so Indic scripts (which have upper & lower matras)
 * never get cropped or appear disjointed next to English text.
 */
export function getLineHeight(fontSize: number, lang: string = 'en', baseLineHeight?: number): number {
  const base = baseLineHeight ?? Math.round(fontSize * 1.35);
  return isIndic(lang) ? Math.round(base * 1.18) : base;
}

export const typography = {
  // Strong, authoritative display for LegalEase brand & prominent titles
  title: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 28,
    lineHeight: getLineHeight(28, lang, 36),
    fontWeight: '800',
    color: theme.ink,
    letterSpacing: -0.6,
  }),
  h2: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 20,
    lineHeight: getLineHeight(20, lang, 26),
    fontWeight: '700',
    color: theme.ink,
    letterSpacing: -0.3,
  }),
  h3: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 17,
    lineHeight: getLineHeight(17, lang, 23),
    fontWeight: '600',
    color: theme.ink,
  }),
  body: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'normal'),
    fontSize: 15,
    lineHeight: getLineHeight(15, lang, 22),
    fontWeight: '400',
    color: theme.inkMuted,
  }),
  bodyStrong: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 15,
    lineHeight: getLineHeight(15, lang, 22),
    fontWeight: '600',
    color: theme.ink,
  }),
  caption: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'normal'),
    fontSize: 12,
    lineHeight: getLineHeight(12, lang, 17),
    fontWeight: '400',
    color: theme.inkMuted,
  }),
  sectionLabel: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 11,
    lineHeight: getLineHeight(11, lang, 15),
    fontWeight: '700',
    color: theme.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  }),
  button: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 16,
    lineHeight: getLineHeight(16, lang, 22),
    fontWeight: '600',
    letterSpacing: -0.2,
  }),
};
