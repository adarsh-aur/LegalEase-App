import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Send, Mic, AlertCircle } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { MicButton, MicState } from '@/ui/MicButton';
import { NeoInput } from '@/ui/NeoInput';
import { NeoChip } from '@/ui/NeoChip';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore } from '@/state/session';
import { voiceAnalyze, analyzeIssue } from '@/api/endpoints';
import {
  startAudioRecording,
  stopAudioRecording,
  cleanupAudioFile,
  requestMicPermissions,
  appendAudioToFormData,
  RecordedAudio,
} from '@/audio/recorder';
import { soundEffects } from '@/audio/sounds';

export default function HelpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sampleText?: string; sampleLabel?: string }>();
  const { lang, t } = useTranslation();

  const userId = useSettingsStore((s) => s.userId);
  const consentToStore = useSettingsStore((s) => s.consentToStore);
  const setCurrentAnalysis = useSessionStore((s) => s.setCurrentAnalysis);

  const [textInput, setTextInput] = useState('');
  const [micState, setMicState] = useState<MicState>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [micDenied, setMicDenied] = useState(false);
  const [recordingSecs, setRecordingSecs] = useState(0);

  const statusTimer = useRef<any>(null);
  const recordingTimer = useRef<any>(null);

  useEffect(() => {
    if (params.sampleText) {
      setTextInput(params.sampleText);
    }
  }, [params.sampleText]);

  useEffect(() => {
    return () => {
      if (statusTimer.current) clearInterval(statusTimer.current);
      if (recordingTimer.current) clearInterval(recordingTimer.current);
    };
  }, []);

  useEffect(() => {
    if (micState === 'recording') {
      setRecordingSecs(0);
      recordingTimer.current = setInterval(() => {
        setRecordingSecs((s) => s + 1);
      }, 1000);
    } else {
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
        recordingTimer.current = null;
      }
    }
  }, [micState]);

  const sampleChips = [
    { key: 'rental', label: t('home.sample.rental'), queryKey: 'sample.q.rental' },
    { key: 'traffic', label: t('home.sample.traffic'), queryKey: 'sample.q.traffic' },
    { key: 'consumer', label: t('home.sample.consumer'), queryKey: 'sample.q.consumer' },
  ];

  const startRotatingStatus = () => {
    const messages = [
      'Listening back to your question...',
      'Checking verified sources & Constitution...',
      'Preparing your legal rights explanation...',
    ];
    let idx = 0;
    setStatusMessage(messages[0]);
    statusTimer.current = setInterval(() => {
      idx = (idx + 1) % messages.length;
      setStatusMessage(messages[idx]);
    }, 2800);
  };

  const stopRotatingStatus = () => {
    if (statusTimer.current) {
      clearInterval(statusTimer.current);
      statusTimer.current = null;
    }
    setStatusMessage(null);
  };

  const handleMicPress = async () => {
    setErrorMessage(null);
    if (micState === 'idle') {
      try {
        const granted = await requestMicPermissions();
        if (!granted) {
          setMicDenied(true);
          setErrorMessage('Microphone permission is required for voice input.');
          return;
        }
        soundEffects.play('micStart');
        await startAudioRecording(lang, (liveText) => {
          setTextInput(liveText);
        });
        setMicState('recording');
      } catch (err: any) {
        if (err.message === 'MIC_DENIED') {
          setMicDenied(true);
          setErrorMessage('Microphone permission denied.');
        } else {
          setErrorMessage('Failed to start recording. Please try typing or check browser permissions.');
        }
      }
    } else if (micState === 'recording') {
      soundEffects.play('micEnd');
      setMicState('processing');
      startRotatingStatus();

      let recordedAudio: RecordedAudio | null = null;
      try {
        recordedAudio = await stopAudioRecording();
        if (!recordedAudio) {
          throw new Error('No audio captured.');
        }

        const formData = new FormData();
        appendAudioToFormData(formData, 'audio', recordedAudio);
        formData.append('user_id', userId);
        formData.append('confirm_low_confidence', 'true');
        formData.append('speak', 'true');
        formData.append('input_lang', lang === 'en' ? 'en' : lang);
        formData.append('output_lang', 'same');
        formData.append('consent_to_store', String(consentToStore));

        const result = await voiceAnalyze(formData);
        stopRotatingStatus();
        setMicState('idle');

        if (result.transcript) {
          setTextInput(result.transcript);
        }

        if (result.status === 'NEEDS_CONFIRMATION') {
          setCurrentAnalysis(result);
          router.push('/help/confirm');
        } else {
          setCurrentAnalysis(result);
          router.push('/help/result');
        }
      } catch (err: any) {
        stopRotatingStatus();
        setMicState('idle');

        // Fallback: If user had live interim transcript in textInput, try analyzeIssue
        const fallbackText = textInput.trim();
        if (fallbackText.length >= 3 && err.message !== 'TOO_SHORT') {
          try {
            const fallbackResult = await analyzeIssue({
              user_id: userId,
              text: fallbackText,
              input_lang: 'auto',
              output_lang: 'same',
              consent_to_store: consentToStore,
            });
            setCurrentAnalysis(fallbackResult);
            router.push('/help/result');
            return;
          } catch {}
        }

        if (err.message === 'TOO_SHORT') {
          setErrorMessage('Recording was too short. Please speak for at least 1-2 seconds.');
        } else if (err.code === 'NO_SPEECH_DETECTED' || err.message?.includes('No speech')) {
          setErrorMessage('No speech detected. Please speak closer to the mic or type your question.');
        } else {
          setErrorMessage(err.message || 'Error analyzing voice recording. Please try typing your issue.');
        }
      } finally {
        if (recordedAudio) {
          cleanupAudioFile(recordedAudio);
        }
      }
    }
  };

  const handleTextSubmit = async () => {
    const trimmed = textInput.trim();
    if (trimmed.length < 3) return;

    setErrorMessage(null);
    setMicState('processing');
    startRotatingStatus();

    try {
      const result = await analyzeIssue({
        user_id: userId,
        text: trimmed,
        input_lang: 'auto',
        output_lang: 'same',
        consent_to_store: consentToStore,
      });

      stopRotatingStatus();
      setMicState('idle');
      setCurrentAnalysis(result);
      router.push('/help/result');
    } catch (err: any) {
      stopRotatingStatus();
      setMicState('idle');
      setErrorMessage(err.message || 'Error analyzing question.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={theme.ink} />
          </TouchableOpacity>
          <Text style={[typography.h2(lang), styles.title]}>{t('help.title')}</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[typography.body(lang), styles.hint]} allowFontScaling={true}>
            {t('help.hint')}
          </Text>

          {micDenied && (
            <Banner
              tone="danger"
              text="Microphone access is disabled."
              action={t('action.open_settings')}
              onAction={() => {
                if (Platform.OS !== 'web' && typeof Linking.openSettings === 'function') {
                  Linking.openSettings();
                } else if (typeof alert !== 'undefined') {
                  alert('Please enable microphone permissions in your browser site settings.');
                }
              }}
            />
          )}

          {errorMessage && <Banner tone="warn" text={errorMessage} />}

          {/* Hero Mic Section */}
          <View style={styles.heroMicSection}>
            <MicButton
              state={micState}
              onPress={handleMicPress}
              size={120}
              accessibilityLabel={
                micState === 'recording'
                  ? 'Recording, tap to stop'
                  : 'Tap to speak your legal issue'
              }
            />

            {micState === 'recording' ? (
              <View style={styles.recordingStatusBox}>
                <View style={styles.recordingRow}>
                  <View style={styles.recordingDot} />
                  <Text style={[typography.body(lang), styles.recordingTimerText]}>
                    Listening... {Math.floor(recordingSecs / 60)}:{(recordingSecs % 60).toString().padStart(2, '0')}
                  </Text>
                </View>
                <Text style={[typography.caption(lang), styles.recordingHint]}>
                  Speak now in your language. Tap mic again when finished.
                </Text>
              </View>
            ) : micState === 'processing' ? (
              <Text style={[typography.body(lang), styles.processingText]}>
                {statusMessage || 'Transcribing speech & analyzing legal rights...'}
              </Text>
            ) : (
              <Text style={[typography.caption(lang), styles.micLabel]}>
                Tap the mic to describe what happened
              </Text>
            )}

            {micState === 'recording' && (
              <View style={[styles.interimTranscriptCard, neo.pressed]}>
                <Text style={[typography.caption(lang), styles.interimHeader]}>
                  Live Transcript:
                </Text>
                <Text style={[typography.body(lang), styles.interimText]}>
                  {textInput ? `${textInput} ▌` : 'Listening to your voice...'}
                </Text>
              </View>
            )}
          </View>

          {/* Multiline Text Input */}
          <View style={styles.inputSection}>
            <NeoInput
              value={textInput}
              onChangeText={setTextInput}
              placeholder="Or type what happened in your language..."
              multiline={true}
              accessibilityLabel="Type your legal issue"
              rightSlot={
                <TouchableOpacity
                  onPress={handleTextSubmit}
                  disabled={textInput.trim().length < 3 || micState === 'processing'}
                  style={[
                    styles.sendBtn,
                    textInput.trim().length >= 3 && micState !== 'processing'
                      ? neo.primaryRaised
                      : { opacity: 0.5 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t('action.send')}
                >
                  <Send size={18} color={theme.white} />
                </TouchableOpacity>
              }
            />
          </View>

          {/* Sample Chips Section */}
          <View style={styles.sampleSection}>
            <Text style={[typography.sectionLabel(lang), styles.sampleLabel]}>
              {t('home.sample')}
            </Text>
            <View style={styles.chipsRow}>
              {sampleChips.map((chip) => (
                <NeoChip
                  key={chip.key}
                  label={chip.label}
                  icon={Mic}
                  onPress={() => setTextInput(t(chip.queryKey))}
                  style={styles.sampleChip}
                />
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  container: {
    flex: 1,
    padding: theme.spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
  },
  title: {
    color: theme.ink,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  hint: {
    color: theme.inkMuted,
    lineHeight: 22,
    marginBottom: 20,
  },
  heroMicSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 18,
  },
  micLabel: {
    marginTop: 12,
    color: theme.inkMuted,
    textAlign: 'center',
    fontWeight: '600',
    minHeight: 24,
  },
  recordingStatusBox: {
    alignItems: 'center',
    marginTop: 12,
    gap: 4,
  },
  recordingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.danger,
  },
  recordingTimerText: {
    color: theme.danger,
    fontWeight: '700',
  },
  recordingHint: {
    color: theme.inkMuted,
    textAlign: 'center',
  },
  processingText: {
    marginTop: 12,
    color: theme.primary,
    textAlign: 'center',
    fontWeight: '600',
    minHeight: 24,
  },
  interimTranscriptCard: {
    marginTop: 14,
    width: '100%',
    padding: 12,
    borderRadius: theme.radius.input,
    backgroundColor: theme.primaryTint,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  interimHeader: {
    color: theme.inkMuted,
    fontWeight: '600',
    marginBottom: 4,
  },
  interimText: {
    color: theme.ink,
    lineHeight: 22,
  },
  inputSection: {
    marginVertical: 14,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleSection: {
    marginTop: 14,
  },
  sampleLabel: {
    marginBottom: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sampleChip: {
    marginBottom: 6,
  },
});
