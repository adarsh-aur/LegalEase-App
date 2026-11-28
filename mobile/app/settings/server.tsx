import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Server, ArrowLeft, CheckCircle2, XCircle, RefreshCw, AlertCircle } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore } from '@/state/session';
import { defaultBaseUrl, getActiveBaseUrl } from '@/api/client';
import { getHealth, getSetupStatus } from '@/api/endpoints';
import { HealthStatus, SetupStatus } from '@/api/types';

export default function ServerScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const serverUrlOverride = useSettingsStore((s) => s.serverUrlOverride);
  const setServerUrlOverride = useSettingsStore((s) => s.setServerUrlOverride);
  const setServerStatus = useSessionStore((s) => s.setServerStatus);

  const [inputUrl, setInputUrl] = useState(serverUrlOverride || defaultBaseUrl());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    healthy: boolean;
    health?: HealthStatus;
    setup?: SetupStatus;
    error?: string;
  } | null>(null);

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
          <View style={{ width: 38 }} />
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

          {/* Server URL Input */}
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

          {/* Server Diagnostics & Status info */}
          {testResult?.setup && (
            <View style={[styles.statusCard, neo.raisedSm]}>
              <Text style={[typography.h3(lang), styles.statusCardTitle]}>
                Server Status & Features
              </Text>

              {/* Keys status */}
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>GROQ_API_KEY:</Text>
                <View
                  style={[
                    styles.tag,
                    testResult.setup.keys.GROQ_API_KEY === 'set'
                      ? styles.tagSuccess
                      : styles.tagWarn,
                  ]}
                >
                  <Text
                    style={[
                      styles.tagText,
                      testResult.setup.keys.GROQ_API_KEY === 'set'
                        ? { color: theme.primary }
                        : { color: theme.warning },
                    ]}
                  >
                    {testResult.setup.keys.GROQ_API_KEY === 'set' ? 'Configured' : 'Not Set (Degraded)'}
                  </Text>
                </View>
              </View>

              {/* Knowledge Base */}
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Knowledge Base:</Text>
                <View
                  style={[
                    styles.tag,
                    testResult.setup.kb.ready ? styles.tagSuccess : styles.tagWarn,
                  ]}
                >
                  <Text
                    style={[
                      styles.tagText,
                      testResult.setup.kb.ready
                        ? { color: theme.primary }
                        : { color: theme.warning },
                    ]}
                  >
                    {testResult.setup.kb.ready
                      ? `Ready (${testResult.setup.kb.constitution_rows ?? 395} rows)`
                      : 'Empty (Needs Bootstrap)'}
                  </Text>
                </View>
              </View>

              {/* Search Features */}
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Verified Search:</Text>
                <Text style={styles.infoVal}>
                  {testResult.setup.features.search_verified?.available ? 'Available' : 'Offline'}
                </Text>
              </View>

              {/* Server TTS */}
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Server Voices:</Text>
                <Text style={styles.infoVal}>
                  {testResult.setup.features.tts_server?.available
                    ? 'Active'
                    : 'Client TTS Fallback Active'}
                </Text>
              </View>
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
    marginBottom: 20,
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
  statusCard: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
    marginTop: 8,
  },
  statusCardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.ink,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.outline + '40',
  },
  infoKey: {
    fontSize: 14,
    color: theme.inkMuted,
    fontWeight: '600',
  },
  infoVal: {
    fontSize: 14,
    color: theme.ink,
    fontWeight: '600',
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.chip,
  },
  tagSuccess: {
    backgroundColor: theme.primaryTint,
  },
  tagWarn: {
    backgroundColor: '#FFFBEB',
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
