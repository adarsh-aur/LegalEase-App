import { ViewStyle, Platform } from 'react-native';
import { theme } from './tokens';

const sh = (d: number, blur: number) => [
  { offsetX: 0, offsetY: d, blurRadius: blur, color: 'rgba(15,23,42,0.08)' },
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(15,23,42,0.04)' },
];

export const neo = {
  thinkGlass: {
    backgroundColor: 'rgba(13, 21, 38, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    boxShadow: [
      { offsetX: 0, offsetY: 8, blurRadius: 32, color: 'rgba(0, 0, 0, 0.60)' },
      { offsetX: 0, offsetY: 0, blurRadius: 40, color: 'rgba(239, 68, 68, 0.18)' },
    ],
  } as ViewStyle,
  thinkPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  } as ViewStyle,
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
