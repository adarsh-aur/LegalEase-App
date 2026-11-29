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
  Check,
  Mic,
  FolderOpen,
  ArrowRight,
  Sparkles,
} from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoButton } from '@/ui/NeoButton';
import { NeoCard } from '@/ui/NeoCard';
import { LegalEaseLogo } from '@/ui/LegalEaseLogo';
import { LegalBackground } from '@/ui/LegalBackground';
import { ThemeToggle } from '@/ui/ThemeToggle';
import { useSettingsStore, SupportedLang, LANGUAGE_META } from '@/state/settings';
import { useTranslation } from '@/i18n';
import { updateUserPreferences } from '@/api/endpoints';
import { requestMicPermissions } from '@/audio/recorder';
import { soundEffects } from '@/audio/sounds';

export default function LandingOnboardingScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();

  const currentLang = useSettingsStore((s) => s.uiLang);
  const setUiLang = useSettingsStore((s) => s.setUiLang);
  const consentToStore = useSettingsStore((s) => s.consentToStore);
  const onboardingDone = useSettingsStore((s) => s.onboardingDone);
  const setOnboardingDone = useSettingsStore((s) => s.setOnboardingDone);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const userId = useSettingsStore((s) => s.userId);

  const isDark = themeMode === 'dark';

  const [selectedLang, setSelectedLang] = useState<SupportedLang>(currentLang);
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const [fileGranted, setFileGranted] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const languages: SupportedLang[] = ['en', 'hi', 'bn', 'mr', 'kn', 'ml'];

  const handleSelectLang = (l: SupportedLang) => {
    soundEffects.play('click');
    setSelectedLang(l);
    setUiLang(l);
  };

  const handleRequestMic = async () => {
    soundEffects.play('click');
    try {
      const granted = await requestMicPermissions();
      setMicGranted(granted);
      if (granted) {
        soundEffects.play('success');
      } else if (Platform.OS !== 'web') {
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
    soundEffects.play('click');
    setFileGranted(true);
    soundEffects.play('success');
  };

  const handleProceed = async () => {
    soundEffects.play('click');
    setSubmitting(true);
    try {
      await setUiLang(selectedLang);
      if (!onboardingDone) {
        await setOnboardingDone(true);
      }

      // Sync to server if available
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
    <SafeAreaView style={[styles.safeArea, isDark && { backgroundColor: '#0B0F17' }]}>
      <LegalBackground>
        <View style={styles.container}>
          {/* Top theme toggle bar */}
          <View style={styles.topBar}>
            <View />
            <ThemeToggle />
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Unique Authoritative Brand Logo and App Identity */}
            <View style={styles.header}>
              <View style={styles.logoWrapper}>
                <LegalEaseLogo size={84} variant={isDark ? 'dark' : 'brand'} />
              </View>

              <Text style={[typography.title(selectedLang), styles.brandTitle, isDark && { color: '#F8FAFC' }]}>
                LegalEase
              </Text>

              {/* Motto Card */}
              <View style={[styles.mottoCard, isDark && styles.mottoCardDark]}>
                <Text style={styles.mottoQuote}>“</Text>
                <Text style={[typography.body(selectedLang), styles.mottoText, isDark && { color: '#2DD4BF' }]}>
                  Raising our voices to make India's justice system easier to understand and navigate.
                </Text>
              </View>

              <View style={[styles.badgePill, isDark && styles.badgePillDark]}>
                <Sparkles size={12} color={isDark ? '#2DD4BF' : theme.primary} style={{ marginRight: 4 }} />
                <Text style={[styles.badgeText, isDark && { color: '#2DD4BF' }]}>
                  Voice-First · 6 Languages · Verified Citations
                </Text>
              </View>
            </View>

            {/* If first time (or onboarding not yet configured), show full permission & language selector */}
            {!onboardingDone ? (
              <>
                {/* Step 1: Choose Language */}
                <View style={styles.section}>
                  <Text style={[typography.sectionLabel(selectedLang), styles.sectionTitle, isDark && { color: '#2DD4BF' }]}>
                    1. CHOOSE YOUR PREFERRED LANGUAGE
                  </Text>
                  <View style={styles.langGrid}>
                    {languages.map((l) => {
                      const isSel = l === selectedLang;
                      const meta = LANGUAGE_META[l];
                      return (
                        <TouchableOpacity
                          key={l}
                          onPress={() => handleSelectLang(l)}
                          style={[
                            styles.langBtn,
                            isDark && styles.langBtnDark,
                            isSel ? [styles.langBtnSelected, isDark && styles.langBtnSelectedDark] : neo.raisedSm,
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
                                isDark && { color: '#F8FAFC' },
                                isSel && { color: isDark ? '#2DD4BF' : theme.primary },
                              ]}
                            >
                              {meta.nativeName}
                            </Text>
                            <Text style={[styles.langSub, isDark && { color: '#94A3B8' }]}>{meta.name}</Text>
                          </View>
                          {isSel && <Check size={18} color={isDark ? '#2DD4BF' : theme.primary} strokeWidth={2.5} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Step 2: Permissions */}
                <View style={styles.section}>
                  <Text style={[typography.sectionLabel(selectedLang), styles.sectionTitle, isDark && { color: '#2DD4BF' }]}>
                    2. ESSENTIAL ACCESS PERMISSIONS
                  </Text>

                  {/* Mic Permission */}
                  <NeoCard style={[styles.permCard, isDark && styles.cardDark]}>
                    <View style={styles.permRow}>
                      <View style={[styles.permIconTile, isDark && styles.permIconTileDark, micGranted ? styles.permIconGranted : {}]}>
                        <Mic size={22} color={micGranted ? (isDark ? '#2DD4BF' : theme.primary) : (isDark ? '#F8FAFC' : theme.ink)} />
                      </View>
                      <View style={{ flex: 1, paddingHorizontal: 10 }}>
                        <Text style={[typography.bodyStrong(selectedLang), styles.permTitle, isDark && { color: '#F8FAFC' }]}>
                          Microphone Permission
                        </Text>
                        <Text style={[typography.caption(selectedLang), styles.permDesc, isDark && { color: '#94A3B8' }]}>
                          Speak questions in your language hands-free without typing.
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

                  {/* Document Permission */}
                  <NeoCard style={[styles.permCard, isDark && styles.cardDark, { marginTop: 10 }]}>
                    <View style={styles.permRow}>
                      <View style={[styles.permIconTile, isDark && styles.permIconTileDark, fileGranted ? styles.permIconGranted : {}]}>
                        <FolderOpen size={22} color={fileGranted ? (isDark ? '#2DD4BF' : theme.primary) : (isDark ? '#F8FAFC' : theme.ink)} />
                      </View>
                      <View style={{ flex: 1, paddingHorizontal: 10 }}>
                        <Text style={[typography.bodyStrong(selectedLang), styles.permTitle, isDark && { color: '#F8FAFC' }]}>
                          File & Receipt Access
                        </Text>
                        <Text style={[typography.caption(selectedLang), styles.permDesc, isDark && { color: '#94A3B8' }]}>
                          Download verified legal receipts and export court briefs.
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
              </>
            ) : (
              /* Returning Citizen / Landing View: Clean, dignified gateway */
              <View style={styles.returnSection}>
                <NeoCard style={[styles.welcomeCard, isDark && styles.cardDark]}>
                  <Text style={[typography.bodyStrong(selectedLang), styles.welcomeCardTitle, isDark && { color: '#F8FAFC' }]}>
                    Ready to Assist You
                  </Text>
                  <Text style={[typography.body(selectedLang), styles.welcomeCardBody, isDark && { color: '#94A3B8' }]}>
                    Your voice-first legal guardian is prepared. Speak your legal matter in {LANGUAGE_META[selectedLang]?.nativeName || 'your language'} or access verified legal precedents.
                  </Text>
                  <View style={styles.quickLangRow}>
                    <Text style={[typography.caption(selectedLang), { color: isDark ? '#94A3B8' : theme.inkMuted }]}>
                      Current language: <Text style={{ fontWeight: '700', color: isDark ? '#2DD4BF' : theme.primary }}>{LANGUAGE_META[selectedLang]?.nativeName}</Text>
                    </Text>
                  </View>
                </NeoCard>
              </View>
            )}

            {/* Privacy Guarantee Footer */}
            <View style={styles.privacyNote}>
              <ShieldCheck size={16} color={isDark ? '#2DD4BF' : theme.primary} style={{ marginRight: 6 }} />
              <Text style={[styles.privacyNoteText, isDark && { color: '#94A3B8' }]}>
                Zero-hallucination guarantee. Grounded in the Constitution of India and Supreme Court judgments.
              </Text>
            </View>
          </ScrollView>

          {/* Persistent Action Bar */}
          <View style={[styles.bottomBar, isDark && styles.bottomBarDark]}>
            <NeoButton
              label={onboardingDone ? 'Continue to LegalEase' : 'Get Started with LegalEase'}
              tone="primary"
              loading={submitting}
              onPress={handleProceed}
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
    backgroundColor: '#F8FAFC',
  },
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.xl,
    paddingTop: 6,
    paddingBottom: 110,
  },
  header: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  logoWrapper: {
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 32,
    textAlign: 'center',
    color: theme.ink,
    letterSpacing: -0.8,
    fontWeight: '800',
    marginBottom: 8,
  },
  mottoCard: {
    backgroundColor: theme.white,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: theme.outline,
    marginVertical: 6,
    position: 'relative',
    alignItems: 'center',
  },
  mottoCardDark: {
    backgroundColor: '#161F30',
    borderColor: '#334155',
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
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: theme.primaryTint,
  },
  badgePillDark: {
    backgroundColor: '#134E4A',
  },
  badgeText: {
    fontSize: 11,
    color: theme.primary,
    fontWeight: '700',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    marginBottom: 10,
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
    minHeight: 54,
  },
  langBtnDark: {
    backgroundColor: '#161F30',
    borderColor: '#334155',
  },
  langBtnSelected: {
    backgroundColor: theme.primaryTint,
    borderColor: theme.primary,
  },
  langBtnSelectedDark: {
    backgroundColor: '#134E4A',
    borderColor: '#2DD4BF',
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
  cardDark: {
    backgroundColor: '#161F30',
    borderColor: '#334155',
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  permIconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#EDF7F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permIconTileDark: {
    backgroundColor: '#1E293B',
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
  returnSection: {
    marginVertical: 12,
  },
  welcomeCard: {
    padding: 18,
    backgroundColor: theme.white,
    borderRadius: 20,
  },
  welcomeCardTitle: {
    fontSize: 16,
    color: theme.ink,
    marginBottom: 6,
  },
  welcomeCardBody: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.inkMuted,
    marginBottom: 10,
  },
  quickLangRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.outline + '40',
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 8,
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
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: theme.outline + '40',
  },
  bottomBarDark: {
    backgroundColor: '#0B0F17',
    borderTopColor: '#334155',
  },
});
