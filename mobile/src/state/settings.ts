import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

export type SupportedLang = 'en' | 'hi' | 'bn' | 'mr' | 'kn' | 'ml';

export const LANGUAGE_META: Record<SupportedLang, { name: string; nativeName: string; flag: string }> = {
  en: { name: 'English', nativeName: 'English', flag: '🇬🇧' },
  hi: { name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  bn: { name: 'Bengali', nativeName: 'বাংলা', flag: '🇮🇳' },
  mr: { name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳' },
  kn: { name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳' },
  ml: { name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳' },
};

export interface LawyerProfile {
  fullName: string;
  barEnrollmentNo: string;
  stateBarCouncil: string;
  yearOfEnrollment: string;
  primaryPracticeArea: string;
  primaryCourt: string;
  contactEmail: string;
  contactPhone: string;
  officeAddress?: string;
  registrationDate: string;
  isVerified: boolean;
  status: 'PROVISIONAL' | 'VERIFIED' | 'REJECTED';
}

interface SettingsState {
  userId: string;
  uiLang: SupportedLang;
  serverUrlOverride: string | null;
  consentToStore: boolean;
  storeOriginalText: boolean;
  autoPlay: boolean;
  voiceOutputEnabled: boolean;
  speakingRate: number;
  voiceTone: 'balanced' | 'authoritative' | 'friendly' | 'deep' | 'gentle';
  deviceVoiceByLang: Partial<Record<SupportedLang, string>>;
  onboardingDone: boolean;
  themeMode: 'light' | 'dark';
  lawyerProfile: LawyerProfile | null;
  initSettings: () => Promise<void>;
  setUiLang: (lang: SupportedLang) => Promise<void>;
  setThemeMode: (mode: 'light' | 'dark') => Promise<void>;
  setServerUrlOverride: (url: string | null) => Promise<void>;
  setConsentToStore: (consent: boolean) => Promise<void>;
  setStoreOriginalText: (store: boolean) => Promise<void>;
  setAutoPlay: (auto: boolean) => Promise<void>;
  setVoiceOutputEnabled: (enabled: boolean) => Promise<void>;
  setSpeakingRate: (rate: number) => Promise<void>;
  setVoiceTone: (tone: 'balanced' | 'authoritative' | 'friendly' | 'deep' | 'gentle') => Promise<void>;
  setDeviceVoice: (lang: SupportedLang, voiceId: string) => Promise<void>;
  setOnboardingDone: (done: boolean) => Promise<void>;
  setLawyerProfile: (profile: LawyerProfile) => Promise<void>;
  clearLawyerProfile: () => Promise<void>;
  resetUser: () => Promise<string>;
}

const SECURE_STORE_KEYS = {
  USER_ID: 'legalease_user_id',
  UI_LANG: 'legalease_ui_lang',
  SERVER_URL: 'legalease_server_url',
  CONSENT: 'legalease_consent',
  STORE_ORIGINAL: 'legalease_store_original',
  AUTO_PLAY: 'legalease_auto_play',
  VOICE_OUTPUT: 'legalease_voice_output',
  SPEAKING_RATE: 'legalease_speaking_rate',
  VOICE_TONE: 'legalease_voice_tone',
  DEVICE_VOICES: 'legalease_device_voices',
  ONBOARDING: 'legalease_onboarding',
  THEME_MODE: 'legalease_theme_mode',
  LAWYER_PROFILE: 'legalease_lawyer_profile',
};

async function getStoredItem(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined' ? localStorage.getItem(key) : null;
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function setStoredItem(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

async function deleteStoredItem(key: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore storage errors
  }
}

export function generateUserId(): string {
  const bytes = Crypto.getRandomBytes(8);
  const hex = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return `u_${hex}`;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  userId: '',
  uiLang: 'en',
  serverUrlOverride: null,
  consentToStore: false,
  storeOriginalText: false,
  autoPlay: true,
  voiceOutputEnabled: true,
  speakingRate: 1.0,
  voiceTone: 'balanced',
  deviceVoiceByLang: {},
  onboardingDone: false,
  themeMode: 'light',
  lawyerProfile: null,

  initSettings: async () => {
    let uid = await getStoredItem(SECURE_STORE_KEYS.USER_ID);
    if (!uid) {
      uid = generateUserId();
      await setStoredItem(SECURE_STORE_KEYS.USER_ID, uid);
    }

    const savedLang = (await getStoredItem(SECURE_STORE_KEYS.UI_LANG)) as SupportedLang | null;
    const savedServer = await getStoredItem(SECURE_STORE_KEYS.SERVER_URL);
    const savedConsent = (await getStoredItem(SECURE_STORE_KEYS.CONSENT)) === 'true';
    const savedStoreOriginal = (await getStoredItem(SECURE_STORE_KEYS.STORE_ORIGINAL)) === 'true';
    const savedAutoPlay = (await getStoredItem(SECURE_STORE_KEYS.AUTO_PLAY)) !== 'false';
    const savedVoiceOutput = (await getStoredItem(SECURE_STORE_KEYS.VOICE_OUTPUT)) !== 'false';
    const savedRateStr = await getStoredItem(SECURE_STORE_KEYS.SPEAKING_RATE);
    const savedRate = savedRateStr ? parseFloat(savedRateStr) : 1.0;
    const savedTone = ((await getStoredItem(SECURE_STORE_KEYS.VOICE_TONE)) as any) || 'balanced';
    const savedVoicesStr = await getStoredItem(SECURE_STORE_KEYS.DEVICE_VOICES);
    const savedVoices = savedVoicesStr ? JSON.parse(savedVoicesStr) : {};
    const savedOnboarding = (await getStoredItem(SECURE_STORE_KEYS.ONBOARDING)) === 'true';
    const savedTheme = ((await getStoredItem(SECURE_STORE_KEYS.THEME_MODE)) as 'light' | 'dark') || 'light';
    const savedLawyerStr = await getStoredItem(SECURE_STORE_KEYS.LAWYER_PROFILE);
    const savedLawyer = savedLawyerStr ? JSON.parse(savedLawyerStr) : null;

    set({
      userId: uid,
      uiLang: savedLang || 'en',
      serverUrlOverride: savedServer || null,
      consentToStore: savedConsent,
      storeOriginalText: savedStoreOriginal,
      autoPlay: savedAutoPlay,
      voiceOutputEnabled: savedVoiceOutput,
      speakingRate: savedRate,
      voiceTone: savedTone,
      deviceVoiceByLang: savedVoices,
      onboardingDone: savedOnboarding,
      themeMode: savedTheme,
      lawyerProfile: savedLawyer,
    });
  },

  setThemeMode: async (mode: 'light' | 'dark') => {
    set({ themeMode: mode });
    await setStoredItem(SECURE_STORE_KEYS.THEME_MODE, mode);
  },

  setUiLang: async (lang: SupportedLang) => {
    await setStoredItem(SECURE_STORE_KEYS.UI_LANG, lang);
    set({ uiLang: lang });
  },

  setServerUrlOverride: async (url: string | null) => {
    if (url) {
      await setStoredItem(SECURE_STORE_KEYS.SERVER_URL, url);
    } else {
      await deleteStoredItem(SECURE_STORE_KEYS.SERVER_URL);
    }
    set({ serverUrlOverride: url });
  },

  setConsentToStore: async (consent: boolean) => {
    await setStoredItem(SECURE_STORE_KEYS.CONSENT, consent ? 'true' : 'false');
    set({ consentToStore: consent });
  },

  setStoreOriginalText: async (store: boolean) => {
    await setStoredItem(SECURE_STORE_KEYS.STORE_ORIGINAL, store ? 'true' : 'false');
    set({ storeOriginalText: store });
  },

  setAutoPlay: async (auto: boolean) => {
    await setStoredItem(SECURE_STORE_KEYS.AUTO_PLAY, auto ? 'true' : 'false');
    set({ autoPlay: auto });
  },

  setVoiceOutputEnabled: async (enabled: boolean) => {
    await setStoredItem(SECURE_STORE_KEYS.VOICE_OUTPUT, enabled ? 'true' : 'false');
    set({ voiceOutputEnabled: enabled });
  },

  setSpeakingRate: async (rate: number) => {
    await setStoredItem(SECURE_STORE_KEYS.SPEAKING_RATE, rate.toString());
    set({ speakingRate: rate });
  },

  setVoiceTone: async (tone: 'balanced' | 'authoritative' | 'friendly' | 'deep' | 'gentle') => {
    await setStoredItem(SECURE_STORE_KEYS.VOICE_TONE, tone);
    set({ voiceTone: tone });
  },

  setDeviceVoice: async (lang: SupportedLang, voiceId: string) => {
    const updated = { ...get().deviceVoiceByLang, [lang]: voiceId };
    await setStoredItem(SECURE_STORE_KEYS.DEVICE_VOICES, JSON.stringify(updated));
    set({ deviceVoiceByLang: updated });
  },

  setOnboardingDone: async (done: boolean) => {
    await setStoredItem(SECURE_STORE_KEYS.ONBOARDING, done ? 'true' : 'false');
    set({ onboardingDone: done });
  },

  setLawyerProfile: async (profile: LawyerProfile) => {
    await setStoredItem(SECURE_STORE_KEYS.LAWYER_PROFILE, JSON.stringify(profile));
    set({ lawyerProfile: profile });
  },

  clearLawyerProfile: async () => {
    await deleteStoredItem(SECURE_STORE_KEYS.LAWYER_PROFILE);
    set({ lawyerProfile: null });
  },

  resetUser: async () => {
    const newUid = generateUserId();
    await setStoredItem(SECURE_STORE_KEYS.USER_ID, newUid);
    set({ userId: newUid });
    return newUid;
  },
}));
