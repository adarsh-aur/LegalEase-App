import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Mic,
  Scale,
  Siren,
  ShieldCheck,
  ChevronRight,
  ArrowUp,
  Globe,
  Sparkles,
  Settings as SettingsIcon,
  Home as HomeIcon,
  ShoppingBag,
  Briefcase,
  AlertOctagon,
  Award,
} from 'lucide-react-native';
import { theme, thinkTheme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { Banner } from '@/ui/Banner';
import { EmergencySheet } from '@/ui/EmergencySheet';
import { useTranslation } from '@/i18n';
import { useSettingsStore, LANGUAGE_META } from '@/state/settings';
import { useSessionStore } from '@/state/session';

export default function HomeScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();
  const [emergencyVisible, setEmergencyVisible] = useState(false);
  const [askInput, setAskInput] = useState('');

  const initSettings = useSettingsStore((s) => s.initSettings);
  const serverStatus = useSessionStore((s) => s.serverStatus);
  const dismissedBanners = useSessionStore((s) => s.dismissedBanners);
  const dismissBanner = useSessionStore((s) => s.dismissBanner);
  const lawyerProfile = useSettingsStore((s) => s.lawyerProfile);

  useEffect(() => {
    initSettings();
  }, [initSettings]);

  const showKeyBanner =
    serverStatus?.keys?.GROQ_API_KEY === 'not_set' &&
    !dismissedBanners.includes('key_not_set');

  const showKbBanner =
    serverStatus?.kb?.ready === false &&
    !dismissedBanners.includes('kb_empty');

  const sampleQuestions = [
    {
      id: 'rental',
      label: t('home.sample.rental'),
      query: t('sample.q.rental'),
    },
    {
      id: 'traffic',
      label: t('home.sample.traffic'),
      query: t('sample.q.traffic'),
    },
    {
      id: 'consumer',
      label: t('home.sample.consumer'),
      query: t('sample.q.consumer'),
    },
    {
      id: 'arrest',
      label: 'Police & Arrest Rights',
      query: 'What are my legal rights if the police stop or detain me without an FIR?',
    },
  ];

  const handleAskSubmit = () => {
    const q = askInput.trim();
    if (q.length > 0) {
      router.push({
        pathname: '/help',
        params: { sampleText: q },
      });
    } else {
      router.push('/help');
    }
  };

  const handleSampleClick = (queryText: string, label: string) => {
    router.push({
      pathname: '/help',
      params: { sampleText: queryText, sampleLabel: label },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header (Think Company Style: Clean wordmark + red circular action button) */}
        <View style={styles.navHeader}>
          <View style={styles.brandGroup}>
            <Text style={styles.brandTitle}>LegalEase</Text>
            <View style={styles.legalBadge}>
              <Text style={styles.legalBadgeText}>AI · VERIFIED</Text>
            </View>
          </View>

          <View style={styles.navRightGroup}>
            {/* Language Selector Pill */}
            <TouchableOpacity
              onPress={() => router.push('/language')}
              style={styles.langPill}
              accessibilityRole="button"
              accessibilityLabel="Select language"
            >
              <Globe size={14} color={thinkTheme.textMuted} style={{ marginRight: 6 }} />
              <Text style={styles.langPillText}>
                {LANGUAGE_META[lang]?.name || 'English'} ▾
              </Text>
            </TouchableOpacity>

            {/* Settings link */}
            <TouchableOpacity
              onPress={() => router.push('/settings')}
              style={styles.settingsIconBtn}
              accessibilityRole="button"
              accessibilityLabel="Settings"
            >
              <SettingsIcon size={16} color={thinkTheme.textMuted} />
            </TouchableOpacity>

            {/* Red Circular Emergency Action Button (Matches ui1.png / ui2.png red circular trigger) */}
            <TouchableOpacity
              onPress={() => setEmergencyVisible(true)}
              style={styles.emergencyCircleBtn}
              accessibilityRole="button"
              accessibilityLabel="National Emergency and Legal Aid 112 / 15100"
            >
              <Siren size={18} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Status Banners */}
          {showKeyBanner && (
            <Banner
              tone="info"
              text={t('banner.key_not_set')}
              onDismiss={() => dismissBanner('key_not_set')}
            />
          )}

          {showKbBanner && (
            <Banner
              tone="warn"
              text={t('banner.kb_empty')}
              action={t('action.setup')}
              onAction={() => router.push('/settings/server')}
              onDismiss={() => dismissBanner('kb_empty')}
            />
          )}

          {/* Hero Section matching ui1.png / ui2.png */}
          <View style={styles.heroSection}>
            <Text style={styles.heroHeadingWhite}>
              We're the legal voice{'\n'}
              <Text style={styles.heroHeadingRed}>you want in the room.</Text>
            </Text>

            <Text style={styles.heroParagraph}>
              LegalEase is a team of verified constitutional datasets, statutory guidelines, and plain-language legal intelligence — built to work through the hard stuff, clarify your rights, and connect you with verified legal aid.
            </Text>

            <TouchableOpacity
              onPress={() => router.push('/help')}
              style={styles.heroAskPill}
              accessibilityRole="button"
              accessibilityLabel="Ask us anything"
            >
              <Sparkles size={14} color={thinkTheme.coralRed} style={{ marginRight: 8 }} />
              <Text style={styles.heroAskPillText}>Ask us anything in your language...</Text>
            </TouchableOpacity>
          </View>

          {/* Centerpiece "Ask LegalEase" Frosted Box (Matches "Ask Think" in ui1.png & ui2.png) */}
          <View style={styles.askThinkWrapper}>
            <Text style={styles.askThinkTitle}>Ask LegalEase</Text>

            <View style={styles.askThinkCard}>
              <View style={styles.questionsList}>
                {sampleQuestions.map((q) => (
                  <TouchableOpacity
                    key={q.id}
                    onPress={() => handleSampleClick(q.query, q.label)}
                    style={styles.questionPill}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={q.label}
                  >
                    <Text style={styles.questionPillText} numberOfLines={1}>
                      {q.query}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Bottom White Search Bar with Red Action Button (ui1.png / ui2.png input pill) */}
              <View style={styles.whiteInputPill}>
                <TextInput
                  value={askInput}
                  onChangeText={setAskInput}
                  placeholder="Ask us anything..."
                  placeholderTextColor="#64748B"
                  style={styles.inputTextInput}
                  onSubmitEditing={handleAskSubmit}
                  accessibilityLabel="Ask legal question"
                />
                <TouchableOpacity
                  onPress={handleAskSubmit}
                  style={styles.redActionBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Submit question"
                >
                  <ArrowUp size={20} color="#FFFFFF" strokeWidth={2.8} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* WHO ARE YOU? Workflow Section */}
          <View style={styles.sectionHeaderWrap}>
            <Text style={styles.sectionLabel}>
              {t('home.who').toUpperCase()}
            </Text>
          </View>

          {/* Role Card 1: Citizen ("I need help") */}
          <TouchableOpacity
            onPress={() => router.push('/help')}
            activeOpacity={0.85}
            style={styles.darkRoleCard}
            accessibilityRole="button"
            accessibilityLabel={`${t('home.help.title')}. ${t('home.help.body')}`}
          >
            <View style={[styles.roleIconTile, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
              <Mic size={24} color={thinkTheme.coralRed} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.roleHeaderRow}>
                <Text style={styles.darkRoleTitle}>
                  {t('home.help.title')}
                </Text>
                <ChevronRight size={18} color={thinkTheme.textMuted} />
              </View>
              <Text style={styles.darkRoleDesc}>
                {t('home.help.body')}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Role Card 2: Lawyer ("I am a Lawyer") */}
          <TouchableOpacity
            onPress={() => router.push('/lawyer')}
            activeOpacity={0.85}
            style={styles.darkRoleCard}
            accessibilityRole="button"
            accessibilityLabel={`${t('home.lawyer.title')}. ${t('home.lawyer.body')}`}
          >
            <View style={[styles.roleIconTile, { backgroundColor: 'rgba(13, 92, 88, 0.25)' }]}>
              <Scale size={24} color="#2DD4BF" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.roleHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.darkRoleTitle}>
                    {t('home.lawyer.title')}
                  </Text>
                  {lawyerProfile && (
                    <View style={styles.enrolledBadge}>
                      <Text style={styles.enrolledBadgeText}>Enrolled Advocate</Text>
                    </View>
                  )}
                </View>
                <ChevronRight size={18} color={thinkTheme.textMuted} />
              </View>
              <Text style={styles.darkRoleDesc}>
                {t('home.lawyer.body')}
              </Text>
            </View>
          </TouchableOpacity>

          {/* TRY A SAMPLE Chips Section (Preserves spec §1.2 & test compatibility) */}
          <View style={styles.sectionHeaderWrap}>
            <Text style={styles.sectionLabel}>
              {t('home.sample').toUpperCase()}
            </Text>
          </View>

          <View style={styles.sampleChipsRow}>
            {sampleQuestions.slice(0, 3).map((chip) => (
              <TouchableOpacity
                key={chip.id}
                onPress={() => handleSampleClick(chip.query, chip.label)}
                style={styles.sampleChipPill}
              >
                <Mic size={14} color={thinkTheme.coralRed} style={{ marginRight: 6 }} />
                <Text style={styles.sampleChipText}>{chip.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Emergency Strip (matches screenshot bottom) */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setEmergencyVisible(true)}
            style={styles.emergencyStrip}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('emergency.strip')}
          >
            <Siren size={18} color="#FF6B6B" strokeWidth={2.2} style={{ marginRight: 10 }} />
            <Text style={styles.emergencyStripText} numberOfLines={2}>
              {t('emergency.strip')}
            </Text>
          </TouchableOpacity>

          {/* Footer Disclaimer with shield-check icon */}
          <View style={styles.footerWrap}>
            <ShieldCheck size={16} color={thinkTheme.coralRed} strokeWidth={2} style={{ marginRight: 6 }} />
            <Text style={styles.footerText}>
              {t('disclaimer.footer')}
            </Text>
          </View>
        </ScrollView>

        {/* Emergency Sheet Modal */}
        <EmergencySheet
          visible={emergencyVisible}
          onClose={() => setEmergencyVisible(false)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: thinkTheme.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: thinkTheme.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  legalBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.20)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  legalBadgeText: {
    color: '#FF6B6B',
    fontSize: 9,
    fontWeight: '800',
  },
  navRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  langPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  settingsIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  emergencyCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: thinkTheme.coralRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSection: {
    paddingVertical: 28,
  },
  heroHeadingWhite: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 40,
    letterSpacing: -1,
    marginBottom: 14,
  },
  heroHeadingRed: {
    color: thinkTheme.coralRed,
  },
  heroParagraph: {
    fontSize: 15,
    color: thinkTheme.textMuted,
    lineHeight: 23,
    marginBottom: 20,
  },
  heroAskPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  heroAskPillText: {
    color: thinkTheme.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  askThinkWrapper: {
    position: 'relative',
    marginVertical: 16,
    alignItems: 'center',
  },
  askThinkTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: thinkTheme.vibrantRed,
    letterSpacing: -1.5,
    marginBottom: -18,
    zIndex: 1,
  },
  askThinkCard: {
    width: '100%',
    backgroundColor: 'rgba(13, 21, 38, 0.90)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    padding: 20,
    paddingTop: 32,
    zIndex: 2,
    boxShadow: [
      { offsetX: 0, offsetY: 12, blurRadius: 40, color: 'rgba(0, 0, 0, 0.65)' },
      { offsetX: 0, offsetY: 0, blurRadius: 32, color: 'rgba(239, 68, 68, 0.18)' },
    ],
  },
  questionsList: {
    gap: 10,
    marginBottom: 20,
  },
  questionPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  questionPillText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '500',
  },
  whiteInputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 6,
  },
  inputTextInput: {
    flex: 1,
    color: '#060B14',
    fontSize: 14,
    fontWeight: '500',
    padding: 0,
  },
  redActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: thinkTheme.vibrantRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderWrap: {
    marginTop: 24,
    marginBottom: 10,
  },
  sectionLabel: {
    color: thinkTheme.coralRed,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  darkRoleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(13, 21, 38, 0.70)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    padding: 16,
    marginBottom: 12,
  },
  roleIconTile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  roleHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  darkRoleTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  darkRoleDesc: {
    fontSize: 13,
    color: thinkTheme.textMuted,
    lineHeight: 18,
  },
  enrolledBadge: {
    backgroundColor: 'rgba(45, 212, 191, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  enrolledBadgeText: {
    color: '#2DD4BF',
    fontSize: 10,
    fontWeight: '700',
  },
  sampleChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sampleChipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    marginBottom: 6,
  },
  sampleChipText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  emergencyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 18, 22, 0.85)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 20,
    marginBottom: 14,
  },
  emergencyStripText: {
    flex: 1,
    color: '#FFA3A3',
    fontWeight: '700',
    fontSize: 12,
    lineHeight: 18,
  },
  footerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  footerText: {
    color: thinkTheme.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
});
