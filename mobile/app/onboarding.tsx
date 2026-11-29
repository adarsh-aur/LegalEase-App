import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ShieldCheck,
  Globe,
  Check,
  Scale,
  Mic,
  FolderOpen,
  ChevronRight,
  Info,
} from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoButton } from '@/ui/NeoButton';
import { NeoCard } from '@/ui/NeoCard';
import { LegalBackground } from '@/ui/LegalBackground';
import { useSettingsStore, SupportedLang, LANGUAGE_META } from '@/state/settings';
import { useTranslation } from '@/i18n';
import { updateUserPreferences } from '@/api/endpoints';
import { requestMicPermissions } from '@/audio/recorder';

export default function OnboardingScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const currentLang = useSettingsStore((s) => s.uiLang);
  const setUiLang = useSettingsStore((s) => s.setUiLang);
  const consentToStore = useSettingsStore((s) => s.consentToStore);
  const setConsentToStore = useSettingsStore((s) => s.setConsentToStore);
  const setOnboardingDone = useSettingsStore((s) => s.setOnboardingDone);
  const userId = useSettingsStore((s) => s.userId);

  const [selectedLang, setSelectedLang] = useState<SupportedLang>(currentLang);
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const [fileGranted, setFileGranted] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const languages: SupportedLang[] = ['en', 'hi', 'bn', 'mr', 'kn', 'ml'];

  const handleRequestMic = async () => {
    try {
      const granted = await requestMicPermissions();
      setMicGranted(granted);
      if (!granted && Platform.OS !== 'web') {
        Alert.alert(
          'Microphone Permission',
          'LegalEase is a voice-first app. Microphone access is required to speak your legal questions.'
        );
      }
    } catch {
      setMicGranted(false);
    }
  };

  const handleRequestFile = async () => {
    // In React Native / Expo Web & Mobile, File permissions for document picking / saving
    setFileGranted(true);
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      await setUiLang(selectedLang);
      await setConsentToStore(consentToStore);
      await setOnboardingDone(true);

      // Save to server if reachable
      if (userId) {
        updateUserPreferences(userId, {
          consent_to_store: consentToStore,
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
      <LegalBackground>
        <View style={styles.container}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Logo and App Motto */}
            <View style={styles.header}>
              <View style={[styles.iconTile, neo.raised]}>
                <Scale size={34} color={theme.primary} strokeWidth={2.2} />
              </View>

              <Text style={[typography.title(selectedLang), styles.title]}>
                Welcome to LegalEase
              </Text>

              <View style={styles.mottoCard}>
                <Text style={styles.mottoQuote}>“</Text>
                <Text style={[typography.body(selectedLang), styles.mottoText]}>
                  Raising our voices to make India's justice system easier to understand and navigate.
                </Text>
              </View>

              <View style={styles.badgePill}>
                <Text style={styles.badgeText}>6 Languages · Verified Legal Citations · Free Access</Text>
              </View>
            </View>

            {/* Step 1: Choose Language */}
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
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            typography.bodyStrong(l),
                            styles.langText,
                            isSel && { color: theme.primary },
                          ]}
                        >
                          {meta.nativeName}
                        </Text>
                        <Text style={styles.langSub}>{meta.name}</Text>
                      </View>
                      {isSel && <Check size={18} color={theme.primary} strokeWidth={2.5} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Step 2: Grant Permissions (Mic & Files) */}
            <View style={styles.section}>
              <Text style={[typography.sectionLabel(selectedLang), styles.sectionTitle]}>
                2. ESSENTIAL APP PERMISSIONS
              </Text>
              
              {/* Mic Permission */}
              <NeoCard style={styles.permCard}>
                <View style={styles.permRow}>
                  <View style={[styles.permIconTile, micGranted ? styles.permIconGranted : {}]}>
                    <Mic size={22} color={micGranted ? theme.primary : theme.ink} />
                  </View>
                  <View style={{ flex: 1, paddingHorizontal: 10 }}>
                    <Text style={[typography.bodyStrong(selectedLang), styles.permTitle]}>
                      Microphone Permission
                    </Text>
                    <Text style={[typography.caption(selectedLang), styles.permDesc]}>
                      Required to ask legal questions hands-free and record voice notes in your language.
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={handleRequestMic}
                    style={[
                      styles.grantBtn,
                      micGranted ? styles.grantBtnDone : styles.grantBtnPending,
                    ]}
                  >
                    <Text style={[styles.grantBtnText, micGranted ? styles.grantBtnDoneText : {}]}>
                      {micGranted ? 'Allowed' : 'Allow'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </NeoCard>

              {/* File / Storage Permission */}
              <NeoCard style={[styles.permCard, { marginTop: 10 }]}>
                <View style={styles.permRow}>
                  <View style={[styles.permIconTile, fileGranted ? styles.permIconGranted : {}]}>
                    <FolderOpen size={22} color={fileGranted ? theme.primary : theme.ink} />
                  </View>
                  <View style={{ flex: 1, paddingHorizontal: 10 }}>
                    <Text style={[typography.bodyStrong(selectedLang), styles.permTitle]}>
                      File & Document Permission
                    </Text>
                    <Text style={[typography.caption(selectedLang), styles.permDesc]}>
                      Required to save legal receipts, download brief PDFs, and upload documents.
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={handleRequestFile}
                    style={[
                      styles.grantBtn,
                      fileGranted ? styles.grantBtnDone : styles.grantBtnPending,
                    ]}
                  >
                    <Text style={[styles.grantBtnText, fileGranted ? styles.grantBtnDoneText : {}]}>
                      {fileGranted ? 'Allowed' : 'Allow'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </NeoCard>
            </View>

            {/* Privacy Assurance */}
            <View style={styles.privacyNote}>
              <ShieldCheck size={16} color={theme.primary} style={{ marginRight: 6 }} />
              <Text style={styles.privacyNoteText}>
                No personal data or audio is sold. Your inquiries are strictly grounded in verified laws.
              </Text>
            </View>
          </ScrollView>

          {/* Bottom Bar */}
          <View style={styles.bottomBar}>
            <NeoButton
              label="Enter LegalEase"
              tone="primary"
              loading={submitting}
              onPress={handleFinish}
            />
          </View>
        </View>
      </LegalBackground>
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
    paddingBottom: 110,
  },
  header: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 24,
  },
  iconTile: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 26,
    textAlign: 'center',
    color: theme.ink,
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  mottoCard: {
    backgroundColor: theme.white,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.outline,
    marginVertical: 8,
    position: 'relative',
    alignItems: 'center',
  },
  mottoQuote: {
    position: 'absolute',
    top: -6,
    left: 8,
    fontSize: 28,
    color: theme.primary,
    opacity: 0.3,
    fontWeight: '900',
  },
  mottoText: {
    textAlign: 'center',
    color: theme.primary,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
    fontStyle: 'italic',
  },
  badgePill: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: theme.primaryTint,
  },
  badgeText: {
    fontSize: 11,
    color: theme.primary,
    fontWeight: '700',
  },
  section: {
    marginBottom: 22,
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
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 18,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
    minHeight: 56,
  },
  langBtnSelected: {
    backgroundColor: theme.primaryTint,
    borderColor: theme.primary,
  },
  flag: {
    fontSize: 22,
    marginRight: 10,
  },
  langText: {
    fontSize: 15,
    color: theme.ink,
  },
  langSub: {
    fontSize: 11,
    color: theme.inkMuted,
  },
  permCard: {
    padding: 14,
    backgroundColor: theme.white,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  permIconTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permIconGranted: {
    backgroundColor: theme.primaryTint,
  },
  permTitle: {
    fontSize: 14,
    color: theme.ink,
    marginBottom: 2,
  },
  permDesc: {
    fontSize: 11,
    color: theme.inkMuted,
    lineHeight: 15,
  },
  grantBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  grantBtnPending: {
    backgroundColor: theme.primary,
  },
  grantBtnDone: {
    backgroundColor: theme.primaryTint,
    borderWidth: 1,
    borderColor: theme.primary,
  },
  grantBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.white,
  },
  grantBtnDoneText: {
    color: theme.primary,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 4,
  },
  privacyNoteText: {
    flex: 1,
    fontSize: 11,
    color: theme.inkMuted,
    lineHeight: 16,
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
