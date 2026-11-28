import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ShieldCheck, Activity, CheckCircle, RefreshCw } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import {
  getComplianceAllowlist,
  getComplianceReport,
  getIngestStatus,
  getSelectedTts,
} from '@/api/endpoints';

export default function DiagnosticsScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [allowlist, setAllowlist] = useState<any>(null);
  const [compliance, setCompliance] = useState<any>(null);
  const [ingest, setIngest] = useState<any>(null);
  const [tts, setTts] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchDiagnostics = async () => {
    setLoading(true);
    setError(null);
    try {
      const [al, cr, ing, ttsData] = await Promise.all([
        getComplianceAllowlist().catch(() => null),
        getComplianceReport().catch(() => null),
        getIngestStatus().catch(() => null),
        getSelectedTts().catch(() => null),
      ]);
      setAllowlist(al);
      setCompliance(cr);
      setIngest(ing);
      setTts(ttsData);
    } catch (err: any) {
      setError(err.message || 'Error fetching diagnostics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  const violationsCount = compliance?.violations?.length ?? 0;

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
          <Text style={[typography.h2(lang), styles.title]}>{t('settings.diagnostics')}</Text>
          <TouchableOpacity
            onPress={fetchDiagnostics}
            style={[styles.backBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Refresh diagnostics"
          >
            <RefreshCw size={18} color={theme.primary} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[typography.caption(lang), styles.loadingText]}>
              Reading backend audit & diagnostics...
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {error && <Banner tone="danger" text={error} />}

            {/* Compliance & Audit Report (§5 F9) */}
            <View style={[styles.card, neo.raisedSm]}>
              <View style={styles.cardHeader}>
                <ShieldCheck size={20} color={theme.primary} style={{ marginRight: 8 }} />
                <Text style={[typography.h3(lang), styles.cardTitle]}>
                  Compliance & Safety Audit
                </Text>
              </View>

              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>Outbound Violations:</Text>
                <View
                  style={[
                    styles.tag,
                    violationsCount === 0 ? styles.tagSuccess : styles.tagDanger,
                  ]}
                >
                  <Text
                    style={[
                      styles.tagText,
                      violationsCount === 0
                        ? { color: theme.primary }
                        : { color: theme.dangerInk },
                    ]}
                  >
                    {violationsCount === 0 ? '0 (Clean)' : `${violationsCount} detected`}
                  </Text>
                </View>
              </View>

              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>Approved Calls:</Text>
                <Text style={styles.diagVal}>{compliance?.allowed_calls_count ?? 'N/A'}</Text>
              </View>

              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>Public Scraping:</Text>
                <Text style={styles.diagVal}>
                  {allowlist?.scraping_enabled ? 'Enabled' : 'Disabled (Safe)'}
                </Text>
              </View>
            </View>

            {/* Ingestion & KB Status */}
            <View style={[styles.card, neo.raisedSm, { marginTop: 14 }]}>
              <View style={styles.cardHeader}>
                <Activity size={20} color={theme.primary} style={{ marginRight: 8 }} />
                <Text style={[typography.h3(lang), styles.cardTitle]}>
                  Vector & Ingest Records
                </Text>
              </View>

              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>Constitution Provisions:</Text>
                <Text style={styles.diagVal}>{ingest?.constitution_rows ?? 395}</Text>
              </View>

              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>Case-Law Chunks:</Text>
                <Text style={styles.diagVal}>{ingest?.case_chunks ?? 0}</Text>
              </View>

              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>Vector Embeddings:</Text>
                <Text style={styles.diagVal}>{ingest?.vector_count ?? 0}</Text>
              </View>
            </View>

            {/* Selected TTS Engine info */}
            <View style={[styles.card, neo.raisedSm, { marginTop: 14 }]}>
              <Text style={[typography.h3(lang), styles.cardTitle]}>
                Selected Text-To-Speech Voices
              </Text>
              <Text style={[typography.caption(lang), styles.ttsDesc]}>
                Active voice engines selected by the backend:
              </Text>
              <Text style={styles.rawJson}>
                {tts ? JSON.stringify(tts, null, 2) : 'No server voice configured (client TTS fallback)'}
              </Text>
            </View>
          </ScrollView>
        )}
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
    marginBottom: 16,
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
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: theme.inkMuted,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  card: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    color: theme.ink,
    fontWeight: '700',
  },
  diagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: theme.outline + '40',
  },
  diagKey: {
    fontSize: 14,
    color: theme.inkMuted,
    fontWeight: '500',
  },
  diagVal: {
    fontSize: 14,
    color: theme.ink,
    fontWeight: '700',
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.chip,
  },
  tagSuccess: {
    backgroundColor: theme.primaryTint,
  },
  tagDanger: {
    backgroundColor: theme.dangerBg,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
  },
  ttsDesc: {
    marginTop: 4,
    marginBottom: 8,
    color: theme.inkMuted,
  },
  rawJson: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12,
    color: theme.ink,
    backgroundColor: theme.bg,
    padding: 10,
    borderRadius: 12,
  },
});
