import { TextStyle, Platform } from 'react-native';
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
 * Indic scripts require explicit bold weights ('700' / 'bold' / '900') on system fonts
 * to match the visual optical weight of custom Latin fonts like Plus Jakarta Sans Bold.
 */
export function getFontWeight(weight: 'normal' | 'medium' | 'semibold' | 'bold' | 'heavy' = 'normal', lang: string = 'en'): TextStyle['fontWeight'] {
  switch (weight) {
    case 'heavy':
    case 'bold':
      return Platform.OS === 'android' ? '700' : 'bold';
    case 'semibold':
    case 'medium':
      return isIndic(lang) ? '700' : '600';
    default:
      return '400';
  }
}

/**
 * Harmonizes line height so Indic scripts (which have upper & lower matras)
 * never get cropped or appear disjointed next to English text.
 */
export function getLineHeight(fontSize: number, lang: string = 'en', baseLineHeight?: number): number {
  const base = baseLineHeight ?? Math.round(fontSize * 1.35);
  return isIndic(lang) ? Math.round(base * 1.20) : base;
}

export const typography = {
  // Strong, authoritative display for LegalEase brand & prominent titles
  title: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 28,
    lineHeight: getLineHeight(28, lang, 36),
    fontWeight: getFontWeight('bold', lang),
    color: theme.ink,
    letterSpacing: isIndic(lang) ? 0 : -0.6,
  }),
  h2: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 20,
    lineHeight: getLineHeight(20, lang, 26),
    fontWeight: getFontWeight('bold', lang),
    color: theme.ink,
    letterSpacing: isIndic(lang) ? 0 : -0.3,
  }),
  h3: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 17,
    lineHeight: getLineHeight(17, lang, 23),
    fontWeight: getFontWeight('semibold', lang),
    color: theme.ink,
  }),
  body: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'normal'),
    fontSize: 15,
    lineHeight: getLineHeight(15, lang, 22),
    fontWeight: getFontWeight('normal', lang),
    color: theme.inkMuted,
  }),
  bodyStrong: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 15,
    lineHeight: getLineHeight(15, lang, 22),
    fontWeight: getFontWeight('semibold', lang),
    color: theme.ink,
  }),
  caption: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'normal'),
    fontSize: 12,
    lineHeight: getLineHeight(12, lang, 17),
    fontWeight: getFontWeight('normal', lang),
    color: theme.inkMuted,
  }),
  sectionLabel: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 11,
    lineHeight: getLineHeight(11, lang, 15),
    fontWeight: getFontWeight('bold', lang),
    color: theme.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  }),
  button: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 16,
    lineHeight: getLineHeight(16, lang, 22),
    fontWeight: getFontWeight('semibold', lang),
    letterSpacing: isIndic(lang) ? 0 : -0.2,
  }),
};
