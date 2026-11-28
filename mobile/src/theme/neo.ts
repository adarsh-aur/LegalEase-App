import { ViewStyle, Platform } from 'react-native';
import { theme } from './tokens';

const sh = (d: number, blur: number) => [
  { offsetX: 0, offsetY: d, blurRadius: blur, color: 'rgba(15,23,42,0.08)' },
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(15,23,42,0.04)' },
];

export const neo = {
  raised: {
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
    boxShadow: sh(6, 14),
  } as ViewStyle, // Cards, hero sections
  raisedSm: {
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
    boxShadow: sh(2, 6),
  } as ViewStyle, // Chips, pills, tiles
  flat: {
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
  } as ViewStyle, // List rows & verified records
  pressed: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: theme.outline,
  } as ViewStyle,
  primaryRaised: {
    backgroundColor: theme.primary,
    boxShadow: [
      { offsetX: 0, offsetY: 4, blurRadius: 10, color: 'rgba(13,92,88,0.30)' },
    ],
  } as ViewStyle,
};

export const supportsInset = !(Platform.OS === 'android' && Number(Platform.Version) < 29);
