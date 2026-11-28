import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { getMetadataDetail } from '@/api/endpoints';

export default function ActivityDetailScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const { metadataId } = useLocalSearchParams<{ metadataId: string }>();

  const [detail, setDetail] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!metadataId) return;
    getMetadataDetail(metadataId)
      .then(setDetail)
      .catch((err) => setError(err.message || 'Failed to load detail.'))
      .finally(() => setLoading(false));
  }, [metadataId]);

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
          <Text style={[typography.h2(lang), styles.title]}>Activity Detail</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 40 }}>
          {error && <Banner tone="danger" text={error} />}
          {loading && (
            <Text style={[typography.body(lang), { color: theme.inkMuted, textAlign: 'center', marginTop: 24 }]}>
              Loading...
            </Text>
          )}
          {detail && (
            <NeoCard style={styles.card}>
              {detail.english_summary && (
                <Text style={[typography.body('en'), styles.summary]}>{detail.english_summary}</Text>
              )}
              {detail.topic_category && (
                <View style={styles.chipRow}>
                  <Text style={styles.chip}>{detail.topic_category}</Text>
                </View>
              )}
              {detail.detected_language_name_en && (
                <Text style={[typography.caption('en'), styles.meta]}>
                  Language: {detail.detected_language_name_en}
                </Text>
              )}
              {detail.timestamp && (
                <Text style={[typography.caption('en'), styles.meta]}>
                  Date: {formatDate(detail.timestamp)}
                </Text>
              )}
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
    width: 38, height: 38, borderRadius: theme.radius.pill,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  title: { color: theme.ink },
  scroll: { flex: 1 },
  card: { padding: theme.spacing.lg },
  summary: { color: theme.ink, lineHeight: 24, marginBottom: 12, fontWeight: '600' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: {
    color: theme.primary, fontWeight: '600', fontSize: 12,
    backgroundColor: theme.primaryTint, borderRadius: theme.radius.chip,
    paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden',
  },
  meta: { color: theme.inkMuted, marginTop: 4 },
});
