import { ViewStyle, Platform } from 'react-native';
import { lightTheme, darkTheme } from './tokens';

const shLight = (d: number, blur: number) => [
  { offsetX: 0, offsetY: d, blurRadius: blur, color: 'rgba(15,23,42,0.08)' },
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(15,23,42,0.04)' },
];

const shDark = (d: number, blur: number) => [
  { offsetX: 0, offsetY: d, blurRadius: blur, color: 'rgba(0,0,0,0.45)' },
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(0,0,0,0.25)' },
];

export const getNeoStyles = (isDark: boolean = false) => {
  const currentTokens = isDark ? darkTheme : lightTheme;
  const shadow = isDark ? shDark : shLight;

  return {
    raised: {
      backgroundColor: currentTokens.cardSurface,
      borderWidth: 1,
      borderColor: currentTokens.outline,
      boxShadow: shadow(6, 14),
    } as ViewStyle,
    raisedSm: {
      backgroundColor: currentTokens.cardSurface,
      borderWidth: 1,
      borderColor: currentTokens.outline,
      boxShadow: shadow(2, 6),
    } as ViewStyle,
    flat: {
      backgroundColor: currentTokens.cardSurface,
      borderWidth: 1,
      borderColor: currentTokens.outline,
    } as ViewStyle,
    pressed: {
      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
      borderWidth: 1,
      borderColor: currentTokens.outline,
    } as ViewStyle,
    primaryRaised: {
      backgroundColor: currentTokens.primary,
      boxShadow: [
        {
          offsetX: 0,
          offsetY: 4,
          blurRadius: 10,
          color: isDark ? 'rgba(45,212,191,0.25)' : 'rgba(13,92,88,0.30)',
        },
      ],
    } as ViewStyle,
  };
};

export const neo = getNeoStyles(false);

export const supportsInset = !(Platform.OS === 'android' && Number(Platform.Version) < 29);
