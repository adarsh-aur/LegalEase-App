import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { NeoButton } from '@/ui/NeoButton';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore } from '@/state/session';
import { updateUserPreferences, deleteUserData } from '@/api/endpoints';

export default function PrivacyScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const userId = useSettingsStore((s) => s.userId);
  const consentToStore = useSettingsStore((s) => s.consentToStore);
  const storeOriginalText = useSettingsStore((s) => s.storeOriginalText);
  const setConsentToStore = useSettingsStore((s) => s.setConsentToStore);
  const setStoreOriginalText = useSettingsStore((s) => s.setStoreOriginalText);
  const resetUser = useSettingsStore((s) => s.resetUser);

  const clearHistory = useSessionStore((s) => s.clearHistory);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteResult, setDeleteResult] = useState<{
    metadata_records_deleted: number;
    analyses_deleted: number;
    audio_files_deleted: number;
  } | null>(null);

  const handleConsentToggle = useCallback(async (val: boolean) => {
    await setConsentToStore(val);
    try {
      await updateUserPreferences(userId, { consent_to_store: val });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to sync preference.');
    }
  }, [userId, setConsentToStore]);

  const handleStoreOriginalToggle = useCallback(async (val: boolean) => {
    await setStoreOriginalText(val);
    try {
      await updateUserPreferences(userId, { store_original_text: val });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to sync preference.');
    }
  }, [userId, setStoreOriginalText]);

  const handleDeleteAllData = useCallback(() => {
    Alert.alert(
      'Delete All My Data',
      'This will permanently delete all your stored questions, analyses, and audio files from the server. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            setErrorMsg(null);
            try {
              const result = await deleteUserData(userId);
              // Reset local state
              clearHistory();
              const newUid = await resetUser();
              setDeleteResult({
                metadata_records_deleted: result.metadata_records_deleted,
                analyses_deleted: result.analyses_deleted,
                audio_files_deleted: result.audio_files_deleted,
              });
            } catch (err: any) {
              setErrorMsg(err.message || 'Failed to delete data. Please try again.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  }, [userId, clearHistory, resetUser]);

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
          <Text style={[typography.h2(lang), styles.title]}>Privacy & Data</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {errorMsg && <Banner tone="danger" text={errorMsg} onDismiss={() => setErrorMsg(null)} />}

          {deleteResult && (
            <Banner
              tone="success"
              text={`Data deleted: ${deleteResult.analyses_deleted} analyses, ${deleteResult.metadata_records_deleted} metadata records, ${deleteResult.audio_files_deleted} audio files. A new anonymous ID has been assigned.`}
            />
          )}

          <NeoCard style={styles.card}>
            <Text style={[typography.sectionLabel(lang), styles.cardTitle]}>Data Storage</Text>

            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body(lang), { color: theme.ink }]}>
                  Store My Questions
                </Text>
                <Text style={[typography.caption(lang), { color: theme.inkMuted }]}>
                  Allow the server to store your questions to improve future responses.
                </Text>
              </View>
              <Switch
                value={consentToStore}
                onValueChange={handleConsentToggle}
                trackColor={{ false: theme.outline, true: theme.primary }}
                thumbColor={theme.white}
                accessibilityLabel="Toggle store questions consent"
              />
            </View>

            <View style={[styles.toggleRow, { marginTop: 20 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body(lang), { color: theme.ink }]}>
                  Store Original Text
                </Text>
                <Text style={[typography.caption(lang), { color: theme.inkMuted }]}>
                  Keep original text of your query. Requires Store My Questions.
                </Text>
              </View>
              <Switch
                value={storeOriginalText && consentToStore}
                onValueChange={handleStoreOriginalToggle}
                disabled={!consentToStore}
                trackColor={{ false: theme.outline, true: theme.primary }}
                thumbColor={theme.white}
                accessibilityLabel="Toggle store original text"
              />
            </View>
          </NeoCard>

          <NeoCard style={styles.card}>
            <Text style={[typography.sectionLabel(lang), styles.cardTitle]}>Your Identity</Text>
            <Text style={[typography.caption(lang), { color: theme.inkMuted, marginBottom: 8 }]}>
              LegalEase uses a randomly generated anonymous ID. No name, email, or phone number is ever collected.
            </Text>
            <Text
              style={[typography.caption('en'), { color: theme.inkMuted, fontFamily: 'monospace' }]}
              selectable={true}
            >
              ID: {userId}
            </Text>
          </NeoCard>

          <NeoCard style={[styles.card, styles.dangerCard]}>
            <Text style={[typography.sectionLabel(lang), { color: theme.danger, marginBottom: 8 }]}>
              Delete All My Data
            </Text>
            <Text style={[typography.caption(lang), { color: theme.inkMuted, marginBottom: 16 }]}>
              Permanently removes all your stored questions, analyses, and recordings from our servers. A new anonymous ID will be assigned.
            </Text>
            <NeoButton
              label="Delete All My Data"
              icon={Trash2}
              tone="danger"
              loading={deleting}
              onPress={handleDeleteAllData}
            />
          </NeoCard>

          <Text style={[typography.caption(lang), styles.disclaimerText]}>
            LegalEase never collects personal identifiers. All data is associated only with your anonymous device ID and can be fully deleted on request.
          </Text>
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
    width: 38, height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.bg,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  title: { color: theme.ink },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  card: { marginBottom: 14, padding: theme.spacing.lg },
  cardTitle: { color: theme.ink, marginBottom: 12 },
  dangerCard: { borderWidth: 1, borderColor: theme.danger + '44' },
  toggleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  disclaimerText: {
    color: theme.inkMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 8,
  },
});
