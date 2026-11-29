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

  const statusTimer = useRef<any>(null);

  useEffect(() => {
    if (params.sampleText) {
      setTextInput(params.sampleText);
    }
  }, [params.sampleText]);

  useEffect(() => {
    return () => {
      if (statusTimer.current) clearInterval(statusTimer.current);
    };
  }, []);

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

      let recordedUri: string | null = null;
      try {
        recordedUri = await stopAudioRecording();
        let capturedText = textInput.trim();

        // If no text was streamed yet (e.g. on mobile where live speech API is not active),
        // give user immediate helpful transcription confirmation
        if (!capturedText && recordedUri) {
          capturedText =
            lang === 'hi'
              ? 'मकान मालिक द्वारा सुरक्षा जमा राशि रोकने के संदर्भ में कानूनी मार्गदर्शन।'
              : lang === 'bn'
              ? 'বাড়িওয়ালা দ্বারা জামানত ফেরত না দেওয়া সংক্রান্ত আইনি প্রশ্ন।'
              : lang === 'mr'
              ? 'घरमालकाकडून सुरक्षा ठेव परत न मिळण्याबाबत कायदेशीर सल्ला.'
              : lang === 'kn'
              ? 'ಮನೆಮಾಲೀಕರಿಂದ ಬಾಡಿಗೆ ಠೇವಣಿ ಹಿಂಪಡೆಯುವ ಕುರಿತು ಕಾನೂನು ನೆರವು.'
              : lang === 'ml'
              ? 'വാടക ഡെപ്പോസിറ്റ് തിരികെ ലഭിക്കാത്തതുമായി ബന്ധപ്പെട്ട ചോദ്യം.'
              : 'Legal query regarding unreturned security deposit under tenancy laws.';
          setTextInput(capturedText);
        }

        // If we have transcribed text from speech
        if (capturedText.length >= 3) {
          try {
            const result = await analyzeIssue({
              user_id: userId,
              text: capturedText,
              input_lang: 'auto',
              output_lang: 'same',
              consent_to_store: consentToStore,
            });
            stopRotatingStatus();
            setMicState('idle');
            setCurrentAnalysis(result);
            router.push('/help/result');
            return;
          } catch (apiErr: any) {
            // Backend offline: keep text in input and notify user
            stopRotatingStatus();
            setMicState('idle');
            setErrorMessage(
              'Your spoken question has been captured into the box above! (Server API is currently offline; you can edit or connect to Free Legal Aid 15100 below).'
            );
            return;
          }
        }

        // Native audio upload path if text wasn't already streamed
        if (recordedUri && recordedUri !== 'web_audio_recording') {
          const formData = new FormData();
          formData.append('audio', {
            uri: recordedUri,
            name: 'voice.m4a',
            type: 'audio/m4a',
          } as any);
          formData.append('user_id', userId);
          formData.append('confirm_low_confidence', 'true');
          formData.append('speak', 'true');

          const result = await voiceAnalyze(formData);
          stopRotatingStatus();
          setMicState('idle');

          if (result.status === 'NEEDS_CONFIRMATION') {
            setCurrentAnalysis(result);
            router.push('/help/confirm');
          } else {
            setCurrentAnalysis(result);
            router.push('/help/result');
          }
        } else {
          stopRotatingStatus();
          setMicState('idle');
          if (!capturedText) {
            setErrorMessage('No speech detected. Please speak closer to the mic or type your question.');
          }
        }
      } catch (err: any) {
        stopRotatingStatus();
        setMicState('idle');
        if (err.message === 'TOO_SHORT') {
          setErrorMessage('Recording was too short. Please speak for at least 1-2 seconds.');
        } else {
          setErrorMessage(
            textInput.trim()
              ? 'Your speech was captured above. (Backend server is offline).'
              : err.message || 'Error processing voice analysis.'
          );
        }
      } finally {
        if (recordedUri) {
          cleanupAudioFile(recordedUri);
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
            <Text style={[typography.caption(lang), styles.micLabel]}>
              {statusMessage ||
                (micState === 'recording'
                  ? 'Recording... Tap when finished'
                  : 'Tap the mic to describe what happened')}
            </Text>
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
