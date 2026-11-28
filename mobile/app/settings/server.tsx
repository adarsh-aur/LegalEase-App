import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  RefreshCw,
  Play,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ExternalLink,
  Activity,
} from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore } from '@/state/session';
import { defaultBaseUrl } from '@/api/client';
import { getHealth, getSetupStatus, uploadDataset } from '@/api/endpoints';
import { HealthStatus, SetupStatus } from '@/api/types';
import { useBootstrap } from '@/features/setup/useBootstrap';

export default function ServerScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const serverUrlOverride = useSettingsStore((s) => s.serverUrlOverride);
  const setServerUrlOverride = useSettingsStore((s) => s.setServerUrlOverride);
  const setServerStatus = useSessionStore((s) => s.setServerStatus);

  const [inputUrl, setInputUrl] = useState(serverUrlOverride || defaultBaseUrl());
  const [testing, setTesting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    healthy: boolean;
    health?: HealthStatus;
    setup?: SetupStatus;
    error?: string;
  } | null>(null);

  const {
    activeJob,
    loading: bootstrapLoading,
    error: bootstrapError,
    manifest,
    manifestLoading,
    fetchManifest,
    triggerBootstrap,
  } = useBootstrap();

  useEffect(() => {
    testConnection();
  }, []);

  const testConnection = async (targetUrl?: string) => {
    setTesting(true);
    setTestResult(null);
    try {
      if (targetUrl !== undefined) {
        await setServerUrlOverride(targetUrl.trim());
      }
      const [health, setup] = await Promise.all([
        getHealth(),
        getSetupStatus().catch(() => null),
      ]);
      setTestResult({
        healthy: true,
        health,
        setup: setup || undefined,
      });
      setServerStatus(setup, true);
      fetchManifest();
    } catch (err: any) {
      setTestResult({
        healthy: false,
        error: err.message || 'Cannot reach the server',
      });
      setServerStatus(null, false);
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    const clean = inputUrl.trim().replace(/\/+$/, '');
    await setServerUrlOverride(clean);
    await testConnection(clean);
  };

  const handleResetDefault = async () => {
    const def = defaultBaseUrl();
    setInputUrl(def);
    await setServerUrlOverride(null);
    await testConnection(def);
  };

  const handleUploadFile = async (datasetId: string, kind: 'constitution' | 'cases') => {
    setUploading(true);
    setUploadMessage(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        setUploading(false);
        return;
      }

      const fileAsset = result.assets[0];
      const formData = new FormData();
      formData.append('file', {
        uri: fileAsset.uri,
        name: fileAsset.name,
        type: fileAsset.mimeType || 'application/octet-stream',
      } as any);
      formData.append('dataset_id', datasetId);
      formData.append('kind', kind);
      formData.append('source_url', 'manual_upload');
      formData.append('licence', 'public_domain');

      const res = await uploadDataset(formData);
      setUploadMessage(`Successfully ingested ${res.chunks_added} chunks!`);
      testConnection();
    } catch (err: any) {
      setUploadMessage(`Upload failed: ${err.message || 'Error uploading dataset'}`);
    } finally {
      setUploading(false);
    }
  };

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
          <Text style={[typography.h2(lang), styles.title]}>{t('server.title')}</Text>
          <TouchableOpacity
            onPress={() => router.push('/settings/diagnostics')}
            style={[styles.backBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Diagnostics"
          >
            <Activity size={18} color={theme.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Unreachable Banner */}
          {testResult && !testResult.healthy && (
            <Banner
              tone="danger"
              text={`${t('server.cannot_reach')}: ${testResult.error}`}
              action={t('action.retry')}
              onAction={() => testConnection()}
            />
          )}

          {/* Connected Banner */}
          {testResult?.healthy && (
            <Banner
              tone="info"
              text={`Connected to LegalEase backend v${testResult.health?.version || '1.4'}`}
            />
          )}

          {/* Server Address Config */}
          <View style={styles.card}>
            <Text style={[typography.sectionLabel(lang), styles.label]}>
              {t('server.address')}
            </Text>
            <NeoInput
              value={inputUrl}
              onChangeText={setInputUrl}
              placeholder="http://127.0.0.1:8000"
              accessibilityLabel={t('server.address')}
              style={styles.input}
            />

            <View style={styles.btnRow}>
              <NeoButton
                label={t('server.test')}
                icon={RefreshCw}
                tone="primary"
                loading={testing}
                onPress={handleSave}
                style={styles.actionBtn}
              />
              <NeoButton
                label="Reset Default"
                tone="neutral"
                onPress={handleResetDefault}
                style={styles.actionBtn}
              />
            </View>
          </View>

          {/* Knowledge Base Setup / Bootstrap Section (F9) */}
          <View style={[styles.sectionCard, neo.raisedSm]}>
            <View style={styles.sectionCardHeader}>
              <Text style={[typography.h3(lang), styles.sectionCardTitle]}>
                Knowledge Base Setup
              </Text>
              <NeoButton
                label="Run Bootstrap"
                icon={Play}
                tone="primary"
                loading={bootstrapLoading}
                onPress={() => triggerBootstrap()}
                style={styles.bootstrapBtn}
              />
            </View>

            <Text style={[typography.body(lang), styles.sectionCardDesc]}>
              One-click bootstrap downloads public Constitution and case-law datasets, extracts
              chunks, and prepares vector search.
            </Text>

            {bootstrapError && <Banner tone="danger" text={bootstrapError} />}

            {/* Active Job Progress */}
            {activeJob && (
              <View style={styles.jobBox}>
                <View style={styles.jobHeader}>
                  <Text style={styles.jobStatusText}>
                    Status: <Text style={{ fontWeight: '700' }}>{activeJob.status.toUpperCase()}</Text>
                  </Text>
                  <Text style={styles.jobPercentText}>{activeJob.progress}%</Text>
                </View>

                {/* Progress Bar */}
                <View style={styles.progressBarBg}>
                  <View
                    style={[styles.progressBarFill, { width: `${Math.min(100, activeJob.progress)}%` }]}
                  />
                </View>

                {/* Step List */}
                <View style={styles.stepList}>
                  {activeJob.steps.map((st, idx) => {
                    const isDone = st.status === 'succeeded';
                    const isSkipped = st.status === 'skipped';
                    const isRunning = st.status === 'running';

                    return (
                      <View key={idx} style={styles.stepRow}>
                        {isDone ? (
                          <CheckCircle2 size={16} color={theme.primary} style={styles.stepIcon} />
                        ) : isSkipped ? (
                          <AlertTriangle size={16} color={theme.warning} style={styles.stepIcon} />
                        ) : (
                          <Clock size={16} color={isRunning ? theme.primary : theme.inkMuted} style={styles.stepIcon} />
                        )}
                        <Text style={[styles.stepText, isDone && { color: theme.ink }]}>
                          {st.name} {st.detail ? `(${st.detail})` : ''}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </View>

          {/* Manual Datasets Manifest (§5 F9) */}
          {manifest.length > 0 && (
            <View style={[styles.sectionCard, neo.raisedSm, { marginTop: 16 }]}>
              <Text style={[typography.h3(lang), styles.sectionCardTitle]}>
                Manual Dataset Manifest
              </Text>
              <Text style={[typography.caption(lang), styles.manifestSub]}>
                If server cannot download automatically, tap to view source or upload files directly.
              </Text>

              {uploadMessage && (
                <Banner tone={uploadMessage.includes('failed') ? 'danger' : 'info'} text={uploadMessage} />
              )}

              {manifest.map((ds) => (
                <View key={ds.dataset_id} style={styles.manifestRow}>
                  <View style={styles.manifestInfo}>
                    <Text style={styles.manifestName}>{ds.name}</Text>
                    <TouchableOpacity
                      onPress={() => Linking.openURL(ds.url)}
                      style={styles.urlLink}
                    >
                      <Text style={styles.urlText}>Source Link</Text>
                      <ExternalLink size={12} color={theme.primary} style={{ marginLeft: 4 }} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.manifestActions}>
                    <View
                      style={[
                        styles.tag,
                        ds.present ? styles.tagSuccess : styles.tagWarn,
                        { marginRight: 8 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tagText,
                          ds.present ? { color: theme.primary } : { color: theme.warning },
                        ]}
                      >
                        {ds.present ? 'Ready' : 'Missing'}
                      </Text>
                    </View>

                    <NeoButton
                      label="Upload"
                      icon={Upload}
                      tone="neutral"
                      loading={uploading}
                      onPress={() => handleUploadFile(ds.dataset_id, ds.kind)}
                      style={styles.uploadBtn}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  card: {
    marginTop: 10,
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
  },
  input: {
    marginBottom: 16,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
  sectionCard: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  sectionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionCardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.ink,
  },
  bootstrapBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
  },
  sectionCardDesc: {
    fontSize: 14,
    color: theme.inkMuted,
    lineHeight: 20,
    marginBottom: 14,
  },
  jobBox: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: theme.bg,
    marginTop: 8,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  jobStatusText: {
    fontSize: 13,
    color: theme.ink,
  },
  jobPercentText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.primary,
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.outline,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.primary,
    borderRadius: 4,
  },
  stepList: {
    gap: 6,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepIcon: {
    marginRight: 8,
  },
  stepText: {
    fontSize: 12,
    color: theme.inkMuted,
    flex: 1,
  },
  manifestSub: {
    color: theme.inkMuted,
    marginBottom: 12,
  },
  manifestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: theme.outline + '40',
  },
  manifestInfo: {
    flex: 1,
  },
  manifestName: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.ink,
  },
  urlLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  urlText: {
    fontSize: 12,
    color: theme.primary,
    textDecorationLine: 'underline',
  },
  manifestActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.chip,
  },
  tagSuccess: {
    backgroundColor: theme.primaryTint,
  },
  tagWarn: {
    backgroundColor: '#FFFBEB',
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
