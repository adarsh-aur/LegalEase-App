import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  Alert,
  AccessibilityInfo,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Play,
  Pause,
  Square,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Download,
  Plus,
  Mic,
  Phone,
  Settings,
  AlertTriangle,
} from 'lucide-react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoButton } from '@/ui/NeoButton';
import { NeoCard } from '@/ui/NeoCard';
import { Banner } from '@/ui/Banner';
import { SourceCard } from '@/ui/SourceCard';
import { VerifiedBadge } from '@/ui/VerifiedBadge';
import { EmergencySheet } from '@/ui/EmergencySheet';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore } from '@/state/session';
import { LegalAudioPlayer } from '@/audio/player';
import { speakWithDeviceTts, stopDeviceTts } from '@/audio/clientTts';
import { soundEffects } from '@/audio/sounds';
import {
  createReceipt,
  sendVoiceCommand,
  requestTts,
} from '@/api/endpoints';
import {
  startAudioRecording,
  stopAudioRecording,
  cleanupAudioFile,
  requestMicPermissions,
} from '@/audio/recorder';
import { Analysis, VoiceAnalyze, SpokenCommandResult } from '@/api/types';
import { fixHost } from '@/api/client';

type PlayState = 'idle' | 'playing' | 'paused';
type VoiceCommandState = 'idle' | 'recording' | 'processing';

function isVoiceAnalysis(a: Analysis | VoiceAnalyze): a is VoiceAnalyze & Analysis {
  return 'spoken' in a;
}

export default function ResultScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();
  const userId = useSettingsStore((s) => s.userId);
  const voiceOutputEnabled = useSettingsStore((s) => s.voiceOutputEnabled);
  const autoPlay = useSettingsStore((s) => s.autoPlay);
  const speakingRate = useSettingsStore((s) => s.speakingRate);

  const currentAnalysis = useSessionStore((s) => s.currentAnalysis) as (Analysis | VoiceAnalyze) | null;
  const addHistoryItem = useSessionStore((s) => s.addHistoryItem);
  const setCurrentAnalysis = useSessionStore((s) => s.setCurrentAnalysis);

  const [playState, setPlayState] = useState<PlayState>('idle');
  const [whyExpanded, setWhyExpanded] = useState(false);
  const [emergencyVisible, setEmergencyVisible] = useState(false);
  const [voiceCmdState, setVoiceCmdState] = useState<VoiceCommandState>('idle');
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const playerRef = useRef<LegalAudioPlayer | null>(null);
  const recordingUriRef = useRef<string | null>(null);

  // Safe cast: analysis is always an Analysis after confirm/text path
  const analysis = currentAnalysis as Analysis | null;

  // Add to history when result is first shown
  useEffect(() => {
    if (!analysis?.analysis_id) return;
    addHistoryItem({
      analysis_id: analysis.analysis_id,
      timestamp: analysis.timestamp,
      reply_lang: analysis.reply_lang,
      summary: (analysis.final_guidance_localized || '').slice(0, 60),
    });
  }, [analysis?.analysis_id]);

  // Auto-play spoken audio if available and prefs allow
  useEffect(() => {
    if (!analysis) return;
    if (!voiceOutputEnabled || !autoPlay) return;

    const va = currentAnalysis;
    if (va && isVoiceAnalysis(va as any)) {
      const spoken = (va as any).spoken;
      if (spoken?.audio_url) {
        startAudioPlayback(fixHost(spoken.audio_url));
        return;
      }
      const clientTtsRequired = (va as any).client_tts_required;
      if (clientTtsRequired) {
        const text = analysis.final_guidance_localized;
        const replyLang = analysis.reply_lang;
        if (text) {
          speakWithDeviceTts(text, replyLang, speakingRate).catch(() => {});
        }
      }
    }
  }, [analysis?.analysis_id]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      playerRef.current?.stop().catch(() => {});
      stopDeviceTts();
    };
  }, []);

  const startAudioPlayback = useCallback(async (url: string) => {
    stopDeviceTts();
    if (!playerRef.current) {
      playerRef.current = new LegalAudioPlayer((isPlaying) => {
        setPlayState(isPlaying ? 'playing' : 'idle');
      });
    }
    await playerRef.current.loadAndPlay(url);
    setPlayState('playing');
  }, []);

  const handlePlayPause = useCallback(async () => {
    if (!analysis) return;
    const spoken = isVoiceAnalysis(currentAnalysis as any) ? (currentAnalysis as any).spoken : null;

    if (playState === 'idle') {
      if (spoken?.audio_url) {
        await startAudioPlayback(fixHost(spoken.audio_url));
      } else {
        // Fallback: request TTS from server
        try {
          const res = await requestTts({
            text: analysis.final_guidance_localized,
            lang: analysis.reply_lang,
            user_id: userId,
            speaking_rate: speakingRate,
          });
          await startAudioPlayback(res.audio_url);
        } catch {
          // Final fallback: device TTS
          speakWithDeviceTts(analysis.final_guidance_localized, analysis.reply_lang, speakingRate);
          setPlayState('playing');
        }
      }
    } else if (playState === 'playing') {
      playerRef.current?.pause();
      stopDeviceTts();
      setPlayState('paused');
    } else if (playState === 'paused') {
      playerRef.current?.play();
      setPlayState('playing');
    }
  }, [analysis, playState, userId, speakingRate, currentAnalysis, startAudioPlayback]);

  const handleStop = useCallback(() => {
    playerRef.current?.stop().catch(() => {});
    stopDeviceTts();
    setPlayState('idle');
  }, []);

  const handleReplay = useCallback(async () => {
    if (playState !== 'idle') {
      await playerRef.current?.replay().catch(() => {});
    } else {
      await handlePlayPause();
    }
  }, [playState, handlePlayPause]);

  const handleDownloadReceipt = useCallback(async () => {
    if (!analysis?.analysis_id) return;
    setReceiptLoading(true);
    setErrorBanner(null);
    try {
      const { download_url } = await createReceipt(analysis.analysis_id);
      const resolvedUrl = fixHost(download_url);

      const dest = FileSystem.cacheDirectory + `receipt_${analysis.analysis_id}.pdf`;
      const dl = await FileSystem.downloadAsync(resolvedUrl, dest);

      // Verify PDF header
      const header = await FileSystem.readAsStringAsync(dest, {
        encoding: FileSystem.EncodingType.UTF8,
        length: 5,
        position: 0,
      }).catch(() => '');
      if (!header.startsWith('%PDF-')) {
        await FileSystem.deleteAsync(dest, { idempotent: true });
        setErrorBanner('Downloaded file is not a valid PDF. Please try again.');
        return;
      }

      const canShare = await Sharing.isAvailableAsync();
      soundEffects.play('download');
      if (canShare) {
        await Sharing.shareAsync(dl.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
      } else {
        setErrorBanner('Sharing is not available on this device.');
      }
    } catch (err: any) {
      if (err?.code === 'RECEIPT_NOT_FOUND' || err?.status === 404) {
        setErrorBanner('Receipt not found. Please try again later.');
      } else {
        setErrorBanner(err.message || 'Failed to download receipt.');
      }
    } finally {
      setReceiptLoading(false);
    }
  }, [analysis]);

  const handleVoiceCommand = useCallback(async () => {
    if (voiceCmdState !== 'idle') return;
    const granted = await requestMicPermissions();
    if (!granted) {
      setErrorBanner('Microphone permission required for voice commands.');
      return;
    }

    setVoiceCmdState('recording');
    try {
      await startAudioRecording();
      // Record for up to 5s then auto-stop
      await new Promise((resolve) => setTimeout(resolve, 5000));
    } catch {}

    setVoiceCmdState('processing');
    let uri: string | null = null;
    try {
      uri = await stopAudioRecording();
      if (!uri) throw new Error('No audio captured');

      const fd = new FormData();
      fd.append('audio', { uri, name: 'cmd.m4a', type: 'audio/m4a' } as any);
      fd.append('user_id', userId);
      fd.append('auto_route', 'false');

      const result: SpokenCommandResult = await sendVoiceCommand(fd);
      await handleVoiceCommandResult(result);
    } catch (err: any) {
      setErrorBanner(err.message || 'Voice command failed.');
    } finally {
      if (uri) cleanupAudioFile(uri);
      setVoiceCmdState('idle');
    }
  }, [voiceCmdState, userId, analysis]);

  const handleVoiceCommandResult = useCallback(async (result: SpokenCommandResult) => {
    // Acknowledge
    if (result.spoken_ack_audio_url) {
      await startAudioPlayback(fixHost(result.spoken_ack_audio_url));
    } else if (result.spoken_ack_text) {
      speakWithDeviceTts(result.spoken_ack_text, analysis?.reply_lang || 'en', speakingRate);
    }

    switch (result.intent) {
      case 'READ_AGAIN':
        await handleReplay();
        break;
      case 'STOP':
        handleStop();
        break;
      case 'GENERATE_RECEIPT':
        await handleDownloadReceipt();
        break;
      case 'NEW_QUESTION':
        setCurrentAnalysis(null);
        router.replace('/help');
        break;
      case 'LEGAL_QUERY':
        if (result.action_result?.new_question_text) {
          router.push({
            pathname: '/help',
            params: { sampleText: result.action_result.new_question_text },
          });
        }
        break;
      default:
        break;
    }
  }, [analysis, startAudioPlayback, handleReplay, handleStop, handleDownloadReceipt, router, speakingRate, setCurrentAnalysis]);

  if (!analysis) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.container, styles.centerContent]}>
          <Text style={[typography.body(lang), { color: theme.inkMuted, textAlign: 'center' }]}>
            No result to display. Please go back and ask a question.
          </Text>
          <NeoButton
            label="Go Back"
            icon={ArrowLeft}
            tone="primary"
            onPress={() => router.replace('/help')}
            style={{ marginTop: 20 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const { status } = analysis;

  // --- LLM_KEY_NOT_SET view ---
  if (status === 'LLM_KEY_NOT_SET') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <HeaderBar onBack={() => router.back()} lang={lang} />
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <Banner
              tone="warn"
              text={analysis.message_localized || 'AI analysis is not available. API key not configured.'}
            />
            {analysis.sources.length > 0 && (
              <View style={styles.sourcesSection}>
                <Text style={[typography.sectionLabel(lang), styles.sectionLabel]}>
                  Verified Sources
                </Text>
                {analysis.sources.map((src, i) => (
                  <SourceCard key={src.record_id + i} source={src} lang={analysis.reply_lang} />
                ))}
              </View>
            )}
            <EmergencyStrip />
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // --- NO_VERIFIED_CONTEXT view ---
  if (status === 'NO_VERIFIED_CONTEXT') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <HeaderBar onBack={() => router.back()} lang={lang} />
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <NeoCard style={styles.guidanceCard}>
              <Text
                style={[typography.body(analysis.reply_lang), styles.guidanceText]}
                selectable={true}
                accessibilityLiveRegion="polite"
              >
                {analysis.final_guidance_localized}
              </Text>
            </NeoCard>
            <Banner
              tone="warn"
              text="No verified sources found. Try rephrasing your question or describe a specific law or article."
            />
            <Text style={[typography.caption(lang), styles.disclaimerText]}>
              {analysis.disclaimer_localized || analysis.disclaimer}
            </Text>
            <NeoButton
              label="Try a different question"
              icon={RotateCcw}
              tone="neutral"
              onPress={() => router.replace('/help')}
              style={styles.actionBtn}
            />
            <EmergencyStrip />
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // --- OK (main result) view ---
  const hasDropped = analysis.verification_report.dropped_items > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <HeaderBar onBack={() => router.back()} lang={lang} replyLang={analysis.reply_lang} />
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          accessibilityLiveRegion="polite"
        >
          {/* Language fallback banner */}
          {analysis.lang_fallback && (
            <Banner
              tone="warn"
              text="Your language was not fully supported. Responding in the closest available language."
            />
          )}

          {/* Dropped items banner */}
          {hasDropped && (
            <Banner
              tone="warn"
              text={`${analysis.verification_report.dropped_items} unverified reference(s) were removed from this response.`}
            />
          )}

          {errorBanner && (
            <Banner tone="danger" text={errorBanner} onDismiss={() => setErrorBanner(null)} />
          )}

          {/* Guidance Card */}
          <NeoCard style={styles.guidanceCard}>
            <Text
              style={[typography.body(analysis.reply_lang), styles.guidanceText]}
              selectable={true}
              allowFontScaling={true}
            >
              {analysis.final_guidance_localized}
            </Text>
          </NeoCard>

          <Text style={[typography.caption('en'), styles.aiLabel]}>
            AI-generated explanation — every citation below was checked against the source datasets.
          </Text>

          {/* Player Bar */}
          <View style={[styles.playerBar, neo.raisedSm]}>
            <TouchableOpacity
              onPress={handlePlayPause}
              style={styles.playerBtn}
              accessibilityRole="button"
              accessibilityLabel={playState === 'playing' ? 'Pause' : 'Play guidance'}
            >
              {playState === 'playing' ? (
                <Pause size={22} color={theme.primary} />
              ) : (
                <Play size={22} color={theme.primary} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleStop}
              style={styles.playerBtn}
              accessibilityRole="button"
              accessibilityLabel="Stop playback"
            >
              <Square size={18} color={theme.inkMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleReplay}
              style={styles.playerBtn}
              accessibilityRole="button"
              accessibilityLabel="Replay from start"
            >
              <RotateCcw size={18} color={theme.inkMuted} />
            </TouchableOpacity>

            <View style={styles.playerSpacer} />

            <TouchableOpacity
              onPress={() => router.push('/settings/voice')}
              style={styles.playerBtn}
              accessibilityRole="button"
              accessibilityLabel="Open voice settings"
            >
              <Settings size={18} color={theme.inkMuted} />
            </TouchableOpacity>
          </View>

          {/* Why This Answer — collapsible */}
          <TouchableOpacity
            style={[styles.whyHeader, neo.flat]}
            onPress={() => setWhyExpanded((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={whyExpanded ? 'Collapse analysis details' : 'Expand analysis details'}
          >
            <Text style={[typography.sectionLabel(lang), { color: theme.ink }]}>
              Why this answer?
            </Text>
            {whyExpanded ? (
              <ChevronUp size={18} color={theme.inkMuted} />
            ) : (
              <ChevronDown size={18} color={theme.inkMuted} />
            )}
          </TouchableOpacity>

          {whyExpanded && (
            <NeoCard style={styles.whyCard}>
              {analysis.constitutional && (
                <View style={styles.schemaSection}>
                  <Text style={[typography.sectionLabel('en'), styles.schemaTitle]}>
                    Constitutional Analysis
                  </Text>
                  <Text style={[typography.caption('en'), styles.schemaBody]}>
                    {analysis.constitutional.issue_summary}
                  </Text>
                  <Text style={[typography.caption('en'), styles.schemaBody]}>
                    Rights: {analysis.constitutional.rights_analysis}
                  </Text>
                  <Text style={[typography.caption('en'), styles.schemaBody]}>
                    Limitations: {analysis.constitutional.limitations}
                  </Text>
                  <Text style={[typography.caption('en'), styles.confidencePill]}>
                    Confidence: {analysis.constitutional.confidence}
                  </Text>
                  {analysis.constitutional.applicable_articles.map((a) => (
                    <View key={a.article_no} style={styles.articleRow}>
                      <Text style={[typography.caption('en'), { color: theme.primary, fontWeight: '700' }]}>
                        Art. {a.article_no}
                      </Text>
                      <Text style={[typography.caption('en'), { color: theme.inkMuted, flex: 1, marginLeft: 8 }]}>
                        {a.relevance}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {analysis.precedent && (
                <View style={styles.schemaSection}>
                  <Text style={[typography.sectionLabel('en'), styles.schemaTitle]}>
                    Case Precedent
                  </Text>
                  <Text style={[typography.caption('en'), styles.schemaBody]}>
                    {analysis.precedent.revalidated_conclusion}
                  </Text>
                  {analysis.precedent.suggested_next_steps.map((step, i) => (
                    <Text key={i} style={[typography.caption('en'), styles.stepText]}>
                      • {step}
                    </Text>
                  ))}
                </View>
              )}
            </NeoCard>
          )}

          {/* Sources */}
          {analysis.sources.length > 0 && (
            <View style={styles.sourcesSection}>
              <Text style={[typography.sectionLabel(lang), styles.sectionLabel]}>
                Verified Sources
              </Text>
              {analysis.sources.map((src, i) => (
                <SourceCard key={src.record_id + i} source={src} lang={analysis.reply_lang} />
              ))}
            </View>
          )}

          {/* Currency notice */}
          {analysis.currency_notice && (
            <Text style={[typography.caption('en'), styles.currencyNotice]}>
              {analysis.currency_notice}
            </Text>
          )}

          {/* Disclaimer */}
          <Text style={[typography.caption(lang), styles.disclaimerText]}>
            {analysis.disclaimer_localized || analysis.disclaimer}
          </Text>

          {/* Actions */}
          <View style={styles.actionsSection}>
            <NeoButton
              label="Download Receipt"
              icon={Download}
              tone="neutral"
              loading={receiptLoading}
              onPress={handleDownloadReceipt}
              style={styles.actionBtn}
            />
            <NeoButton
              label="New Question"
              icon={Plus}
              tone="primary"
              onPress={() => {
                setCurrentAnalysis(null);
                router.replace('/help');
              }}
              style={styles.actionBtn}
            />
            <NeoButton
              label={
                voiceCmdState === 'recording'
                  ? 'Listening...'
                  : voiceCmdState === 'processing'
                  ? 'Processing...'
                  : 'Voice Command'
              }
              icon={Mic}
              tone="neutral"
              loading={voiceCmdState === 'processing'}
              onPress={handleVoiceCommand}
              style={styles.actionBtn}
            />
          </View>

          <EmergencyStrip />
        </ScrollView>
      </View>

      {emergencyVisible && (
        <EmergencySheet visible={emergencyVisible} onClose={() => setEmergencyVisible(false)} />
      )}
    </SafeAreaView>
  );
}

function HeaderBar({
  onBack,
  lang,
  replyLang,
}: {
  onBack: () => void;
  lang: string;
  replyLang?: string;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <TouchableOpacity
        onPress={onBack}
        style={[styles.backBtn, neo.raisedSm]}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <ArrowLeft size={20} color={theme.ink} />
      </TouchableOpacity>
      <Text style={[typography.h2(lang), styles.title]}>Your Rights</Text>
      {replyLang && replyLang !== lang && (
        <View style={styles.langPill}>
          <Text style={styles.langPillText}>{replyLang.toUpperCase()}</Text>
        </View>
      )}
      {!replyLang && <View style={{ width: 48 }} />}
    </View>
  );
}

function EmergencyStrip() {
  return (
    <TouchableOpacity
      style={styles.emergencyStrip}
      onPress={() => Linking.openURL('tel:15100')}
      accessibilityRole="link"
      accessibilityLabel="Free legal aid helpline 15100"
    >
      <Phone size={16} color={theme.white} />
      <Text style={styles.emergencyText}>Free Legal Aid 15100</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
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
    flex: 1,
    textAlign: 'center',
  },
  langPill: {
    backgroundColor: theme.primaryTint,
    borderRadius: theme.radius.chip,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: theme.primary,
  },
  langPillText: {
    color: theme.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 48,
  },
  guidanceCard: {
    marginBottom: 10,
    padding: theme.spacing.lg,
  },
  guidanceText: {
    color: theme.ink,
    lineHeight: 26,
  },
  aiLabel: {
    color: theme.inkMuted,
    marginBottom: 14,
    fontStyle: 'italic',
  },
  playerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.bg,
    borderRadius: theme.radius.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: theme.outline,
    gap: 4,
  },
  playerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerSpacer: {
    flex: 1,
  },
  whyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: theme.radius.card,
    backgroundColor: theme.bg,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  whyCard: {
    marginBottom: 14,
    padding: theme.spacing.md,
  },
  schemaSection: {
    marginBottom: 16,
  },
  schemaTitle: {
    color: theme.primary,
    marginBottom: 6,
    fontWeight: '700',
  },
  schemaBody: {
    color: theme.inkMuted,
    lineHeight: 20,
    marginBottom: 4,
  },
  confidencePill: {
    color: theme.ink,
    fontWeight: '600',
    marginTop: 4,
  },
  articleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 6,
  },
  stepText: {
    color: theme.inkMuted,
    lineHeight: 20,
    marginTop: 2,
  },
  sourcesSection: {
    marginTop: 8,
    marginBottom: 10,
  },
  sectionLabel: {
    color: theme.ink,
    marginBottom: 10,
  },
  currencyNotice: {
    color: theme.inkMuted,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  disclaimerText: {
    color: theme.inkMuted,
    lineHeight: 18,
    marginBottom: 16,
    textAlign: 'center',
  },
  actionsSection: {
    gap: 10,
    marginBottom: 16,
  },
  actionBtn: {
    minHeight: 52,
  },
  emergencyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.danger,
    borderRadius: theme.radius.card,
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  emergencyText: {
    color: theme.white,
    fontWeight: '700',
    fontSize: 15,
  },
});
