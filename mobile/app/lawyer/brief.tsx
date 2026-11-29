import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Trash2, FileText, Printer, AlertTriangle } from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSessionStore, BriefItem } from '@/state/session';
import { analyzeIssue } from '@/api/endpoints';
import { useSettingsStore } from '@/state/settings';
import { soundEffects } from '@/audio/sounds';

const DISCLAIMER =
  'DISCLAIMER: This brief is for informational purposes only and does not constitute legal advice. All cited authorities are from verified sources. Please consult a qualified legal professional before taking any action.';

export default function LawyerBriefScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const briefItems = useSessionStore((s) => s.briefItems);
  const removeBriefItem = useSessionStore((s) => s.removeBriefItem);
  const userId = useSettingsStore((s) => s.userId);
  const consentToStore = useSettingsStore((s) => s.consentToStore);

  const [matterTitle, setMatterTitle] = useState('');
  const [issueText, setIssueText] = useState('');
  const [notes, setNotes] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      setAiAnalysis(res.final_guidance_localized || '');
    } catch (err: any) {
      setErrorMsg(err.message || 'AI analysis failed.');
    } finally {
      setLoadingAi(false);
    }
  }, [issueText, userId, consentToStore]);

  const buildHtml = useCallback(() => {
    const authoritiesHtml = briefItems.map((item) => `
      <div class="authority">
        <h3>${item.title}</h3>
        <p class="citation"><em>${item.citation}</em></p>
        <p class="provenance">Source: ${item.provenance}</p>
        <blockquote>${item.excerpt}…</blockquote>
      </div>
    `).join('');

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
      const { uri } = await Print.printToFileAsync({ html: buildHtml() });
      soundEffects.play('download');
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
      } else {
        setErrorMsg('Sharing is not available on this device.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Export failed.');
    } finally {
      setExporting(false);
    }
  }, [buildHtml]);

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
            onPress={() => router.back()}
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

          <NeoInput
            value={matterTitle}
            onChangeText={setMatterTitle}
            placeholder="Matter title (e.g. Tenant eviction — Mumbai 2024)"
            accessibilityLabel="Matter title"
            style={styles.input}
          />

          <NeoInput
            value={issueText}
            onChangeText={setIssueText}
            multiline
            placeholder="Describe the legal issue in your own words..."
            accessibilityLabel="Legal issue"
            style={[styles.input, { minHeight: 100 }]}
          />

          <NeoButton
            label="Insert AI Analysis (Optional)"
            tone="neutral"
            loading={loadingAi}
            onPress={handleInsertAiAnalysis}
            style={styles.aiBtn}
          />
          {aiAnalysis !== '' && (
            <NeoCard style={styles.aiCard}>
              <Text style={[typography.caption('en'), { color: theme.primary, fontWeight: '700', marginBottom: 6 }]}>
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
                <Text style={[typography.body('en'), { color: theme.ink, fontWeight: '700', flex: 1 }]}>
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
              <Text style={[typography.caption('en'), { color: theme.inkMuted, fontStyle: 'italic', marginTop: 2 }]}>
                {item.citation}
              </Text>
              <Text style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 4 }]} numberOfLines={3}>
                {item.excerpt}…
              </Text>
            </NeoCard>
          ))}

          <NeoInput
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Notes (arguments, procedural steps, etc.)"
            accessibilityLabel="Notes"
            style={[styles.input, { minHeight: 80 }]}
          />

          <Text style={[typography.caption(lang), styles.disclaimerText]}>
            {DISCLAIMER}
          </Text>

          <NeoButton
            label="Export as PDF"
            icon={Printer}
            tone="primary"
            loading={exporting}
            onPress={handleExport}
            style={styles.exportBtn}
          />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.bg },
  container: { flex: 1, padding: theme.spacing.xl },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 12,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: theme.radius.pill,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  title: { color: theme.ink, flex: 1, textAlign: 'center' },
  scrollContent: { paddingBottom: 50, gap: 10 },
  input: { marginBottom: 2 },
  aiBtn: { marginBottom: 2 },
  aiCard: { padding: theme.spacing.md, marginBottom: 2 },
  sectionLabel: { color: theme.ink, marginTop: 8 },
  emptyCard: { padding: theme.spacing.lg, alignItems: 'center' },
  authorityCard: { padding: theme.spacing.md },
  authorityHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  removeBtn: { padding: 6 },
  disclaimerText: { color: theme.inkMuted, lineHeight: 18, textAlign: 'center', marginTop: 8 },
  exportBtn: { minHeight: 54, marginTop: 8 },
});
