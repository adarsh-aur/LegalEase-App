import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Clock, ChevronRight } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { getUserMetadata } from '@/api/endpoints';

interface MetaItem {
  metadata_id: string;
  english_summary: string;
  topic_category: string;
  detected_language_name_en: string;
  timestamp: string;
}

export default function ActivityScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const userId = useSettingsStore((s) => s.userId);

  const [items, setItems] = useState<MetaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    getUserMetadata(userId, 20)
      .then((res) => setItems(res.items))
      .catch((err) => setError(err.message || 'Failed to load activity.'))
      .finally(() => setLoading(false));
  }, [userId]);

  const handleItemPress = (item: MetaItem) => {
    router.push({ pathname: '/settings/activity-detail', params: { metadataId: item.metadata_id } });
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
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
          <Text style={[typography.h2(lang), styles.title]}>My Activity</Text>
          <View style={{ width: 38 }} />
        </View>

        {error && <Banner tone="danger" text={error} />}

        {loading && (
          <Text style={[typography.body(lang), styles.loadingText]}>Loading activity...</Text>
        )}

        {!loading && items.length === 0 && !error && (
          <View style={styles.emptyState}>
            <Clock size={40} color={theme.inkMuted} />
            <Text style={[typography.body(lang), styles.emptyText]}>
              No activity yet. Ask a legal question to get started.
            </Text>
          </View>
        )}

        <FlatList
          data={items}
          keyExtractor={(item) => item.metadata_id}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => handleItemPress(item)}
              accessibilityRole="button"
              accessibilityLabel={item.english_summary}
            >
              <NeoCard style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[typography.body('en'), styles.summaryText]}
                      numberOfLines={2}
                    >
                      {item.english_summary}
                    </Text>
                    <View style={styles.metaRow}>
                      <Text style={[typography.caption('en'), styles.metaChip]}>
                        {item.topic_category}
                      </Text>
                      <Text style={[typography.caption('en'), styles.metaChip]}>
                        {item.detected_language_name_en}
                      </Text>
                    </View>
                    <Text style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 4 }]}>
                      {formatDate(item.timestamp)}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={theme.inkMuted} />
                </View>
              </NeoCard>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        />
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
  loadingText: { color: theme.inkMuted, textAlign: 'center', marginTop: 24 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  emptyText: { color: theme.inkMuted, textAlign: 'center' },
  itemCard: { marginBottom: 10, padding: theme.spacing.md },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryText: { color: theme.ink, fontWeight: '600', lineHeight: 20 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  metaChip: {
    color: theme.primary, fontWeight: '600',
    backgroundColor: theme.primaryTint,
    borderRadius: theme.radius.chip,
    paddingHorizontal: 8, paddingVertical: 2,
    overflow: 'hidden',
  },
});
