import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, Globe, Check, Sparkles } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoButton } from '@/ui/NeoButton';
import { useSettingsStore, SupportedLang, LANGUAGE_META } from '@/state/settings';
import { useTranslation } from '@/i18n';
import { updateUserPreferences } from '@/api/endpoints';

export default function OnboardingScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const currentLang = useSettingsStore((s) => s.uiLang);
  const setUiLang = useSettingsStore((s) => s.setUiLang);
  const consentToStore = useSettingsStore((s) => s.consentToStore);
  const setConsentToStore = useSettingsStore((s) => s.setConsentToStore);
  const setOnboardingDone = useSettingsStore((s) => s.setOnboardingDone);
  const userId = useSettingsStore((s) => s.userId);

  const [consent, setConsent] = useState(consentToStore);
  const [selectedLang, setSelectedLang] = useState<SupportedLang>(currentLang);
  const [submitting, setSubmitting] = useState(false);

  const languages: SupportedLang[] = ['en', 'hi', 'bn', 'mr', 'kn', 'ml'];

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      await setUiLang(selectedLang);
      await setConsentToStore(consent);
      await setOnboardingDone(true);

      // Save to server if reachable
      if (userId) {
        updateUserPreferences(userId, {
          consent_to_store: consent,
          default_lang: selectedLang,
        }).catch(() => {});
      }
    } finally {
      setSubmitting(false);
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.iconTile, neo.primaryRaised]}>
              <Sparkles size={28} color={theme.white} />
            </View>
            <Text style={[typography.title(selectedLang), styles.title]}>
              Welcome to LegalEase
            </Text>
            <Text style={[typography.body(selectedLang), styles.subtitle]}>
              Voice-first, verified legal information in 6 Indian languages.
            </Text>
          </View>

          {/* Step 1: Language selection */}
          <View style={styles.section}>
            <Text style={[typography.sectionLabel(selectedLang), styles.sectionTitle]}>
              1. CHOOSE YOUR LANGUAGE
            </Text>
            <View style={styles.langGrid}>
              {languages.map((l) => {
                const isSel = l === selectedLang;
                const meta = LANGUAGE_META[l];
                return (
                  <TouchableOpacity
                    key={l}
                    onPress={() => setSelectedLang(l)}
                    style={[
                      styles.langBtn,
                      isSel ? [styles.langBtnSelected, neo.pressed] : neo.raisedSm,
                    ]}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSel }}
                  >
                    <Text style={styles.flag}>{meta.flag}</Text>
                    <Text
                      style={[
                        typography.bodyStrong(l),
                        styles.langText,
                        isSel && { color: theme.primary },
                      ]}
                    >
                      {meta.nativeName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Step 2: Privacy Opt-in */}
          <View style={[styles.privacyCard, neo.raisedSm]}>
            <View style={styles.privacyHeader}>
              <ShieldCheck size={22} color={theme.primary} style={{ marginRight: 8 }} />
              <Text style={[typography.h3(selectedLang), styles.privacyTitle]}>
                Privacy & Data
              </Text>
            </View>

            <Text style={[typography.body(selectedLang), styles.privacyDesc]}>
              Save a short English summary of my questions to improve the service. No personal
              identifiers are kept. I can delete it any time in Settings.
            </Text>

            <View style={styles.switchRow}>
              <Text style={[typography.bodyStrong(selectedLang), styles.switchLabel]}>
                Save English summaries (opt-in)
              </Text>
              <Switch
                value={consent}
                onValueChange={setConsent}
                trackColor={{ false: theme.outline, true: theme.primary }}
                thumbColor={theme.white}
              />
            </View>
          </View>
        </ScrollView>

        {/* Bottom continue button */}
        <View style={styles.bottomBar}>
          <NeoButton
            label="Get Started"
            tone="primary"
            loading={submitting}
            onPress={handleFinish}
          />
        </View>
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
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.xl,
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    marginVertical: 24,
    textAlign: 'center',
  },
  iconTile: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    color: theme.inkMuted,
    lineHeight: 22,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  langBtn: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    backgroundColor: theme.bg,
    borderWidth: 1,
    borderColor: theme.outline,
    minHeight: 56,
  },
  langBtnSelected: {
    backgroundColor: theme.primaryTint,
    borderColor: theme.primary,
  },
  flag: {
    fontSize: 20,
    marginRight: 10,
  },
  langText: {
    fontSize: 16,
    color: theme.ink,
  },
  privacyCard: {
    padding: 20,
    borderRadius: 22,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  privacyTitle: {
    fontSize: 17,
    color: theme.ink,
  },
  privacyDesc: {
    fontSize: 14,
    color: theme.inkMuted,
    lineHeight: 20,
    marginBottom: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.outline + '40',
  },
  switchLabel: {
    fontSize: 15,
    color: theme.ink,
    flex: 1,
    marginRight: 12,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: theme.bg,
    borderTopWidth: 1,
    borderTopColor: theme.outline + '40',
  },
});
