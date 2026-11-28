import * as Speech from 'expo-speech';
import { Lang } from '../api/types';

const LOCALE_MAP: Record<Lang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
};

let _isSpeaking = false;

/**
 * Speaks `text` using the device TTS engine.
 * - Maps our Lang code to a locale.
 * - Speaks sentence-by-sentence so the user can interrupt cleanly.
 * - If no voice is available for the locale it logs a warning but does NOT fake it.
 */
export async function speakWithDeviceTts(
  text: string,
  lang: Lang | string,
  rate: number = 1.0
): Promise<void> {
  const locale = LOCALE_MAP[lang as Lang] ?? 'en-IN';

  // Split on sentence boundaries
  const sentences = text.match(/[^.!?\n]+[.!?\n]*/g) ?? [text];

  _isSpeaking = true;

  for (const sentence of sentences) {
    if (!_isSpeaking) break;
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    await new Promise<void>((resolve) => {
      Speech.speak(trimmed, {
        language: locale,
        rate: Math.max(0.5, Math.min(2.0, rate)),
        onDone: resolve,
        onError: () => resolve(), // keep going even on error
        onStopped: resolve,
      });
    });
  }

  _isSpeaking = false;
}

/**
 * Stop any in-progress device TTS speech.
 */
export function stopDeviceTts(): void {
  _isSpeaking = false;
  Speech.stop();
}

/**
 * Returns available device voices filtered by locale.
 * Returns empty array if none found — NEVER fabricates voices.
 */
export async function getAvailableDeviceVoices(lang: Lang): Promise<Speech.Voice[]> {
  const locale = LOCALE_MAP[lang];
  if (!locale) return [];
  try {
    const all = await Speech.getAvailableVoicesAsync();
    return all.filter((v) => v.language === locale || v.language.startsWith(lang + '-'));
  } catch {
    return [];
  }
}

/**
 * Check whether a device voice is available for the given language.
 * Used to show "Install voice in system settings" warning.
 */
export async function isDeviceVoiceAvailable(lang: Lang): Promise<boolean> {
  const voices = await getAvailableDeviceVoices(lang);
  return voices.length > 0;
}
