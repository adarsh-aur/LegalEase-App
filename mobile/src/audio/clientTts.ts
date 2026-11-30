import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { Lang } from '../api/types';
import { useSettingsStore, SupportedLang } from '../state/settings';
import { transliterateIndicToRoman, containsIndicScript } from './transliterate';

export const LOCALE_MAP: Record<Lang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
};

export type VoiceTone = 'balanced' | 'authoritative' | 'friendly' | 'deep' | 'gentle';

export const VOICE_TONE_PITCH: Record<VoiceTone, number> = {
  balanced: 1.0,
  authoritative: 0.82,
  friendly: 1.18,
  deep: 0.68,
  gentle: 1.32,
};

let _isSpeaking = false;
let _cachedBrowserVoices: any[] = [];

/**
 * Returns available browser SpeechSynthesis voices, waiting for async load if needed.
 */
export async function getBrowserVoices(): Promise<any[]> {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  if (_cachedBrowserVoices.length > 0) {
    return _cachedBrowserVoices;
  }
  const initial = window.speechSynthesis.getVoices();
  if (initial && initial.length > 0) {
    _cachedBrowserVoices = initial;
    return initial;
  }

  return new Promise<any[]>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      _cachedBrowserVoices = window.speechSynthesis.getVoices();
      resolve(_cachedBrowserVoices);
    };
    window.speechSynthesis.onvoiceschanged = finish;
    setTimeout(finish, 400);
  });
}

/**
 * Finds the best browser voice for a given language code and preferred voice ID.
 */
export async function resolveVoiceForLanguage(
  lang: string,
  preferredVoiceName?: string
): Promise<{ voice: any | null; needsTransliteration: boolean }> {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, needsTransliteration: false };
  }

  const voices = await getBrowserVoices();
  if (!voices || voices.length === 0) {
    return { voice: null, needsTransliteration: lang !== 'en' };
  }

  const shortLang = lang.slice(0, 2).toLowerCase();

  // 1. If preferred voice name provided, look for it
  if (preferredVoiceName) {
    const matchPref = voices.find(
      (v) => v.name.toLowerCase() === preferredVoiceName.toLowerCase() || v.voiceURI === preferredVoiceName
    );
    if (matchPref) {
      const isIndicVoice = matchPref.lang.toLowerCase().startsWith(shortLang) ||
        matchPref.name.toLowerCase().includes(shortLang);
      return {
        voice: matchPref,
        needsTransliteration: lang !== 'en' && !isIndicVoice,
      };
    }
  }

  // 2. Look for native matching voice (e.g. hi-IN, Google हिन्दी, etc.)
  const exactLocale = LOCALE_MAP[lang as Lang] ?? `${shortLang}-IN`;
  const nativeMatch = voices.find((v) => {
    const vLang = v.lang.toLowerCase();
    const vName = v.name.toLowerCase();
    return (
      vLang === exactLocale.toLowerCase() ||
      vLang.startsWith(shortLang) ||
      (shortLang === 'hi' && (vName.includes('hindi') || vName.includes('हिन्दी'))) ||
      (shortLang === 'bn' && (vName.includes('bengali') || vName.includes('বাংলা'))) ||
      (shortLang === 'mr' && (vName.includes('marathi') || vName.includes('मराठी'))) ||
      (shortLang === 'kn' && (vName.includes('kannada') || vName.includes('ಕನ್ನಡ'))) ||
      (shortLang === 'ml' && (vName.includes('malayalam') || vName.includes('മലയാളം')))
    );
  });

  if (nativeMatch) {
    return { voice: nativeMatch, needsTransliteration: false };
  }

  // 3. Fallback: English voice available, needs phonetic transliteration for Indic scripts
  const englishVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0] || null;
  return {
    voice: englishVoice,
    needsTransliteration: lang !== 'en',
  };
}

/**
 * Speaks `text` using the device TTS engine with full multilingual phonetic fallback and tone support.
 */
export async function speakWithDeviceTts(
  text: string,
  lang: Lang | string,
  rate: number = 1.0,
  tone?: VoiceTone
): Promise<void> {
  const currentTone = tone || useSettingsStore.getState().voiceTone || 'balanced';
  const currentRate = rate || useSettingsStore.getState().speakingRate || 1.0;
  const pitch = VOICE_TONE_PITCH[currentTone] ?? 1.0;
  const preferredVoiceName = useSettingsStore.getState().deviceVoiceByLang[lang as SupportedLang];

  const locale = LOCALE_MAP[lang as Lang] ?? 'en-IN';
  _isSpeaking = true;

  // Web Implementation using browser window.speechSynthesis
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}

    const { voice, needsTransliteration } = await resolveVoiceForLanguage(lang, preferredVoiceName);

    // If browser voice lacks native Indic script support, phonetically transliterate to Roman
    let processedText = text;
    if (needsTransliteration && containsIndicScript(text)) {
      processedText = transliterateIndicToRoman(text, lang);
    }

    // Split on both English and Indic sentence terminators (danda ।, ॥, ., !, ?, ;, \n)
    const sentences = processedText.match(/[^।॥.!?;\n]+[।॥.!?;\n]*/g) ?? [processedText];

    for (const sentence of sentences) {
      if (!_isSpeaking) break;
      const trimmed = sentence.trim();
      if (!trimmed) continue;

      await new Promise<void>((resolve) => {
        try {
          const utterance = new SpeechSynthesisUtterance(trimmed);
          utterance.lang = needsTransliteration ? (voice?.lang || 'en-IN') : locale;
          utterance.rate = Math.max(0.7, Math.min(1.6, currentRate));
          utterance.pitch = Math.max(0.5, Math.min(1.8, pitch));

          if (voice) {
            utterance.voice = voice;
          }

          utterance.onend = () => resolve();
          utterance.onerror = () => resolve();

          window.speechSynthesis.speak(utterance);
        } catch {
          resolve();
        }
      });
    }

    _isSpeaking = false;
    return;
  }

  // Native iOS / Android implementation
  let processedText = text;
  const sentences = processedText.match(/[^।॥.!?;\n]+[।॥.!?;\n]*/g) ?? [processedText];

  for (const sentence of sentences) {
    if (!_isSpeaking) break;
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    await new Promise<void>((resolve) => {
      Speech.speak(trimmed, {
        language: locale,
        rate: Math.max(0.5, Math.min(2.0, currentRate)),
        pitch: Math.max(0.5, Math.min(1.8, pitch)),
        onDone: resolve,
        onError: () => resolve(),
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
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
  try {
    Speech.stop();
  } catch {}
}

/**
 * Returns available device voices filtered by locale.
 */
export async function getAvailableDeviceVoices(lang: Lang): Promise<any[]> {
  const shortLang = lang.slice(0, 2);
  const locale = LOCALE_MAP[lang] ?? `${shortLang}-IN`;

  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const all = await getBrowserVoices();
    return all.filter((v) => {
      const vLang = v.lang.toLowerCase();
      return vLang === locale.toLowerCase() || vLang.startsWith(shortLang);
    });
  }

  try {
    const all = await Speech.getAvailableVoicesAsync();
    return all.filter((v) => {
      const vLang = v.language.toLowerCase();
      return vLang === locale.toLowerCase() || vLang.startsWith(shortLang);
    });
  } catch {
    return [];
  }
}

/**
 * Check whether a device voice is available for the given language.
 */
export async function isDeviceVoiceAvailable(lang: Lang): Promise<boolean> {
  const voices = await getAvailableDeviceVoices(lang);
  return voices.length > 0;
}
