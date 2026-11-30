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
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Trash2,
  FileText,
  Printer,
  AlertTriangle,
  Mic,
  MicOff,
  Volume2,
} from 'lucide-react-native';
import * as Print from 'expo-print';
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
import { useSessionStore, BriefItem } from '@/state/session';
import { analyzeIssue, transcribeAudio, exportBriefDraftKanoonGPT, KanoonGPTDocument } from '@/api/endpoints';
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
  const [exporting, setExporting] = useState(false);
  const [exportingDraft, setExportingDraft] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState<KanoonGPTDocument | null>(null);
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

  const buildHtml = useCallback(() => {
    const authoritiesHtml = briefItems
      .map(
        (item) => `
      <div class="authority">
        <h3>${item.title}</h3>
        <p class="citation"><em>${item.citation}</em></p>
        <p class="provenance">Source: ${item.provenance}</p>
        <blockquote>${item.excerpt}…</blockquote>
      </div>
    `
      )
      .join('');

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: Georgia, serif; padding: 40px; color: #111; }
  h1 { font-size: 22px; border-bottom: 2px solid #333; padding-bottom: 8px; }
  h2 { font-size: 18px; color: #1a3c5e; margin-top: 24px; }
  h3 { font-size: 15px; margin-bottom: 2px; }
  .citation { color: #555; font-style: italic; }
  .provenance { color: #888; font-size: 12px; }
  blockquote { border-left: 3px solid #ccc; padding-left: 12px; color: #444; margin: 8px 0; font-size: 13px; }
  .authority { margin-bottom: 20px; padding-bottom: 12px; border-bottom: 1px solid #eee; }
  .disclaimer { background: #fff8e1; border: 1px solid #f9a825; padding: 14px; margin-top: 32px; font-size: 12px; color: #555; }
  .ai-analysis { background: #f0f4ff; border: 1px solid #3f51b5; padding: 14px; margin-top: 12px; font-size: 13px; }
</style>
</head>
<body>
  <h1>${matterTitle || 'Legal Brief'}</h1>
  <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>

  <h2>Issue</h2>
  <p>${issueText || '(Not specified)'}</p>

  ${aiAnalysis ? `<div class="ai-analysis"><strong>AI Analysis (informational only)</strong><br>${aiAnalysis}</div>` : ''}

  <h2>Authorities</h2>
  ${authoritiesHtml || '<p>No authorities added.</p>'}

  ${notes ? `<h2>Notes</h2><p>${notes}</p>` : ''}

  <div class="disclaimer">${DISCLAIMER}</div>
</body>
</html>`;
  }, [matterTitle, issueText, aiAnalysis, notes, briefItems]);

  const handleExport = useCallback(async () => {
    setExporting(true);
    setErrorMsg(null);
    try {
      const base = getActiveBaseUrl();
      const payload = {
        title: matterTitle || 'Legal Brief',
        issue: issueText || '(Not specified)',
        authorities: briefItems.map((item) => ({
          title: item.title,
          citation: item.citation,
          provenance: item.provenance,
          excerpt: item.excerpt,
        })),
        notes: notes || undefined,
        ai_analysis: aiAnalysis || undefined,
        user_id: userId,
      };

      if (Platform.OS === 'web') {
        const res = await fetch(`${base}/brief/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          throw new Error(`Export failed (HTTP ${res.status})`);
        }
        const blob = await res.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `${(matterTitle || 'legal_brief').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(blobUrl);
        soundEffects.play('download');
      } else {
        // Native export via printToFile
        const { uri } = await Print.printToFileAsync({ html: buildHtml() });
        soundEffects.play('download');
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
        } else {
          setErrorMsg('Sharing is not available on this device.');
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Export failed.');
    } finally {
      setExporting(false);
    }
  }, [matterTitle, issueText, briefItems, notes, aiAnalysis, userId, buildHtml]);

  const handleExportKanoonGPTDraft = useCallback(async () => {
    setExportingDraft(true);
    setErrorMsg(null);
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
        jurisdiction: 'Supreme Court of India / High Court of Delhi',
        issuing_authority: 'Bar Council Enrolled Advocate',
        document_type: 'Written Submission & Legal Brief',
      };

      const doc = await exportBriefDraftKanoonGPT(payload);
      setGeneratedDraft(doc);

      if (Platform.OS === 'web') {
        const blob = new Blob([doc.text], { type: 'text/plain;charset=utf-8' });
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `kanoongpt_draft_${doc.doc_id.slice(0, 10)}.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(blobUrl);
        soundEffects.play('download');
      } else {
        const fileUri = `${FileSystem.cacheDirectory}kanoongpt_draft_${doc.doc_id.slice(0, 10)}.txt`;
        await FileSystem.writeAsStringAsync(fileUri, doc.text, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        soundEffects.play('download');
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(fileUri, { mimeType: 'text/plain', UTI: 'public.plain-text' });
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Draft export failed.');
    } finally {
      setExportingDraft(false);
    }
  }, [matterTitle, issueText, notes, aiAnalysis, briefItems]);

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

          {/* Read aloud & Export buttons */}
          <View style={styles.bottomButtons}>
            <NeoButton
              label={exportingDraft ? 'Generating Draft...' : 'Export as Draft (KanoonGPT Format)'}
              icon={FileText}
              tone="primary"
              loading={exportingDraft}
              onPress={handleExportKanoonGPTDraft}
              style={styles.actionBtn}
            />
            <NeoButton
              label="Export as PDF"
              icon={Printer}
              tone="neutral"
              loading={exporting}
              onPress={handleExport}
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

          {/* KanoonGPT Draft View if generated */}
          {generatedDraft && (
            <NeoCard style={{ padding: theme.spacing.md, marginTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <FileText size={18} color={theme.primary} style={{ marginRight: 8 }} />
                <Text style={[typography.bodyStrong('en'), { color: theme.ink, flex: 1 }]}>
                  KanoonGPT Draft Ready (ID: {generatedDraft.doc_id.slice(0, 8)})
                </Text>
              </View>
              <Text style={[typography.caption('en'), { color: theme.primary, fontWeight: '600' }]}>
                {generatedDraft.document_type} · {generatedDraft.document_jurisdiction}
              </Text>
              <Text
                style={[
                  typography.caption('en'),
                  { color: theme.inkMuted, marginTop: 6, fontStyle: 'italic' },
                ]}
              >
                {generatedDraft.short_description}
              </Text>
              <View
                style={{
                  backgroundColor: theme.bg,
                  padding: 10,
                  borderRadius: 10,
                  marginTop: 8,
                  maxHeight: 200,
                }}
              >
                <ScrollView nestedScrollEnabled>
                  <Text
                    style={{
                      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                      fontSize: 11,
                      color: theme.ink,
                      lineHeight: 16,
                    }}
                    selectable
                  >
                    {generatedDraft.text}
                  </Text>
                </ScrollView>
              </View>
            </NeoCard>
          )}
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
});
