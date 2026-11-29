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
  Mic,
  Scale,
  Siren,
  ShieldCheck,
  ChevronRight,
  BookOpen,
  Home as HomeIcon,
  ShoppingBag,
  Briefcase,
  AlertOctagon,
  Award,
  Sparkles,
  Lock,
  ExternalLink,
} from 'lucide-react-native';
import { theme, darkTheme, lightTheme } from '@/theme/tokens';
import { getNeoStyles } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { NeoCard } from '@/ui/NeoCard';
import { NeoIconTile } from '@/ui/NeoIconTile';
import { NeoChip } from '@/ui/NeoChip';
import { Banner } from '@/ui/Banner';
import { EmergencySheet } from '@/ui/EmergencySheet';
import { LegalBackground } from '@/ui/LegalBackground';
import { LegalEaseLogo } from '@/ui/LegalEaseLogo';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore } from '@/state/session';

export default function HomeScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();
  const [emergencyVisible, setEmergencyVisible] = useState(false);

  const initSettings = useSettingsStore((s) => s.initSettings);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const currentTokens = isDark ? darkTheme : lightTheme;
  const neoStyles = getNeoStyles(isDark);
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

  const sampleChips = [
    { key: 'rental', label: t('home.sample.rental'), queryKey: 'sample.q.rental' },
    { key: 'traffic', label: t('home.sample.traffic'), queryKey: 'sample.q.traffic' },
    { key: 'consumer', label: t('home.sample.consumer'), queryKey: 'sample.q.consumer' },
  ];

  const handleSamplePress = (chip: (typeof sampleChips)[0]) => {
    const sampleQuery = t(chip.queryKey);
    router.push({
      pathname: '/help',
      params: { sampleText: sampleQuery, sampleLabel: chip.label },
    });
  };

  const situations = [
    {
      id: 'tenant',
      icon: HomeIcon,
      title: t('home.issues.tenant.title' as any),
      desc: t('home.issues.tenant.desc' as any),
      sample: 'My landlord is withholding my security deposit without valid repairs.',
    },
    {
      id: 'consumer',
      icon: ShoppingBag,
      title: t('home.issues.consumer.title' as any),
      desc: t('home.issues.consumer.desc' as any),
      sample: 'An online retailer refused a refund for a damaged delivered product.',
    },
    {
      id: 'workplace',
      icon: Briefcase,
      title: t('home.issues.workplace.title' as any),
      desc: t('home.issues.workplace.desc' as any),
      sample: 'Company terminated my contract without giving mandatory notice pay.',
    },
    {
      id: 'cyber',
      icon: AlertOctagon,
      title: t('home.issues.cyber.title' as any),
      desc: t('home.issues.cyber.desc' as any),
      sample: 'Money debited from bank account through an unauthorized UPI link.',
    },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: currentTokens.bg }]}>
      <LegalBackground>
        <View style={[styles.container, { backgroundColor: currentTokens.bg }]}>
          {/* Header */}
        <ScreenHeader
          onEmergencyPress={() => setEmergencyVisible(true)}
          showSettings={true}
        />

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

          {/* Hero Section */}
          <View style={styles.heroSection}>
            <View style={styles.heroRow}>
              <LegalEaseLogo size={52} variant={isDark ? 'dark' : 'brand'} />
              <View style={{ marginLeft: 14, flex: 1 }}>
                <View
                  style={[
                    styles.trustBadge,
                    {
                      backgroundColor: isDark ? '#134E4A' : currentTokens.primaryTint,
                      borderColor: isDark ? '#2DD4BF40' : currentTokens.primary + '30',
                    },
                  ]}
                >
                  <Award
                    size={12}
                    color={isDark ? '#2DD4BF' : currentTokens.primary}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.trustBadgeText,
                      { color: isDark ? '#2DD4BF' : currentTokens.primary },
                    ]}
                  >
                    {t('home.trust_badge' as any)}
                  </Text>
                </View>
                <Text
                  style={[
                    typography.title(lang),
                    styles.appTitle,
                    { color: currentTokens.ink },
                  ]}
                >
                  {t('app.name')}
                </Text>
              </View>
            </View>
            <Text
              style={[
                typography.body(lang),
                styles.appSubtitle,
                { color: currentTokens.inkMuted },
              ]}
              allowFontScaling={true}
            >
              {t('home.subtitle')}
            </Text>
          </View>

          {/* WHO ARE YOU? Section */}
          <View style={styles.sectionHeaderWrap}>
            <Text style={typography.sectionLabel(lang)}>
              {t('home.who')}
            </Text>
          </View>

          {/* Role Card 1: I need help */}
          <NeoCard
            variant="raised"
            onPress={() => router.push('/help')}
            style={styles.roleCard}
            accessibilityLabel={`${t('home.help.title')}. ${t('home.help.body')}`}
          >
            <View style={styles.roleCardInner}>
              <NeoIconTile icon={Mic} tone="primary" size={60} style={styles.roleIcon} />
              <View style={styles.roleTextContainer}>
                <View style={styles.cardHeaderRow}>
                  <Text
                    style={[
                      typography.h2(lang),
                      styles.cardTitle,
                      { color: currentTokens.ink },
                    ]}
                  >
                    {t('home.help.title')}
                  </Text>
                  <ChevronRight size={20} color={currentTokens.inkMuted} style={styles.cardArrow} />
                </View>
                <Text
                  style={[
                    typography.body(lang),
                    styles.cardBody,
                    { color: currentTokens.inkMuted },
                  ]}
                  allowFontScaling={true}
                >
                  {t('home.help.body')}
                </Text>
              </View>
            </View>
          </NeoCard>

          {/* Role Card 2: I am a Lawyer */}
          <NeoCard
            variant="raised"
            onPress={() => router.push('/lawyer')}
            style={styles.roleCard}
            accessibilityLabel={`${t('home.lawyer.title')}. ${t('home.lawyer.body')}`}
          >
            <View style={styles.roleCardInner}>
              <NeoIconTile icon={Scale} tone="tint" size={60} style={styles.roleIcon} />
              <View style={styles.roleTextContainer}>
                <View style={styles.cardHeaderRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text
                      style={[
                        typography.h2(lang),
                        styles.cardTitle,
                        { color: currentTokens.ink },
                      ]}
                    >
                      {t('home.lawyer.title')}
                    </Text>
                    {lawyerProfile && (
                      <View
                        style={[
                          styles.enrolledPill,
                          {
                            backgroundColor: isDark ? '#134E4A' : currentTokens.primaryTint,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.enrolledPillText,
                            { color: isDark ? '#2DD4BF' : currentTokens.primary },
                          ]}
                        >
                          Enrolled
                        </Text>
                      </View>
                    )}
                  </View>
                  <ChevronRight size={20} color={currentTokens.inkMuted} style={styles.cardArrow} />
                </View>
                <Text
                  style={[
                    typography.body(lang),
                    styles.cardBody,
                    { color: currentTokens.inkMuted },
                  ]}
                  allowFontScaling={true}
                >
                  {t('home.lawyer.body')}
                </Text>
              </View>
            </View>
          </NeoCard>

          {/* TRY A SAMPLE: Section */}
          <View style={[styles.sectionHeaderWrap, { marginTop: 20 }]}>
            <Text style={typography.sectionLabel(lang)}>
              {t('home.sample')}
            </Text>
          </View>

          {/* Sample Chips Row */}
          <View style={styles.chipsRow}>
            {sampleChips.map((chip) => (
              <NeoChip
                key={chip.key}
                label={chip.label}
                icon={Mic}
                onPress={() => handleSamplePress(chip)}
                style={styles.sampleChip}
              />
            ))}
          </View>

          {/* HOW IT WORKS - 3 Step Clarity (Think Company inspired) */}
          <View style={[styles.sectionHeaderWrap, { marginTop: 24 }]}>
            <Text style={typography.sectionLabel(lang)}>
              {t('home.empower.title' as any)}
            </Text>
          </View>

          <NeoCard style={styles.infoCard}>
            <View style={styles.stepRow}>
              <View
                style={[
                  styles.stepBadge,
                  {
                    backgroundColor: isDark ? '#134E4A' : currentTokens.primaryTint,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.stepNum,
                    { color: isDark ? '#2DD4BF' : currentTokens.primary },
                  ]}
                >
                  1
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    typography.bodyStrong(lang),
                    styles.stepTitle,
                    { color: currentTokens.ink },
                  ]}
                >
                  {t('home.empower.s1.title' as any)}
                </Text>
                <Text
                  style={[
                    typography.caption(lang),
                    styles.stepDesc,
                    { color: currentTokens.inkMuted },
                  ]}
                >
                  {t('home.empower.s1.desc' as any)}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.stepDivider,
                { backgroundColor: currentTokens.outline },
              ]}
            />

            <View style={styles.stepRow}>
              <View
                style={[
                  styles.stepBadge,
                  {
                    backgroundColor: isDark ? '#134E4A' : currentTokens.primaryTint,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.stepNum,
                    { color: isDark ? '#2DD4BF' : currentTokens.primary },
                  ]}
                >
                  2
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    typography.bodyStrong(lang),
                    styles.stepTitle,
                    { color: currentTokens.ink },
                  ]}
                >
                  {t('home.empower.s2.title' as any)}
                </Text>
                <Text
                  style={[
                    typography.caption(lang),
                    styles.stepDesc,
                    { color: currentTokens.inkMuted },
                  ]}
                >
                  {t('home.empower.s2.desc' as any)}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.stepDivider,
                { backgroundColor: currentTokens.outline },
              ]}
            />

            <View style={styles.stepRow}>
              <View
                style={[
                  styles.stepBadge,
                  {
                    backgroundColor: isDark ? '#382405' : '#FEF3C7',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.stepNum,
                    { color: isDark ? '#F59E0B' : '#B45309' },
                  ]}
                >
                  3
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    typography.bodyStrong(lang),
                    styles.stepTitle,
                    { color: currentTokens.ink },
                  ]}
                >
                  {t('home.empower.s3.title' as any)}
                </Text>
                <Text
                  style={[
                    typography.caption(lang),
                    styles.stepDesc,
                    { color: currentTokens.inkMuted },
                  ]}
                >
                  {t('home.empower.s3.desc' as any)}
                </Text>
              </View>
            </View>
          </NeoCard>

          {/* COMMON CITIZEN SITUATIONS */}
          <View style={[styles.sectionHeaderWrap, { marginTop: 24 }]}>
            <Text style={typography.sectionLabel(lang)}>
              {t('home.issues.title' as any)}
            </Text>
          </View>

          <View style={styles.situationGrid}>
            {situations.map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => {
                  router.push({
                    pathname: '/help',
                    params: { sampleText: item.sample, sampleLabel: item.title },
                  });
                }}
                activeOpacity={0.8}
                style={[
                  styles.situationCard,
                  neoStyles.raisedSm,
                  {
                    backgroundColor: currentTokens.cardSurface,
                    borderColor: currentTokens.outline,
                  },
                ]}
              >
                <View
                  style={[
                    styles.situationIconTile,
                    {
                      backgroundColor: isDark ? '#134E4A' : currentTokens.primaryTint,
                    },
                  ]}
                >
                  <item.icon size={20} color={isDark ? '#2DD4BF' : currentTokens.primary} />
                </View>
                <Text
                  style={[
                    typography.bodyStrong(lang),
                    styles.situationTitle,
                    { color: currentTokens.ink },
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <Text
                  style={[
                    typography.caption(lang),
                    styles.situationDesc,
                    { color: currentTokens.inkMuted },
                  ]}
                  numberOfLines={2}
                >
                  {item.desc}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* KEY CONSTITUTIONAL PROTECTIONS */}
          <View style={[styles.sectionHeaderWrap, { marginTop: 24 }]}>
            <Text style={typography.sectionLabel(lang)}>
              {t('home.safeguards.title' as any)}
            </Text>
          </View>

          <NeoCard style={styles.constCard}>
            <View style={styles.constRow}>
              <Text
                style={[
                  styles.articleBadge,
                  {
                    backgroundColor: isDark ? '#134E4A' : currentTokens.primaryTint,
                    color: isDark ? '#2DD4BF' : currentTokens.primary,
                  },
                ]}
              >
                {t('home.safeguards.art21.badge' as any)}
              </Text>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    typography.bodyStrong(lang),
                    styles.constTitle,
                    { color: currentTokens.ink },
                  ]}
                >
                  {t('home.safeguards.art21.title' as any)}
                </Text>
                <Text
                  style={[
                    typography.caption(lang),
                    styles.constDesc,
                    { color: currentTokens.inkMuted },
                  ]}
                >
                  {t('home.safeguards.art21.desc' as any)}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.stepDivider,
                { backgroundColor: currentTokens.outline },
              ]}
            />

            <View style={styles.constRow}>
              <Text
                style={[
                  styles.articleBadge,
                  {
                    backgroundColor: isDark ? '#134E4A' : currentTokens.primaryTint,
                    color: isDark ? '#2DD4BF' : currentTokens.primary,
                  },
                ]}
              >
                {t('home.safeguards.art14.badge' as any)}
              </Text>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    typography.bodyStrong(lang),
                    styles.constTitle,
                    { color: currentTokens.ink },
                  ]}
                >
                  {t('home.safeguards.art14.title' as any)}
                </Text>
                <Text
                  style={[
                    typography.caption(lang),
                    styles.constDesc,
                    { color: currentTokens.inkMuted },
                  ]}
                >
                  {t('home.safeguards.art14.desc' as any)}
                </Text>
              </View>
            </View>
          </NeoCard>

          {/* Emergency Strip (matches screenshot bottom) */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => setEmergencyVisible(true)}
            style={[
              styles.emergencyStrip,
              neoStyles.raisedSm,
              {
                backgroundColor: isDark ? '#3B1215' : currentTokens.dangerBg,
                borderColor: isDark ? '#7F1D1D' : currentTokens.dangerBorder,
              },
            ]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('emergency.strip')}
          >
            <Siren
              size={18}
              color={isDark ? '#FCA5A5' : currentTokens.dangerInk}
              strokeWidth={2.2}
              style={styles.stripIcon}
            />
            <Text
              style={[
                typography.caption(lang),
                styles.stripText,
                { color: isDark ? '#FCA5A5' : currentTokens.dangerInk },
              ]}
              allowFontScaling={true}
              numberOfLines={2}
            >
              {t('emergency.strip')}
            </Text>
          </TouchableOpacity>

          {/* Footer Disclaimer with shield-check icon */}
          <View style={styles.footerWrap}>
            <ShieldCheck size={16} color={theme.primary} strokeWidth={2} style={styles.footerIcon} />
            <Text style={[typography.caption(lang), styles.footerText]}>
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
    paddingHorizontal: 20,
    backgroundColor: theme.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  heroSection: {
    marginTop: 14,
    marginBottom: 20,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeRow: {
    marginBottom: 8,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.chip,
    backgroundColor: theme.primaryTint,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: theme.primary + '30',
  },
  trustBadgeText: {
    color: theme.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  appTitle: {
    color: theme.ink,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  appSubtitle: {
    color: theme.inkMuted,
    lineHeight: 22,
  },
  sectionHeaderWrap: {
    marginBottom: 10,
  },
  roleCard: {
    marginBottom: 14,
    padding: 16,
    backgroundColor: theme.white,
  },
  roleCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleIcon: {
    marginRight: 16,
  },
  roleTextContainer: {
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardTitle: {
    color: theme.ink,
    fontSize: 20,
  },
  enrolledPill: {
    backgroundColor: theme.primaryTint,
    borderRadius: theme.radius.chip,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  enrolledPillText: {
    fontSize: 10,
    color: theme.primary,
    fontWeight: '700',
  },
  cardArrow: {
    marginLeft: 6,
  },
  cardBody: {
    color: theme.inkMuted,
    lineHeight: 20,
    fontSize: 14,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sampleChip: {
    marginBottom: 6,
  },
  infoCard: {
    padding: 16,
    marginBottom: 14,
    backgroundColor: theme.white,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    color: theme.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  stepTitle: {
    color: theme.ink,
    fontSize: 14,
    marginBottom: 2,
  },
  stepDesc: {
    color: theme.inkMuted,
    lineHeight: 18,
    fontSize: 12,
  },
  stepDivider: {
    height: 1,
    backgroundColor: theme.outline,
    marginVertical: 12,
  },
  situationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  situationCard: {
    width: '48.5%',
    padding: 12,
    borderRadius: 18,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  situationIconTile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  situationTitle: {
    fontSize: 13,
    color: theme.ink,
    marginBottom: 4,
  },
  situationDesc: {
    fontSize: 11,
    color: theme.inkMuted,
    lineHeight: 15,
  },
  constCard: {
    padding: 16,
    marginBottom: 14,
    backgroundColor: theme.white,
  },
  constRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  articleBadge: {
    backgroundColor: theme.primaryTint,
    color: theme.primary,
    fontWeight: '800',
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 2,
  },
  constTitle: {
    color: theme.ink,
    fontSize: 14,
    marginBottom: 2,
  },
  constDesc: {
    color: theme.inkMuted,
    lineHeight: 18,
    fontSize: 12,
  },
  emergencyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: theme.dangerBg,
    borderWidth: 1,
    borderColor: theme.dangerBorder,
    marginTop: 10,
    marginBottom: 14,
  },
  stripIcon: {
    marginRight: 10,
  },
  stripText: {
    flex: 1,
    color: theme.dangerInk,
    fontWeight: '600',
    lineHeight: 18,
  },
  footerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  footerIcon: {
    marginRight: 6,
  },
  footerText: {
    color: theme.inkMuted,
    textAlign: 'center',
  },
});
