import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Platform,
  Switch,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Trash2,
  FileText,
  AlertTriangle,
  Mic,
  Volume2,
  MapPin,
  ChevronRight,
  X,
  CheckCircle,
} from 'lucide-react-native';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSessionStore } from '@/state/session';
import { analyzeIssue, transcribeAudio, exportBriefDraftPdf } from '@/api/endpoints';
import { getActiveBaseUrl } from '@/api/client';
import { useSettingsStore } from '@/state/settings';
import { soundEffects } from '@/audio/sounds';
import { speakWithDeviceTts } from '@/audio/clientTts';
import {
  requestMicPermissions,
  startAudioRecording,
  stopAudioRecording,
  cleanupAudioFile,
  appendAudioToFormData,
  RecordedAudio,
} from '@/audio/recorder';

const DISCLAIMER =
  'DISCLAIMER: This brief is for informational purposes only and does not constitute legal advice. All cited authorities are from verified sources. Please consult a qualified legal professional before taking any action.';

type DictateField = 'title' | 'issue' | 'notes';

const INDIAN_STATES = [
  { name: 'Delhi', court: 'High Court of Delhi', bar: 'Bar Council of Delhi' },
  { name: 'Maharashtra', court: 'Bombay High Court', bar: 'Bar Council of Maharashtra & Goa' },
  { name: 'Karnataka', court: 'High Court of Karnataka', bar: 'Bar Council of Karnataka' },
  { name: 'West Bengal', court: 'Calcutta High Court', bar: 'Bar Council of West Bengal' },
  { name: 'Tamil Nadu', court: 'Madras High Court', bar: 'Bar Council of Tamil Nadu & Puducherry' },
  { name: 'Uttar Pradesh', court: 'Allahabad High Court', bar: 'Bar Council of Uttar Pradesh' },
  { name: 'Gujarat', court: 'Gujarat High Court', bar: 'Bar Council of Gujarat' },
  { name: 'Kerala', court: 'Kerala High Court', bar: 'Bar Council of Kerala' },
  { name: 'Telangana', court: 'Telangana High Court', bar: 'Bar Council of Telangana' },
  { name: 'Rajasthan', court: 'Rajasthan High Court', bar: 'Bar Council of Rajasthan' },
  { name: 'Punjab & Haryana', court: 'Punjab & Haryana High Court', bar: 'Bar Council of Punjab & Haryana' },
  { name: 'Madhya Pradesh', court: 'Madhya Pradesh High Court', bar: 'State Bar Council of Madhya Pradesh' },
  { name: 'Bihar', court: 'Patna High Court', bar: 'Bihar State Bar Council' },
  { name: 'National / Supreme Court', court: 'Supreme Court of India', bar: 'Bar Council of India' },
];

export default function LawyerBriefScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const briefItems = useSessionStore((s) => s.briefItems);
  const removeBriefItem = useSessionStore((s) => s.removeBriefItem);
  const userId = useSettingsStore((s) => s.userId);
  const consentToStore = useSettingsStore((s) => s.consentToStore);
  const speakingRate = useSettingsStore((s) => s.speakingRate);

  const [matterTitle, setMatterTitle] = useState('');
  const [issueText, setIssueText] = useState('');
  const [notes, setNotes] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [exportingDraft, setExportingDraft] = useState(false);
  const [showStatePicker, setShowStatePicker] = useState(false);
  const [downloadSuccessState, setDownloadSuccessState] = useState<string | null>(null);
  const [readingAloud, setReadingAloud] = useState(false);
  const [autoReadout, setAutoReadout] = useState(false);
  const [recordingField, setRecordingField] = useState<DictateField | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDictate = useCallback(
    async (field: DictateField) => {
      if (recordingField) {
        setRecordingField(null);
        return;
      }
      const granted = await requestMicPermissions();
      if (!granted) {
        setErrorMsg('Microphone permission required for dictation.');
        return;
      }
      setRecordingField(field);
      let audio: RecordedAudio | null = null;
      try {
        await startAudioRecording();
        await new Promise((r) => setTimeout(r, 4000));
        audio = await stopAudioRecording();
        if (!audio) return;

        const fd = new FormData();
        appendAudioToFormData(fd, 'audio', audio);
        const res = await transcribeAudio(fd);
        if (res && res.text) {
          if (field === 'title') {
            setMatterTitle((prev) => (prev ? `${prev} ${res.text}` : res.text));
          } else if (field === 'issue') {
            setIssueText((prev) => (prev ? `${prev} ${res.text}` : res.text));
          } else if (field === 'notes') {
            setNotes((prev) => (prev ? `${prev} ${res.text}` : res.text));
          }
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Dictation failed.');
      } finally {
        if (audio) cleanupAudioFile(audio);
        setRecordingField(null);
      }
    },
    [recordingField]
  );

  const handleInsertAiAnalysis = useCallback(async () => {
    if (!issueText.trim()) {
      setErrorMsg('Please enter an issue description first.');
      return;
    }
    setLoadingAi(true);
    setErrorMsg(null);
    try {
      const res = await analyzeIssue({
        user_id: userId,
        text: issueText.trim(),
        input_lang: 'auto',
        output_lang: 'same',
        consent_to_store: consentToStore,
      });
      const guidance = res.final_guidance_localized || '';
      setAiAnalysis(guidance);
      if (autoReadout && guidance) {
        speakWithDeviceTts(guidance, 'en', speakingRate);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'AI analysis failed.');
    } finally {
      setLoadingAi(false);
    }
  }, [issueText, userId, consentToStore, autoReadout, speakingRate]);

  const handleReadBriefAloud = useCallback(async () => {
    const parts: string[] = [];
    if (matterTitle) parts.push(`Matter title: ${matterTitle}.`);
    if (issueText) parts.push(`Issue: ${issueText}.`);
    if (briefItems.length > 0) {
      parts.push(`Authorities: ${briefItems.map((b) => b.title).join(', ')}.`);
    }
    if (aiAnalysis) parts.push(`AI Analysis: ${aiAnalysis}.`);
    if (notes) parts.push(`Notes: ${notes}.`);

    const fullText = parts.join(' ');
    if (!fullText.trim()) {
      setErrorMsg('Brief has no content to read.');
      return;
    }

    setReadingAloud(true);
    try {
      await speakWithDeviceTts(fullText, 'en', speakingRate);
    } catch (err: any) {
      setErrorMsg(err.message || 'Readout failed.');
    } finally {
      setReadingAloud(false);
    }
  }, [matterTitle, issueText, briefItems, aiAnalysis, notes, speakingRate]);

  const handleDownloadDraftPdf = useCallback(
    async (selectedState: string) => {
      setShowStatePicker(false);
      setExportingDraft(true);
      setErrorMsg(null);
      setDownloadSuccessState(null);

      try {
        const payload = {
          title: matterTitle || 'Written Submission & Legal Brief',
          issue: issueText || '(Not specified)',
          notes: notes || undefined,
          ai_analysis: aiAnalysis || undefined,
          authorities: briefItems.map((item) => ({
            title: item.title,
            citation: item.citation,
            provenance: item.provenance,
            excerpt: item.excerpt,
          })),
          state: selectedState,
          document_type: 'Written Submission & Legal Brief',
        };

        const cleanState = selectedState.toLowerCase().replace(/[^a-z0-9]/g, '_');
        const filename = `legal_draft_${cleanState}.pdf`;

        if (Platform.OS === 'web') {
          const blob = await exportBriefDraftPdf(payload);
          const blobUrl = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.URL.revokeObjectURL(blobUrl);
          soundEffects.play('download');
          setDownloadSuccessState(selectedState);
        } else {
          const base = getActiveBaseUrl();
          const fileUri = `${FileSystem.cacheDirectory}${filename}`;
          const res = await fetch(`${base}/brief/draft-pdf`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!res.ok) {
            throw new Error(`Draft export failed (HTTP ${res.status})`);
          }
          const blob = await res.blob();
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const dataUrl = reader.result as string;
              const b64 = dataUrl.split(',')[1] || '';
              resolve(b64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          await FileSystem.writeAsStringAsync(fileUri, base64, {
            encoding: FileSystem.EncodingType.Base64,
          });
          soundEffects.play('download');
          setDownloadSuccessState(selectedState);
          const canShare = await Sharing.isAvailableAsync();
          if (canShare) {
            await Sharing.shareAsync(fileUri, {
              mimeType: 'application/pdf',
              UTI: 'com.adobe.pdf',
            });
          }
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Draft PDF export failed.');
      } finally {
        setExportingDraft(false);
      }
    },
    [matterTitle, issueText, notes, aiAnalysis, briefItems]
  );

  const handleRemoveItem = (id: string) => {
    Alert.alert('Remove from brief?', '', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeBriefItem(id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/lawyer'))}
            style={[styles.backBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={theme.ink} />
          </TouchableOpacity>
          <Text style={[typography.h2(lang), styles.title]}>Legal Brief</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {errorMsg && <Banner tone="danger" text={errorMsg} onDismiss={() => setErrorMsg(null)} />}

          {downloadSuccessState && (
            <Banner
              tone="info"
              text={`Draft PDF generated and downloaded for ${downloadSuccessState}. Formatted according to state court rules.`}
              onDismiss={() => setDownloadSuccessState(null)}
            />
          )}

          <Banner
            tone="info"
            text="All text in this brief is written by you. AI analysis is optional and must be explicitly requested."
          />

          {/* Matter title with mic */}
          <NeoInput
            value={matterTitle}
            onChangeText={setMatterTitle}
            placeholder="Matter title (e.g. Tenant eviction — Mumbai 2024)"
            accessibilityLabel="Matter title"
            rightSlot={
              <TouchableOpacity
                onPress={() => handleDictate('title')}
                style={styles.micSlotBtn}
                accessibilityRole="button"
                accessibilityLabel="Dictate matter title"
              >
                <Mic
                  size={18}
                  color={recordingField === 'title' ? theme.danger : theme.inkMuted}
                />
              </TouchableOpacity>
            }
            style={styles.input}
          />

          {/* Issue with mic */}
          <NeoInput
            value={issueText}
            onChangeText={setIssueText}
            multiline
            placeholder="Describe the legal issue in your own words..."
            accessibilityLabel="Legal issue"
            rightSlot={
              <TouchableOpacity
                onPress={() => handleDictate('issue')}
                style={styles.micSlotBtn}
                accessibilityRole="button"
                accessibilityLabel="Dictate legal issue"
              >
                <Mic
                  size={18}
                  color={recordingField === 'issue' ? theme.danger : theme.inkMuted}
                />
              </TouchableOpacity>
            }
            style={[styles.input, { minHeight: 100 }]}
          />

          {/* AI Analysis and Auto-readout toggle */}
          <View style={styles.aiControlsRow}>
            <View style={{ flex: 1 }}>
              <NeoButton
                label="Insert AI Analysis (Optional)"
                tone="neutral"
                loading={loadingAi}
                onPress={handleInsertAiAnalysis}
                style={styles.aiBtn}
              />
            </View>
            <View style={styles.autoReadoutRow}>
              <Text style={[typography.caption('en'), { color: theme.inkMuted, marginRight: 6 }]}>
                Auto-read
              </Text>
              <Switch
                value={autoReadout}
                onValueChange={setAutoReadout}
                trackColor={{ false: theme.outline, true: theme.primary }}
              />
            </View>
          </View>

          {aiAnalysis !== '' && (
            <NeoCard style={styles.aiCard}>
              <Text
                style={[
                  typography.caption('en'),
                  { color: theme.primary, fontWeight: '700', marginBottom: 6 },
                ]}
              >
                AI Analysis (informational only)
              </Text>
              <Text style={[typography.body('en'), { color: theme.ink, lineHeight: 22 }]}>
                {aiAnalysis}
              </Text>
            </NeoCard>
          )}

          <Text style={[typography.sectionLabel(lang), styles.sectionLabel]}>
            Authorities ({briefItems.length})
          </Text>

          {briefItems.length === 0 && (
            <NeoCard style={styles.emptyCard}>
              <Text style={[typography.body(lang), { color: theme.inkMuted, textAlign: 'center' }]}>
                No authorities yet. Search for articles or cases and tap "Add to Brief".
              </Text>
              <NeoButton
                label="Go to Legal Research"
                icon={FileText}
                tone="primary"
                onPress={() => router.push('/lawyer')}
                style={{ marginTop: 12 }}
              />
            </NeoCard>
          )}

          {briefItems.map((item) => (
            <NeoCard key={item.id} style={styles.authorityCard}>
              <View style={styles.authorityHeader}>
                <Text
                  style={[typography.body('en'), { color: theme.ink, fontWeight: '700', flex: 1 }]}
                >
                  {item.title}
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemoveItem(item.id)}
                  style={styles.removeBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.title} from brief`}
                >
                  <Trash2 size={16} color={theme.danger} />
                </TouchableOpacity>
              </View>
              <Text
                style={[
                  typography.caption('en'),
                  { color: theme.inkMuted, fontStyle: 'italic', marginTop: 2 },
                ]}
              >
                {item.citation}
              </Text>
              <Text
                style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 4 }]}
                numberOfLines={3}
              >
                {item.excerpt}…
              </Text>
            </NeoCard>
          ))}

          {/* Notes with mic */}
          <NeoInput
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Notes (arguments, procedural steps, etc.)"
            accessibilityLabel="Notes"
            rightSlot={
              <TouchableOpacity
                onPress={() => handleDictate('notes')}
                style={styles.micSlotBtn}
                accessibilityRole="button"
                accessibilityLabel="Dictate notes"
              >
                <Mic
                  size={18}
                  color={recordingField === 'notes' ? theme.danger : theme.inkMuted}
                />
              </TouchableOpacity>
            }
            style={[styles.input, { minHeight: 80 }]}
          />

          <Text style={[typography.caption(lang), styles.disclaimerText]}>
            {DISCLAIMER}
          </Text>

          {/* Export as Draft & Read Aloud buttons */}
          <View style={styles.bottomButtons}>
            <NeoButton
              label={exportingDraft ? 'Generating Draft PDF...' : 'Export as Draft'}
              icon={FileText}
              tone="primary"
              loading={exportingDraft}
              onPress={() => setShowStatePicker(true)}
              style={styles.actionBtn}
            />
            <NeoButton
              label={readingAloud ? 'Reading Aloud...' : 'Read Brief Aloud'}
              icon={Volume2}
              tone="neutral"
              loading={readingAloud}
              onPress={handleReadBriefAloud}
              style={styles.actionBtn}
            />
          </View>
        </ScrollView>

        {/* State Selection Modal for Draft PDF Generation */}
        <Modal
          visible={showStatePicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowStatePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <MapPin size={20} color={theme.primary} />
                  <Text style={[typography.h3(lang), { color: theme.ink }]}>
                    Select State of Residence
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowStatePicker(false)}
                  style={styles.modalCloseBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Close state picker"
                >
                  <X size={20} color={theme.inkMuted} />
                </TouchableOpacity>
              </View>

              <Text style={[typography.caption(lang), { color: theme.inkMuted, marginBottom: 12 }]}>
                Legal draft formats, High Court headings, and Bar Council captions differ for each state. Select your state to download the state-tailored PDF draft.
              </Text>

              <ScrollView style={styles.stateList} showsVerticalScrollIndicator>
                {INDIAN_STATES.map((st) => (
                  <TouchableOpacity
                    key={st.name}
                    style={styles.stateItem}
                    onPress={() => handleDownloadDraftPdf(st.name)}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.bodyStrong(lang), { color: theme.ink }]}>
                        {st.name}
                      </Text>
                      <Text style={[typography.caption(lang), { color: theme.primary, marginTop: 2 }]}>
                        {st.court}
                      </Text>
                      <Text style={[typography.caption(lang), { color: theme.inkMuted, fontSize: 11 }]}>
                        {st.bar}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={theme.outline} />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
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
    width: 38,
    height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
  },
  title: { color: theme.ink, flex: 1, textAlign: 'center' },
  scrollContent: { paddingBottom: 50, gap: 10 },
  input: { marginBottom: 2 },
  micSlotBtn: { padding: 8, justifyContent: 'center', alignItems: 'center' },
  aiControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 2,
  },
  aiBtn: { flex: 1 },
  autoReadoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  aiCard: { padding: theme.spacing.md, marginBottom: 2 },
  sectionLabel: { color: theme.ink, marginTop: 8 },
  emptyCard: { padding: theme.spacing.lg, alignItems: 'center' },
  authorityCard: { padding: theme.spacing.md },
  authorityHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  removeBtn: { padding: 6 },
  disclaimerText: { color: theme.inkMuted, lineHeight: 18, textAlign: 'center', marginTop: 8 },
  bottomButtons: { gap: 10, marginTop: 8 },
  actionBtn: { minHeight: 50 },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modalContent: {
    backgroundColor: theme.cardSurface,
    borderRadius: theme.radius.card,
    padding: theme.spacing.lg,
    width: '100%',
    maxWidth: 480,
    maxHeight: '80%',
    borderWidth: 1.5,
    borderColor: theme.outline,
    ...neo.raised,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: theme.radius.pill,
  },
  stateList: {
    marginTop: 4,
  },
  stateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.outline,
  },
});
