import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CheckCircle, AlertTriangle } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { NeoSegmented } from '@/ui/NeoSegmented';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { verifyArticle, verifyCase, verifyCitations } from '@/api/endpoints';

type VerifyTab = 'article' | 'case' | 'text';

export default function LawyerVerifyScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const params = useLocalSearchParams<{ tab?: VerifyTab; value?: string }>();

  const [tab, setTab] = useState<VerifyTab>(params.tab ?? 'article');
  const [articleNo, setArticleNo] = useState(params.tab === 'article' ? (params.value ?? '') : '');
  const [claimedArticleText, setClaimedArticleText] = useState('');
  const [caseTitle, setCaseTitle] = useState(params.tab === 'case' ? (params.value ?? '') : '');
  const [claimedCaseText, setClaimedCaseText] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [articleResult, setArticleResult] = useState<any | null>(null);
  const [caseResult, setCaseResult] = useState<any | null>(null);
  const [citationResult, setCitationResult] = useState<any | null>(null);

  const handleVerifyArticle = useCallback(async () => {
    if (!articleNo.trim()) return;
    setLoading(true); setErrorMsg(null); setArticleResult(null);
    try {
      const res = await verifyArticle({ article_no: articleNo.trim(), claimed_text: claimedArticleText.trim() || undefined });
      setArticleResult(res);
    } catch (err: any) { setErrorMsg(err.message || 'Verification failed.'); }
    finally { setLoading(false); }
  }, [articleNo, claimedArticleText]);

  const handleVerifyCase = useCallback(async () => {
    if (!caseTitle.trim()) return;
    setLoading(true); setErrorMsg(null); setCaseResult(null);
    try {
      const res = await verifyCase({ case_title: caseTitle.trim(), claimed_text: claimedCaseText.trim() || undefined });
      setCaseResult(res);
    } catch (err: any) { setErrorMsg(err.message || 'Verification failed.'); }
    finally { setLoading(false); }
  }, [caseTitle, claimedCaseText]);

  const handleVerifyText = useCallback(async () => {
    if (!pasteText.trim()) return;
    setLoading(true); setErrorMsg(null); setCitationResult(null);
    try {
      const res = await verifyCitations(pasteText.trim());
      setCitationResult(res);
    } catch (err: any) { setErrorMsg(err.message || 'Verification failed.'); }
    finally { setLoading(false); }
  }, [pasteText]);

  const scoreLabel = (score: number) =>
    score >= 0.9 ? 'Verbatim' : score >= 0.7 ? 'Near match' : 'Partial match';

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
          <Text style={[typography.h2(lang), styles.title]}>Verify Citation</Text>
          <View style={{ width: 38 }} />
        </View>

        <NeoSegmented
          options={[
            { value: 'article', label: 'Article' },
            { value: 'case', label: 'Case' },
            { value: 'text', label: 'Paste Text' },
          ]}
          value={tab}
          onChange={(v) => { setTab(v as VerifyTab); setErrorMsg(null); }}
          style={styles.segmented}
        />

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {errorMsg && <Banner tone="danger" text={errorMsg} onDismiss={() => setErrorMsg(null)} />}

          {tab === 'article' && (
            <View>
              <NeoInput value={articleNo} onChangeText={setArticleNo} placeholder="Article number (e.g. 21)" accessibilityLabel="Article number" />
              <NeoInput value={claimedArticleText} onChangeText={setClaimedArticleText} multiline placeholder="Claimed text to compare (optional)" accessibilityLabel="Claimed article text" style={{ marginTop: 8 }} />
              <NeoButton label="Verify Article" icon={CheckCircle} tone="primary" loading={loading} onPress={handleVerifyArticle} style={styles.verifyBtn} />

              {articleResult && (
                <NeoCard style={styles.resultCard}>
                  <View style={styles.resultHeader}>
                    {articleResult.exists
                      ? <CheckCircle size={20} color={theme.success} />
                      : <AlertTriangle size={20} color={theme.danger} />}
                    <Text style={[typography.body('en'), { color: articleResult.exists ? theme.success : theme.danger, fontWeight: '700' }]}>
                      {articleResult.exists ? 'Found in dataset' : 'Not in verified dataset'}
                    </Text>
                  </View>
                  {articleResult.exists && articleResult.title && (
                    <Text style={[typography.body('en'), { color: theme.ink, marginTop: 8 }]}>{articleResult.title}</Text>
                  )}
                  {articleResult.similarity != null && (
                    <Text style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 6 }]}>
                      Similarity: {(articleResult.similarity * 100).toFixed(1)}% — {scoreLabel(articleResult.similarity)}
                    </Text>
                  )}
                  {articleResult.closest_text && (
                    <NeoCard style={{ marginTop: 10, padding: 12 }}>
                      <Text style={[typography.caption('en'), { color: theme.ink }]} selectable>{articleResult.closest_text}</Text>
                    </NeoCard>
                  )}
                </NeoCard>
              )}
            </View>
          )}

          {tab === 'case' && (
            <View>
              <NeoInput value={caseTitle} onChangeText={setCaseTitle} placeholder="Case title" accessibilityLabel="Case title" />
              <NeoInput value={claimedCaseText} onChangeText={setClaimedCaseText} multiline placeholder="Claimed text (optional)" accessibilityLabel="Claimed case text" style={{ marginTop: 8 }} />
              <NeoButton label="Verify Case" icon={CheckCircle} tone="primary" loading={loading} onPress={handleVerifyCase} style={styles.verifyBtn} />

              {caseResult && (
                <NeoCard style={styles.resultCard}>
                  <View style={styles.resultHeader}>
                    {caseResult.exists ? <CheckCircle size={20} color={theme.success} /> : <AlertTriangle size={20} color={theme.danger} />}
                    <Text style={[typography.body('en'), { color: caseResult.exists ? theme.success : theme.danger, fontWeight: '700' }]}>
                      {caseResult.exists ? `${caseResult.matches?.length} match(es) found` : 'Not in verified dataset'}
                    </Text>
                  </View>
                  {caseResult.matches?.map((m: any) => (
                    <NeoCard key={m.record_id} style={{ marginTop: 10, padding: 12 }}>
                      <Text style={[typography.body('en'), { color: theme.ink, fontWeight: '700' }]}>{m.case_title} ({m.year})</Text>
                      <Text style={[typography.caption('en'), { color: theme.inkMuted }]}>
                        {(m.similarity * 100).toFixed(1)}% · {m.verbatim ? 'Verbatim' : 'Near match'}
                      </Text>
                      {m.closest_text && (
                        <Text style={[typography.caption('en'), { color: theme.ink, marginTop: 6 }]} selectable numberOfLines={4}>
                          {m.closest_text}
                        </Text>
                      )}
                    </NeoCard>
                  ))}
                </NeoCard>
              )}
            </View>
          )}

          {tab === 'text' && (
            <View>
              <NeoInput
                value={pasteText}
                onChangeText={setPasteText}
                multiline
                placeholder="Paste text containing legal citations..."
                accessibilityLabel="Text with citations"
                style={{ minHeight: 120 }}
              />
              <NeoButton label="Verify Citations" icon={CheckCircle} tone="primary" loading={loading} onPress={handleVerifyText} style={styles.verifyBtn} />

              {citationResult && (
                <NeoCard style={styles.resultCard}>
                  <View style={styles.resultHeader}>
                    {citationResult.all_verified ? <CheckCircle size={20} color={theme.success} /> : <AlertTriangle size={20} color={theme.danger} />}
                    <Text style={[typography.body('en'), { color: citationResult.all_verified ? theme.success : theme.danger, fontWeight: '700' }]}>
                      {citationResult.all_verified ? 'All citations verified' : 'Some citations unverified'}
                    </Text>
                  </View>
                  <Text style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 6 }]}>
                    Checked: {citationResult.checked_count} articles
                  </Text>
                  {citationResult.unverified_mentions?.length > 0 && (
                    <View style={{ marginTop: 10 }}>
                      <Text style={[typography.caption('en'), { color: theme.danger, fontWeight: '700', marginBottom: 6 }]}>
                        ⚠ Unverified mentions:
                      </Text>
                      {citationResult.unverified_mentions.map((m: string, i: number) => (
                        <Text key={i} style={[typography.caption('en'), { color: theme.danger }]}>• {m}</Text>
                      ))}
                    </View>
                  )}
                  {citationResult.articles?.map((a: any) => (
                    <View key={a.article_no} style={styles.citationRow}>
                      {a.verified ? <CheckCircle size={14} color={theme.success} /> : <AlertTriangle size={14} color={theme.danger} />}
                      <Text style={[typography.caption('en'), { color: a.verified ? theme.success : theme.danger }]}>
                        Art. {a.article_no}{a.title ? ` — ${a.title}` : ''}
                      </Text>
                    </View>
                  ))}
                </NeoCard>
              )}
            </View>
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
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 12,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: theme.radius.pill,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  title: { color: theme.ink, flex: 1, textAlign: 'center' },
  segmented: { marginBottom: 14 },
  scrollContent: { paddingBottom: 40, gap: 10 },
  verifyBtn: { marginTop: 12, minHeight: 50 },
  resultCard: { marginTop: 14, padding: theme.spacing.md },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  citationRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
});
