import { theme } from '../src/theme/tokens';

function hexToRgb(hex: string): [number, number, number] {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const [rs, gs, bs] = [r, g, b].map(c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hex1: string, hex2: string): number {
  const lum1 = relativeLuminance(hexToRgb(hex1));
  const lum2 = relativeLuminance(hexToRgb(hex2));
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

describe('Theme Contrast Checks (§3.8 & §12.5)', () => {
  test('text colors meet WCAG AA contrast ratio (>= 4.5:1) against their background', () => {
    const inkOnBg = contrastRatio(theme.ink, theme.bg);
    const inkMutedOnBg = contrastRatio(theme.inkMuted, theme.bg);
    const labelOnBg = contrastRatio(theme.label, theme.bg);
    const primaryOnBg = contrastRatio(theme.primary, theme.bg);
    const whiteOnPrimary = contrastRatio('#FFFFFF', theme.primary);
    const dangerOnDangerBg = contrastRatio(theme.dangerInk, theme.dangerBg);

    expect(inkOnBg).toBeGreaterThanOrEqual(4.5);
    expect(inkMutedOnBg).toBeGreaterThanOrEqual(4.5);
    expect(labelOnBg).toBeGreaterThanOrEqual(4.5);
    expect(primaryOnBg).toBeGreaterThanOrEqual(4.5);
    expect(whiteOnPrimary).toBeGreaterThanOrEqual(4.5);
    expect(dangerOnDangerBg).toBeGreaterThanOrEqual(4.5);
  });
});
