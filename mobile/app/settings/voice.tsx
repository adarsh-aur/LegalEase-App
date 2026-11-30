import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronDown, ChevronUp, Play } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { NeoButton } from '@/ui/NeoButton';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore, SupportedLang, LANGUAGE_META } from '@/state/settings';
import { getVoices, getVoiceSampleUrl, updateUserPreferences, getUserPreferences } from '@/api/endpoints';
import { LegalAudioPlayer } from '@/audio/player';
import { isDeviceVoiceAvailable, getAvailableDeviceVoices, speakWithDeviceTts, stopDeviceTts, VoiceTone } from '@/audio/clientTts';
import { Voice, Lang } from '@/api/types';
import { Volume2, Sparkles } from 'lucide-react-native';

const SUPPORTED_LANGS: SupportedLang[] = ['en', 'hi', 'bn', 'mr', 'kn', 'ml'];
const RATE_STEPS = [0.80, 0.85, 0.90, 0.95, 1.00, 1.05, 1.10, 1.15, 1.20, 1.25];

const TONE_OPTIONS: { id: VoiceTone; label: string; desc: string; pitchLabel: string }[] = [
  { id: 'balanced', label: 'Balanced', desc: 'Standard conversational pitch', pitchLabel: '1.0×' },
  { id: 'authoritative', label: 'Authoritative', desc: 'Deeper, formal legal tone', pitchLabel: '0.8×' },
  { id: 'friendly', label: 'Friendly', desc: 'Warm, empathetic tone', pitchLabel: '1.2×' },
  { id: 'deep', label: 'Deep', desc: 'Low resonance courtroom timbre', pitchLabel: '0.7×' },
  { id: 'gentle', label: 'Gentle', desc: 'Soft reassuring tone for distressed citizens', pitchLabel: '1.3×' },
];

export default function VoiceSettingsScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const userId = useSettingsStore((s) => s.userId);
  const voiceOutputEnabled = useSettingsStore((s) => s.voiceOutputEnabled);
  const autoPlay = useSettingsStore((s) => s.autoPlay);
  const speakingRate = useSettingsStore((s) => s.speakingRate);
  const voiceTone = useSettingsStore((s) => s.voiceTone);
  const deviceVoiceByLang = useSettingsStore((s) => s.deviceVoiceByLang);
  const setVoiceOutputEnabled = useSettingsStore((s) => s.setVoiceOutputEnabled);
  const setAutoPlay = useSettingsStore((s) => s.setAutoPlay);
  const setSpeakingRate = useSettingsStore((s) => s.setSpeakingRate);
  const setVoiceTone = useSettingsStore((s) => s.setVoiceTone);
  const setDeviceVoice = useSettingsStore((s) => s.setDeviceVoice);

  const [voices, setVoices] = useState<Partial<Record<SupportedLang, Voice[]>>>({});
  const [deviceVoices, setDeviceVoices] = useState<Partial<Record<SupportedLang, any[]>>>({});
  const [expanded, setExpanded] = useState<SupportedLang | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<Partial<Record<SupportedLang, string>>>(deviceVoiceByLang || {});
  const [deviceVoiceAvail, setDeviceVoiceAvail] = useState<Partial<Record<SupportedLang, boolean>>>({});
  const [loading, setLoading] = useState<Partial<Record<SupportedLang, boolean>>>({});
  const [previewPlayer] = useState(() => new LegalAudioPlayer());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingPref, setSavingPref] = useState(false);
  const [testingVoice, setTestingVoice] = useState(false);

  // Initialize saved preferences from store and backend
  useEffect(() => {
    setSelectedVoice(deviceVoiceByLang || {});
    if (userId) {
      getUserPreferences(userId)
        .then((p) => {
          if (p?.voice_by_lang) {
            setSelectedVoice((prev) => ({ ...prev, ...p.voice_by_lang }));
          }
        })
        .catch(() => {});
    }
  }, [userId, deviceVoiceByLang]);

  // Check device voice availability for all langs
  useEffect(() => {
    SUPPORTED_LANGS.forEach(async (l) => {
      const avail = await isDeviceVoiceAvailable(l as Lang);
      setDeviceVoiceAvail((prev) => ({ ...prev, [l]: avail }));
      const devs = await getAvailableDeviceVoices(l as Lang);
      setDeviceVoices((prev) => ({ ...prev, [l]: devs }));
    });
  }, []);

  const loadVoicesForLang = useCallback(async (l: SupportedLang) => {
    if (voices[l]) return;
    setLoading((prev) => ({ ...prev, [l]: true }));
    try {
      const res = await getVoices(l as Lang);
      setVoices((prev) => ({ ...prev, [l]: res.voices.filter((v) => v.available) }));
    } catch {
      setVoices((prev) => ({ ...prev, [l]: [] }));
    } finally {
      setLoading((prev) => ({ ...prev, [l]: false }));
    }
  }, [voices]);

  const handleExpand = (l: SupportedLang) => {
    if (expanded === l) {
      setExpanded(null);
    } else {
      setExpanded(l);
      loadVoicesForLang(l);
    }
  };

  const handleSelectVoice = useCallback(async (l: SupportedLang, voiceId: string) => {
    setSelectedVoice((prev) => ({ ...prev, [l]: voiceId }));
    await setDeviceVoice(l, voiceId);
    setSavingPref(true);
    try {
      await updateUserPreferences(userId, { voice_by_lang: { ...selectedVoice, [l]: voiceId } });
    } catch (err: any) {
      // Don't fail completely if server doesn't know local device voice
    } finally {
      setSavingPref(false);
    }
  }, [userId, selectedVoice, setDeviceVoice]);

  const handleSelectTone = useCallback(async (tone: VoiceTone) => {
    await setVoiceTone(tone);
  }, [setVoiceTone]);

  const handleTestVoiceTone = useCallback(async () => {
    setTestingVoice(true);
    setErrorMsg(null);
    try {
      const sampleSentences: Record<SupportedLang, string> = {
        en: 'Welcome to LegalEase. I am your verified Indian legal advisor.',
        hi: 'लीगलईज़ में आपका स्वागत है। मैं आपका सत्यापित कानूनी सहायक हूँ।',
        bn: 'লিগ্যালইজে স্বাগতম। আমি আপনার আইনি সহকারী।',
        mr: 'लीगलईझ मध्ये आपले स्वागत आहे. मी आपला कायदेशीर सहाय्यक आहे.',
        kn: 'ಲೀಗಲ್ ಈಸ್‌ಗೆ ಸುಸ್ವಾಗತ. ನಾನು ನಿಮ್ಮ ಕಾನೂನು ಸಹಾಯಕ.',
        ml: 'ലീഗൽ ഈസിലേക്ക് സ്വാഗതം. ഞാൻ നിങ്ങളുടെ നിയമ സഹായിയാണ്.',
      };
      const textToSpeak = sampleSentences[lang as SupportedLang] || sampleSentences.en;
      await speakWithDeviceTts(textToSpeak, lang, speakingRate, voiceTone);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not test voice tone.');
    } finally {
      setTestingVoice(false);
    }
  }, [lang, speakingRate, voiceTone]);

  const handlePreviewVoice = useCallback(async (voiceId: string) => {
    try {
      const url = getVoiceSampleUrl(voiceId);
      await previewPlayer.loadAndPlay(url);
    } catch {
      setErrorMsg('Could not play voice sample.');
    }
  }, [previewPlayer]);

  const handleRateChange = useCallback(async (delta: number) => {
    const currentIdx = RATE_STEPS.findIndex((r) => Math.abs(r - speakingRate) < 0.01);
    const newIdx = Math.max(0, Math.min(RATE_STEPS.length - 1, (currentIdx === -1 ? 4 : currentIdx) + delta));
    const newRate = RATE_STEPS[newIdx];
    await setSpeakingRate(newRate);
    try {
      await updateUserPreferences(userId, { speaking_rate: newRate });
    } catch {}
  }, [speakingRate, userId, setSpeakingRate]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={theme.ink} />
          </TouchableOpacity>
          <Text style={[typography.h2(lang), styles.title]}>Voice Settings</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {errorMsg && <Banner tone="danger" text={errorMsg} onDismiss={() => setErrorMsg(null)} />}

          {/* Toggles */}
          <NeoCard style={styles.card}>
            <View style={styles.toggleRow}>
              <Text style={[typography.body(lang), styles.toggleLabel]}>Voice Output</Text>
              <Switch
                value={voiceOutputEnabled}
                onValueChange={(v) => setVoiceOutputEnabled(v)}
                trackColor={{ false: theme.outline, true: theme.primary }}
                thumbColor={theme.white}
                accessibilityLabel="Toggle voice output"
              />
            </View>
            <View style={[styles.toggleRow, { marginTop: 16 }]}>
              <Text style={[typography.body(lang), styles.toggleLabel]}>Auto-play on result</Text>
              <Switch
                value={autoPlay}
                onValueChange={(v) => setAutoPlay(v)}
                trackColor={{ false: theme.outline, true: theme.primary }}
                thumbColor={theme.white}
                accessibilityLabel="Toggle auto-play"
              />
            </View>
          </NeoCard>

          {/* Speaking Rate */}
          <NeoCard style={styles.card}>
            <Text style={[typography.sectionLabel(lang), styles.cardTitle]}>Speaking Rate</Text>
            <View style={styles.rateRow}>
              <TouchableOpacity
                style={[styles.rateBtn, neo.raisedSm]}
                onPress={() => handleRateChange(-1)}
                disabled={speakingRate <= RATE_STEPS[0]}
                accessibilityRole="button"
                accessibilityLabel="Decrease speaking rate"
              >
                <Text style={styles.rateBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={[typography.body(lang), styles.rateValue]}>
                {speakingRate.toFixed(2)}×
              </Text>
              <TouchableOpacity
                style={[styles.rateBtn, neo.raisedSm]}
                onPress={() => handleRateChange(+1)}
                disabled={speakingRate >= RATE_STEPS[RATE_STEPS.length - 1]}
                accessibilityRole="button"
                accessibilityLabel="Increase speaking rate"
              >
                <Text style={styles.rateBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </NeoCard>

          {/* Voice Tone & Character */}
          <NeoCard style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[typography.sectionLabel(lang), styles.cardTitle, { marginBottom: 0 }]}>Voice Tone & Pitch</Text>
              <Sparkles size={16} color={theme.goldAccent} />
            </View>
            <Text style={[typography.caption(lang), { color: theme.inkMuted, marginBottom: 12 }]}>
              Adjust the vocal inflection, resonance, and pitch for readouts.
            </Text>
            <View style={styles.toneGrid}>
              {TONE_OPTIONS.map((tOpt) => {
                const isSelected = voiceTone === tOpt.id;
                return (
                  <TouchableOpacity
                    key={tOpt.id}
                    style={[
                      styles.toneBtn,
                      isSelected && styles.toneBtnSelected,
                      neo.raisedSm,
                    ]}
                    onPress={() => handleSelectTone(tOpt.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={[typography.bodyStrong(lang), { color: isSelected ? theme.primary : theme.ink, fontSize: 13 }]}>
                        {tOpt.label}
                      </Text>
                      <Text style={[typography.caption(lang), { color: isSelected ? theme.primary : theme.inkMuted, fontSize: 11 }]}>
                        {tOpt.pitchLabel}
                      </Text>
                    </View>
                    <Text style={[typography.caption(lang), { color: theme.inkMuted, fontSize: 11, marginTop: 2 }]}>
                      {tOpt.desc}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.testVoiceBtn, neo.raisedSm]}
              onPress={handleTestVoiceTone}
              disabled={testingVoice}
              accessibilityRole="button"
              accessibilityLabel="Test current voice and tone"
            >
              <Volume2 size={16} color={theme.primary} style={{ marginRight: 8 }} />
              <Text style={[typography.bodyStrong(lang), { color: theme.primary, fontSize: 13 }]}>
                {testingVoice ? 'Speaking sample...' : 'Test Current Voice & Tone'}
              </Text>
            </TouchableOpacity>
          </NeoCard>

          {/* Per-language voice selection */}
          <Text style={[typography.sectionLabel(lang), styles.sectionLabel]}>Voice by Language</Text>
          {SUPPORTED_LANGS.map((l) => {
            const meta = LANGUAGE_META[l];
            const isExpanded = expanded === l;
            const langVoices = voices[l] ?? [];
            const isLoading = loading[l];
            const hasDevice = deviceVoiceAvail[l];
            const sel = selectedVoice[l];

            return (
              <NeoCard key={l} style={styles.langCard}>
                <TouchableOpacity
                  style={styles.langHeader}
                  onPress={() => handleExpand(l)}
                  accessibilityRole="button"
                  accessibilityLabel={`${meta.name} voice settings`}
                >
                  <Text style={styles.langFlag}>{meta.flag}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.body(lang), { color: theme.ink }]}>{meta.name}</Text>
                    <Text style={[typography.caption(lang), { color: theme.inkMuted }]}>
                      {meta.nativeName}
                    </Text>
                  </View>
                  {isExpanded ? (
                    <ChevronUp size={18} color={theme.inkMuted} />
                  ) : (
                    <ChevronDown size={18} color={theme.inkMuted} />
                  )}
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.voiceList}>
                    {isLoading && (
                      <Text style={[typography.caption(lang), { color: theme.inkMuted }]}>
                        Loading voices...
                      </Text>
                    )}
                    {!isLoading && langVoices.length === 0 && (
                      <Text style={[typography.caption(lang), { color: theme.inkMuted }]}>
                        No server voices available for {meta.name}.
                      </Text>
                    )}
                    {langVoices.map((v) => (
                      <View key={v.voice_id} style={styles.voiceRow}>
                        <TouchableOpacity
                          style={[styles.voiceOption, sel === v.voice_id && styles.voiceOptionSelected]}
                          onPress={() => handleSelectVoice(l, v.voice_id)}
                          accessibilityRole="radio"
                          accessibilityLabel={`Select ${v.name} voice`}
                          accessibilityState={{ checked: sel === v.voice_id }}
                        >
                          <Text style={[typography.body(lang), { color: theme.ink }]}>{v.name}</Text>
                          {v.gender && (
                            <Text style={[typography.caption(lang), { color: theme.inkMuted }]}>
                              {v.gender} · {v.engine}
                            </Text>
                          )}
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.previewBtn}
                          onPress={() => handlePreviewVoice(v.voice_id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Preview ${v.name}`}
                        >
                          <Play size={16} color={theme.primary} />
                        </TouchableOpacity>
                      </View>
                    ))}

                    {/* Device voice fallback notice */}
                    {hasDevice === false && (
                      <Banner
                        tone="warn"
                        text={`No ${meta.name} voice installed on this phone. Install one in System Settings › Language & Input › Text-to-Speech.`}
                      />
                    )}
                  </View>
                )}
              </NeoCard>
            );
          })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.bg },
  container: { flex: 1, padding: theme.spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    width: 38, height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.bg,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  title: { color: theme.ink },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  card: { marginBottom: 14, padding: theme.spacing.lg },
  cardTitle: { color: theme.ink, marginBottom: 12 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleLabel: { color: theme.ink, flex: 1 },
  rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  rateBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  rateBtnText: { fontSize: 22, color: theme.ink, fontWeight: '700' },
  rateValue: { color: theme.ink, fontWeight: '700', minWidth: 60, textAlign: 'center' },
  sectionLabel: { color: theme.ink, marginBottom: 10, marginTop: 4 },
  langCard: { marginBottom: 10, padding: theme.spacing.md },
  langHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  langFlag: { fontSize: 20 },
  voiceList: { marginTop: 12, gap: 8 },
  voiceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  voiceOption: {
    flex: 1, padding: 10, borderRadius: theme.radius.chip,
    borderWidth: 1, borderColor: theme.outline,
    backgroundColor: theme.bg,
  },
  voiceOptionSelected: {
    borderColor: theme.primary,
    backgroundColor: theme.primaryTint,
  },
  previewBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  toneGrid: { gap: 8, marginBottom: 12 },
  toneBtn: {
    padding: 10,
    borderRadius: theme.radius.chip,
    borderWidth: 1,
    borderColor: theme.outline,
    backgroundColor: theme.bg,
  },
  toneBtnSelected: {
    borderColor: theme.primary,
    backgroundColor: theme.primaryTint,
  },
  testVoiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: theme.radius.chip,
    borderWidth: 1,
    borderColor: theme.primary,
    backgroundColor: theme.primaryTint,
  },
});
