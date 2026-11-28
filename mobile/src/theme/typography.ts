import { TextStyle, Platform } from 'react-native';
import { theme } from './tokens';

export type SupportedLang = 'en' | 'hi' | 'bn' | 'mr' | 'kn' | 'ml';

export function isIndic(lang?: string): boolean {
  return lang !== undefined && lang !== 'en';
}

export function getFontFamily(lang: string = 'en', weight: 'normal' | 'medium' | 'semibold' | 'bold' = 'normal'): string | undefined {
  if (isIndic(lang)) {
    // System font handles Indic characters correctly across iOS and Android
    return undefined;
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

export function getLineHeight(fontSize: number, lang: string = 'en', baseLineHeight?: number): number {
  const base = baseLineHeight ?? Math.round(fontSize * 1.35);
  // Indic scripts need ~15% extra leading to avoid clipping glyph ascenders/descenders
  return isIndic(lang) ? Math.round(base * 1.15) : base;
}

export const typography = {
  title: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 34,
    lineHeight: getLineHeight(34, lang, 40),
    fontWeight: '700',
    color: theme.ink,
  }),
  h2: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 22,
    lineHeight: getLineHeight(22, lang, 28),
    fontWeight: '700',
    color: theme.ink,
  }),
  h3: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 18,
    lineHeight: getLineHeight(18, lang, 24),
    fontWeight: '600',
    color: theme.ink,
  }),
  body: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'normal'),
    fontSize: 16,
    lineHeight: getLineHeight(16, lang, 24),
    fontWeight: '400',
    color: theme.inkMuted,
  }),
  bodyStrong: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 16,
    lineHeight: getLineHeight(16, lang, 24),
    fontWeight: '600',
    color: theme.ink,
  }),
  caption: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'normal'),
    fontSize: 14,
    lineHeight: getLineHeight(14, lang, 20),
    fontWeight: '400',
    color: theme.inkMuted,
  }),
  sectionLabel: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'bold'),
    fontSize: 13,
    lineHeight: getLineHeight(13, lang, 16),
    fontWeight: '700',
    letterSpacing: isIndic(lang) ? 0 : 0.8,
    textTransform: isIndic(lang) ? 'none' : 'uppercase',
    color: theme.label,
  }),
  button: (lang: string = 'en'): TextStyle => ({
    fontFamily: getFontFamily(lang, 'semibold'),
    fontSize: 17,
    lineHeight: getLineHeight(17, lang, 22),
    fontWeight: '600',
    color: theme.white,
  }),
};
