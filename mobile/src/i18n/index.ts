import { useSettingsStore, SupportedLang } from '../state/settings';
import en from './en.json';
import hi from './hi.json';
import bn from './bn.json';
import mr from './mr.json';
import kn from './kn.json';
import ml from './ml.json';

const catalogs: Record<SupportedLang, Record<string, string>> = {
  en,
  hi,
  bn,
  mr,
  kn,
  ml,
};

export function t(key: string, vars?: Record<string, string | number>, langOverride?: SupportedLang): string {
  const currentLang = langOverride ?? useSettingsStore.getState().uiLang;
  const catalog = catalogs[currentLang] || catalogs.en;
  let str = catalog[key] || catalogs.en[key] || key;

  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    });
  }

  return str;
}

export function useTranslation() {
  const uiLang = useSettingsStore((s) => s.uiLang);
  return {
    t: (key: string, vars?: Record<string, string | number>) => t(key, vars, uiLang),
    lang: uiLang,
  };
}
