import { ViewStyle, Platform } from 'react-native';
import { theme } from './tokens';

const sh = (d: number, blur: number) => [
  { offsetX: d, offsetY: d, blurRadius: blur, color: theme.shade },        // dark, bottom-right
  { offsetX: -d, offsetY: -d, blurRadius: blur, color: theme.highlight },   // light, top-left
];

export const neo = {
  raised: {
    backgroundColor: theme.bg,
    boxShadow: sh(8, 16),
  } as ViewStyle, // cards, hero mic
  raisedSm: {
    backgroundColor: theme.bg,
    boxShadow: sh(4, 8),
  } as ViewStyle, // chips, pills, tiles
  flat: {
    backgroundColor: theme.bg,
    borderWidth: 1,
    borderColor: theme.outline,
  } as ViewStyle, // list rows (performance-friendly)
  pressed: {
    backgroundColor: theme.bg,
    boxShadow: [ // INSET — pressed/selected/input
      { offsetX: 4, offsetY: 4, blurRadius: 8, color: theme.shade, inset: true },
      { offsetX: -4, offsetY: -4, blurRadius: 8, color: theme.highlight, inset: true },
    ],
  } as ViewStyle,
  primaryRaised: {
    backgroundColor: theme.primary,
    boxShadow: [
      { offsetX: 4, offsetY: 6, blurRadius: 12, color: 'rgba(15,118,110,0.35)' },
      { offsetX: -2, offsetY: -2, blurRadius: 6, color: 'rgba(255,255,255,0.4)' },
    ],
  } as ViewStyle,
};

// Android < 10 cannot draw inset shadows natively
export const supportsInset = !(Platform.OS === 'android' && Number(Platform.Version) < 29);
