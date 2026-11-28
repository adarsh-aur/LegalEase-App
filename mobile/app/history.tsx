import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Clock, ChevronRight, AlertCircle } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { Banner } from '@/ui/Banner';
import { NeoButton } from '@/ui/NeoButton';
import { useTranslation } from '@/i18n';
import { useSessionStore } from '@/state/session';
import { useSettingsStore } from '@/state/settings';
import { getAnalysis } from '@/api/endpoints';
import { Analysis } from '@/api/types';

export default function HistoryScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const history = useSessionStore((s) => s.history);
  const removeHistoryItem = useSessionStore((s) => s.removeHistoryItem);
  const setCurrentAnalysis = useSessionStore((s) => s.setCurrentAnalysis);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleOpen = async (analysisId: string) => {
    setLoadingId(analysisId);
    setErrorMsg(null);
    try {
      const analysis = await getAnalysis(analysisId);
      setCurrentAnalysis(analysis);
      router.push('/help/result');
    } catch (err: any) {
      if (err?.code === 'ANALYSIS_NOT_FOUND' || err?.status === 404) {
        removeHistoryItem(analysisId);
        setErrorMsg('This question has expired and been removed from history.');
      } else {
        setErrorMsg(err.message || 'Failed to load question.');
      }
    } finally {
      setLoadingId(null);
    }
  };

  const formatDate = (iso: string) => {
    try { return new Date(iso).toLocaleString(); } catch { return iso; }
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
          <Text style={[typography.h2(lang), styles.title]}>History</Text>
          <View style={{ width: 38 }} />
        </View>

        {errorMsg && <Banner tone="danger" text={errorMsg} onDismiss={() => setErrorMsg(null)} />}

        {history.length === 0 && (
          <View style={styles.emptyState}>
            <Clock size={48} color={theme.inkMuted} />
            <Text style={[typography.body(lang), styles.emptyText]}>
              No history yet. Your recent questions will appear here.
            </Text>
            <NeoButton
              label="Ask a Question"
              tone="primary"
              onPress={() => router.replace('/help')}
              style={{ marginTop: 16 }}
            />
          </View>
        )}

        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          {history.map((item) => (
            <TouchableOpacity
              key={item.analysis_id}
              onPress={() => handleOpen(item.analysis_id)}
              disabled={loadingId === item.analysis_id}
              accessibilityRole="button"
              accessibilityLabel={item.summary || 'View past question'}
            >
              <NeoCard style={styles.historyCard}>
                <View style={styles.historyRow}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[typography.body(lang), { color: theme.ink, fontWeight: '600' }]}
                      numberOfLines={2}
                    >
                      {item.summary || '(No summary)'}
                    </Text>
                    <Text style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 4 }]}>
                      {item.reply_lang.toUpperCase()} · {formatDate(item.timestamp)}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={theme.inkMuted} />
                </View>
                {loadingId === item.analysis_id && (
                  <Text style={[typography.caption(lang), { color: theme.inkMuted, marginTop: 6 }]}>
                    Loading...
                  </Text>
                )}
              </NeoCard>
            </TouchableOpacity>
          ))}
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
    width: 38, height: 38, borderRadius: theme.radius.pill,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  title: { color: theme.ink },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 60 },
  emptyText: { color: theme.inkMuted, textAlign: 'center', lineHeight: 24 },
  historyCard: { marginBottom: 10, padding: theme.spacing.md },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
