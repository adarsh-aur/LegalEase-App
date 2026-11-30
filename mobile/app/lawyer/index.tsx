import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Search,
  Mic,
  BookOpen,
  FileText,
  AlertTriangle,
} from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { NeoSegmented } from '@/ui/NeoSegmented';
import { NeoChip } from '@/ui/NeoChip';
import { Banner } from '@/ui/Banner';
import { VerifiedBadge } from '@/ui/VerifiedBadge';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { searchConstitution, searchCases, transcribeAudio } from '@/api/endpoints';
import { ConstitutionHit, CaseHit } from '@/api/types';
import {
  startAudioRecording,
  stopAudioRecording,
  cleanupAudioFile,
  requestMicPermissions,
  appendAudioToFormData,
  RecordedAudio,
} from '@/audio/recorder';
import { ShieldCheck, UserCheck } from 'lucide-react-native';

type Tab = 'constitution' | 'cases';

export default function LawyerSearchScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();
  const lawyerProfile = useSettingsStore((s) => s.lawyerProfile);

  const [tab, setTab] = useState<Tab>('constitution');
  const [query, setQuery] = useState('');
  const [articlesFilter, setArticlesFilter] = useState('');
  const [constitutionResults, setConstitutionResults] = useState<ConstitutionHit[]>([]);
  const [caseResults, setCaseResults] = useState<CaseHit[]>([]);
  const [datasetAsOf, setDatasetAsOf] = useState<string | null>(null);
  const [droppedCount, setDroppedCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [micRecording, setMicRecording] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emptyCollection, setEmptyCollection] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const savedTab = window.sessionStorage.getItem('lawyer_tab');
        const savedQuery = window.sessionStorage.getItem('lawyer_query');
        const savedFilter = window.sessionStorage.getItem('lawyer_filter');
        if (savedTab === 'constitution' || savedTab === 'cases') setTab(savedTab as Tab);
        if (savedQuery) setQuery(savedQuery);
        if (savedFilter) setArticlesFilter(savedFilter);
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem('lawyer_tab', tab);
        window.sessionStorage.setItem('lawyer_query', query);
        window.sessionStorage.setItem('lawyer_filter', articlesFilter);
      } catch {}
    }
  }, [tab, query, articlesFilter]);

  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (q.length < 2) return;
    setLoading(true);
    setErrorMsg(null);
    setEmptyCollection(false);

    try {
      if (tab === 'constitution') {
        // If bare article number pattern (e.g. "21" or "14A"), use exact mode
        const isArticleNo = /^[\d]+[A-Za-z]?$/.test(q);
        const res = await searchConstitution({
          query: q,
          mode: isArticleNo ? 'exact' : 'hybrid',
          verified_only: true,
        });
        setConstitutionResults(res.results);
        setDatasetAsOf(res.dataset_as_of ?? null);
      } else {
        const articles = articlesFilter
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const res = await searchCases({
          query: q,
          articles: articles.length > 0 ? articles : undefined,
          verified_only: true,
        });
        setCaseResults(res.results);
        setDatasetAsOf(res.dataset_as_of ?? null);
        setDroppedCount(res.dropped_unverified ?? 0);
      }
    } catch (err: any) {
      if (err?.code === 'COLLECTION_EMPTY' || err?.status === 412) {
        setEmptyCollection(true);
      } else {
        setErrorMsg(err.message || 'Search failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [query, tab, articlesFilter]);

  const handleMicDictation = useCallback(async () => {
    const granted = await requestMicPermissions();
    if (!granted) {
      setErrorMsg('Microphone permission required.');
      return;
    }
    setMicRecording(true);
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
        setQuery(res.text);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Voice search failed.');
    } finally {
      if (audio) cleanupAudioFile(audio);
      setMicRecording(false);
    }
  }, []);

  const openConstitutionRecord = (hit: ConstitutionHit) => {
    router.push({ pathname: '/lawyer/record', params: { type: 'constitution', id: hit.article_no } });
  };

  const openCaseRecord = (hit: CaseHit) => {
    router.push({ pathname: '/lawyer/record', params: { type: 'case', id: hit.record_id } });
  };

  const scoreColor = (score: number) => {
    if (score >= 0.8) return theme.success;
    if (score >= 0.6) return theme.warn;
    return theme.danger;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={[styles.backBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={theme.ink} />
          </TouchableOpacity>
          <Text style={[typography.h2(lang), styles.title]}>Legal Research</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              onPress={() => router.push('/lawyer/register')}
              style={[styles.briefBtn, neo.raisedSm]}
              accessibilityRole="button"
              accessibilityLabel="Advocate Profile & Auth"
            >
              <ShieldCheck size={18} color={lawyerProfile ? theme.primary : theme.inkMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/lawyer/brief')}
              style={[styles.briefBtn, neo.raisedSm]}
              accessibilityRole="button"
              accessibilityLabel="Open brief"
            >
              <FileText size={18} color={theme.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab switcher */}
        <NeoSegmented
          options={[
            { value: 'constitution', label: 'Constitution' },
            { value: 'cases', label: 'Cases' },
          ]}
          value={tab}
          onChange={(v) => {
            setTab(v as Tab);
            setErrorMsg(null);
            setEmptyCollection(false);
          }}
          style={styles.segmented}
        />

        {/* Constitution dataset coverage notice */}
        {tab === 'constitution' && (
          <View
            style={{
              backgroundColor: theme.primaryTint,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              marginBottom: 10,
              borderWidth: 1,
              borderColor: theme.outline,
            }}
          >
            <Text style={[typography.caption('en'), { color: theme.inkMuted, fontSize: 11 }]}>
              ℹ️ Source: Fundamental Rights & Core Citable Provisions (Articles 12–35, 300A). Extended provisions coverage in progress.
            </Text>
          </View>
        )}

        {/* Search bar */}
        <View style={styles.searchRow}>
          <View style={{ flex: 1 }}>
            <NeoInput
              value={query}
              onChangeText={setQuery}
              placeholder={tab === 'constitution' ? 'Article number or topic...' : 'Case name or legal issue...'}
              accessibilityLabel="Search query"
              onSubmitEditing={handleSearch}
            />
          </View>
          <TouchableOpacity
            onPress={handleMicDictation}
            style={[styles.micBtn, neo.raisedSm, micRecording && styles.micBtnActive]}
            accessibilityRole="button"
            accessibilityLabel="Dictate search"
          >
            <Mic size={20} color={micRecording ? theme.white : theme.primary} />
          </TouchableOpacity>
        </View>

        {/* Articles filter (cases tab only) */}
        {tab === 'cases' && (
          <NeoInput
            value={articlesFilter}
            onChangeText={setArticlesFilter}
            placeholder="Filter by articles (e.g. 14, 21, 32)"
            accessibilityLabel="Articles filter"
            style={styles.articlesFilter}
          />
        )}

        <NeoButton
          label="Search"
          icon={Search}
          tone="primary"
          loading={loading}
          onPress={handleSearch}
          style={styles.searchBtn}
        />

        <ScrollView contentContainerStyle={styles.resultsList} showsVerticalScrollIndicator={false}>
          {errorMsg && <Banner tone="danger" text={errorMsg} onDismiss={() => setErrorMsg(null)} />}

          {emptyCollection && (
            <Banner
              tone="warn"
              text="The dataset is empty. Please set up the knowledge base in Settings › Server."
              action="Set Up"
              onAction={() => router.push('/settings/server')}
            />
          )}

          {datasetAsOf && (
            <Text style={[typography.caption('en'), styles.datasetNote]}>
              Dataset as of: {datasetAsOf}
              {droppedCount > 0 && ` · ${droppedCount} unverified result(s) omitted`}
            </Text>
          )}

          {/* Constitution results */}
          {tab === 'constitution' && constitutionResults.map((hit) => (
            <TouchableOpacity
              key={hit.record_id}
              onPress={() => openConstitutionRecord(hit)}
              accessibilityRole="button"
              accessibilityLabel={`Article ${hit.article_no}: ${hit.title}`}
            >
              <NeoCard style={styles.resultCard}>
                <View style={styles.resultRow}>
                  <BookOpen size={18} color={theme.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.body('en'), styles.resultTitle]}>
                      Art. {hit.article_no} — {hit.title}
                    </Text>
                    {hit.part && (
                      <Text style={[typography.caption('en'), { color: theme.inkMuted }]}>
                        {hit.part}
                      </Text>
                    )}
                    <Text
                      style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 4 }]}
                      numberOfLines={2}
                    >
                      {hit.text}
                    </Text>
                    <View style={styles.scoreRow}>
                      <View style={[styles.scoreBar, { width: `${Math.min(100, hit.score * 100)}%`, backgroundColor: scoreColor(hit.score) }]} />
                      <VerifiedBadge status={hit.verification.status} />
                    </View>
                  </View>
                </View>
              </NeoCard>
            </TouchableOpacity>
          ))}

          {/* Constitution Not-Yet-Ingested / Snapshot Notice (Problem c) */}
          {tab === 'constitution' &&
            !loading &&
            query.trim().length >= 2 &&
            constitutionResults.length === 0 &&
            !errorMsg &&
            !emptyCollection && (
              <NeoCard
                style={[styles.resultCard, { borderColor: theme.outline, borderWidth: 1, padding: 16 }]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <BookOpen size={18} color={theme.primary} style={{ marginRight: 8 }} />
                  <Text style={[typography.bodyStrong('en'), { color: theme.ink, flex: 1 }]}>
                    Provision Outside Active Dataset Snapshot
                  </Text>
                </View>
                <Text style={[typography.caption('en'), { color: theme.inkMuted, lineHeight: 20 }]}>
                  The queried constitutional provision is not in the currently ingested dataset snapshot.
                  Currently available and fully citable provisions include Fundamental Rights (Articles 12–35, 226, 300A).
                  Extended articles coverage will be added once complete dataset is received.
                </Text>
              </NeoCard>
            )}

          {/* Case results */}
          {tab === 'cases' && caseResults.map((hit) => (
            <TouchableOpacity
              key={hit.record_id}
              onPress={() => openCaseRecord(hit)}
              accessibilityRole="button"
              accessibilityLabel={`${hit.case_title} (${hit.year})`}
            >
              <NeoCard style={styles.resultCard}>
                <View style={styles.resultRow}>
                  <FileText size={18} color={theme.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.body('en'), styles.resultTitle]}>
                      {hit.case_title}
                    </Text>
                    <Text style={[typography.caption('en'), { color: theme.inkMuted }]}>
                      {hit.year} · {hit.court}
                    </Text>
                    <Text
                      style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 4 }]}
                      numberOfLines={2}
                    >
                      {hit.text}
                    </Text>
                    <View style={styles.scoreRow}>
                      <View style={[styles.scoreBar, { width: `${Math.min(100, hit.score * 100)}%`, backgroundColor: scoreColor(hit.score) }]} />
                      <VerifiedBadge status={hit.verification.status} />
                    </View>
                  </View>
                </View>
              </NeoCard>
            </TouchableOpacity>
          ))}

          {/* Empty result — no data, not an error */}
          {!loading && !emptyCollection && !errorMsg &&
            ((tab === 'constitution' && constitutionResults.length === 0 && query.trim().length >= 2) ||
             (tab === 'cases' && caseResults.length === 0 && query.trim().length >= 2)) && (
            <NeoCard style={styles.resultCard}>
              <Text style={[typography.body(lang), { color: theme.inkMuted, textAlign: 'center' }]}>
                No verified match in the dataset for this query.
              </Text>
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
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 12,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: theme.radius.pill,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  briefBtn: {
    width: 38, height: 38, borderRadius: theme.radius.pill,
    backgroundColor: theme.primaryTint, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.primary,
  },
  title: { color: theme.ink, flex: 1, textAlign: 'center' },
  segmented: { marginBottom: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  micBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.primary,
  },
  micBtnActive: { backgroundColor: theme.primary },
  articlesFilter: { marginBottom: 8 },
  searchBtn: { marginBottom: 12 },
  resultsList: { paddingBottom: 40 },
  datasetNote: { color: theme.inkMuted, marginBottom: 10, textAlign: 'center' },
  resultCard: { marginBottom: 10, padding: theme.spacing.md },
  resultRow: { flexDirection: 'row', gap: 10 },
  resultTitle: { color: theme.ink, fontWeight: '700' },
  scoreRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8,
  },
  scoreBar: {
    height: 4, borderRadius: 2, maxWidth: 120,
  },
  registrationPrompt: {
    padding: theme.spacing.md,
    marginBottom: 14,
    backgroundColor: theme.white,
    borderColor: theme.goldAccent + '40',
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: theme.primaryTint,
    borderWidth: 1,
    borderColor: theme.primary + '30',
    marginBottom: 14,
  },
  editProfileBtn: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: theme.radius.chip,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
  },
});
