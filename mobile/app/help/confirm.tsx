import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, RotateCcw, Check, X, AlertTriangle } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore, LANGUAGE_META, SupportedLang } from '@/state/settings';
import { useSessionStore } from '@/state/session';
import { analyzeIssue } from '@/api/endpoints';

export default function ConfirmScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const currentAnalysis = useSessionStore((s) => s.currentAnalysis);
  const setCurrentAnalysis = useSessionStore((s) => s.setCurrentAnalysis);
  const userId = useSettingsStore((s) => s.userId);
  const consentToStore = useSettingsStore((s) => s.consentToStore);

  const initialTranscript =
    (currentAnalysis as any)?.transcript || '';
  const detectedLang =
    ((currentAnalysis as any)?.detected_language as SupportedLang) || 'en';
  const transcriptId = (currentAnalysis as any)?.transcript_id;

  const [editableTranscript, setEditableTranscript] = useState(initialTranscript);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdited = editableTranscript.trim() !== initialTranscript.trim();
  const langMeta = LANGUAGE_META[detectedLang] || LANGUAGE_META.en;

  const handleContinue = async () => {
    setLoading(true);
    setError(null);

    try {
      // If user edited text, send text; otherwise send transcript_id
      const payload: any = {
        user_id: userId,
        input_lang: 'auto',
        output_lang: 'same',
        consent_to_store: consentToStore,
      };

      if (isEdited || !transcriptId) {
        payload.text = editableTranscript.trim();
      } else {
        payload.transcript_id = transcriptId;
      }

      const res = await analyzeIssue(payload);
      setCurrentAnalysis(res);
      router.replace('/help/result');
    } catch (err: any) {
      setError(err.message || 'Error analyzing confirmed question.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecordAgain = () => {
    router.replace('/help');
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
          <Text style={[typography.h2(lang), styles.title]}>Confirm Speech</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Language Detected Pill */}
          <View style={styles.detectedWrap}>
            <Text style={styles.flag}>{langMeta.flag}</Text>
            <Text style={[typography.caption(detectedLang), styles.detectedText]}>
              Detected Language: <Text style={{ fontWeight: '700' }}>{langMeta.nativeName} ({langMeta.name})</Text>
            </Text>
          </View>

          {/* Question: Is this what you said? */}
          <Text style={[typography.h2(detectedLang), styles.question]}>
            {t('help.confirm.q')}
          </Text>

          <Text style={[typography.caption(lang), styles.subPrompt]}>
            Accuracy is critical for legal citations. You can edit any misheard words below before proceeding.
          </Text>

          {error && <Banner tone="danger" text={error} />}

          {/* Editable Transcript Input */}
          <View style={styles.inputContainer}>
            <NeoInput
              value={editableTranscript}
              onChangeText={setEditableTranscript}
              multiline={true}
              placeholder="Your speech transcript..."
              accessibilityLabel="Edit transcript if misheard"
            />
          </View>

          {/* Actions */}
          <View style={styles.actionButtons}>
            <NeoButton
              label={t('action.confirm')}
              icon={Check}
              tone="primary"
              loading={loading}
              onPress={handleContinue}
              style={styles.btn}
            />

            <NeoButton
              label={t('action.record_again')}
              icon={RotateCcw}
              tone="neutral"
              onPress={handleRecordAgain}
              style={styles.btn}
            />

            <NeoButton
              label={t('action.cancel')}
              icon={X}
              tone="danger"
              onPress={() => router.replace('/')}
              style={styles.btn}
            />
          </View>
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
    marginBottom: 12,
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
  detectedWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: theme.radius.chip,
    backgroundColor: theme.primaryTint,
    alignSelf: 'flex-start',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.primary,
  },
  flag: {
    fontSize: 18,
    marginRight: 8,
  },
  detectedText: {
    color: theme.primary,
    fontSize: 13,
  },
  question: {
    color: theme.ink,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
  },
  subPrompt: {
    color: theme.inkMuted,
    lineHeight: 20,
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 24,
  },
  actionButtons: {
    gap: 12,
  },
  btn: {
    minHeight: 52,
  },
});
