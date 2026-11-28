import en from '../src/i18n/en.json';
import hi from '../src/i18n/hi.json';
import bn from '../src/i18n/bn.json';
import mr from '../src/i18n/mr.json';
import kn from '../src/i18n/kn.json';
import ml from '../src/i18n/ml.json';

const catalogs = { hi, bn, mr, kn, ml };

describe('i18n Parity Checks (§9 & §12.4)', () => {
  const enKeys = Object.keys(en);

  test('all 6 language catalogs have every English key and values are non-empty', () => {
    Object.entries(catalogs).forEach(([lang, catalog]) => {
      enKeys.forEach((key) => {
        expect((catalog as Record<string, string>)[key]).toBeDefined();
        expect(typeof (catalog as Record<string, string>)[key]).toBe('string');
        expect((catalog as Record<string, string>)[key].trim().length).toBeGreaterThan(0);
      });
    });
  });

  test('all non-English catalogs carry the _review flag', () => {
    Object.entries(catalogs).forEach(([lang, catalog]) => {
      expect((catalog as any)._review).toBe('NEEDS_NATIVE_SPEAKER_REVIEW');
    });
  });

  test('placeholders match between English and translated catalogs', () => {
    const placeholderRegex = /\{([a-zA-Z0-9_]+)\}/g;

    Object.entries(catalogs).forEach(([lang, catalog]) => {
      enKeys.forEach((key) => {
        const enMatches = (en as Record<string, string>)[key].match(placeholderRegex) || [];
        const transMatches = ((catalog as Record<string, string>)[key] || '').match(placeholderRegex) || [];
        expect(transMatches.sort()).toEqual(enMatches.sort());
      });
    });
  });
});
