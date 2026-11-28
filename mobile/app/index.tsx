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
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { NeoCard } from '@/ui/NeoCard';
import { NeoIconTile } from '@/ui/NeoIconTile';
import { NeoChip } from '@/ui/NeoChip';
import { Banner } from '@/ui/Banner';
import { EmergencySheet } from '@/ui/EmergencySheet';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore } from '@/state/session';

export default function HomeScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();
  const [emergencyVisible, setEmergencyVisible] = useState(false);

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
      title: 'Tenant & Rental Rights',
      desc: 'Security deposit disputes, unlawful eviction notice, and rent control safeguards.',
      sample: 'My landlord is withholding my security deposit without valid repairs.',
    },
    {
      id: 'consumer',
      icon: ShoppingBag,
      title: 'Consumer Protection & Refunds',
      desc: 'Defective products, service deficiencies, and direct e-Daakhil filing.',
      sample: 'An online retailer refused a refund for a damaged delivered product.',
    },
    {
      id: 'workplace',
      icon: Briefcase,
      title: 'Workplace & Salary Issues',
      desc: 'Unpaid dues, wrongful termination, maternity benefits, and statutory notice periods.',
      sample: 'Company terminated my contract without giving mandatory notice pay.',
    },
    {
      id: 'cyber',
      icon: AlertOctagon,
      title: 'Cyber Fraud & Online Scams',
      desc: 'Golden-hour reporting (1930 / cybercrime.gov.in) and banking fraud remedies.',
      sample: 'Money debited from bank account through an unauthorized UPI link.',
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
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
            <View style={styles.badgeRow}>
              <View style={styles.trustBadge}>
                <Award size={12} color={theme.primary} style={{ marginRight: 4 }} />
                <Text style={styles.trustBadgeText}>6 Languages · Verified Datasets · 100% Free</Text>
              </View>
            </View>

            <Text style={[typography.title(lang), styles.appTitle]}>
              {t('app.name')}
            </Text>
            <Text style={[typography.body(lang), styles.appSubtitle]} allowFontScaling={true}>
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
                  <Text style={[typography.h2(lang), styles.cardTitle]}>
                    {t('home.help.title')}
                  </Text>
                  <ChevronRight size={20} color={theme.inkMuted} style={styles.cardArrow} />
                </View>
                <Text style={[typography.body(lang), styles.cardBody]} allowFontScaling={true}>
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
                    <Text style={[typography.h2(lang), styles.cardTitle]}>
                      {t('home.lawyer.title')}
                    </Text>
                    {lawyerProfile && (
                      <View style={styles.enrolledPill}>
                        <Text style={styles.enrolledPillText}>Enrolled</Text>
                      </View>
                    )}
                  </View>
                  <ChevronRight size={20} color={theme.inkMuted} style={styles.cardArrow} />
                </View>
                <Text style={[typography.body(lang), styles.cardBody]} allowFontScaling={true}>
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
              HOW LEGALEASE EMPOWERS YOU
            </Text>
          </View>

          <NeoCard style={styles.infoCard}>
            <View style={styles.stepRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepNum}>1</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong('en'), styles.stepTitle]}>
                  Speak Naturally in Your Language
                </Text>
                <Text style={[typography.caption('en'), styles.stepDesc]}>
                  Speak in Hindi, Bengali, Marathi, Kannada, Malayalam, or English. You receive guidance in the exact same language.
                </Text>
              </View>
            </View>

            <View style={styles.stepDivider} />

            <View style={styles.stepRow}>
              <View style={[styles.stepBadge, { backgroundColor: theme.primaryTint }]}>
                <Text style={[styles.stepNum, { color: theme.primary }]}>2</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong('en'), styles.stepTitle]}>
                  Zero-Hallucination Legal Grounding
                </Text>
                <Text style={[typography.caption('en'), styles.stepDesc]}>
                  Every explanation is checked strictly against the Constitution of India and Supreme Court precedents. We never invent legal text.
                </Text>
              </View>
            </View>

            <View style={styles.stepDivider} />

            <View style={styles.stepRow}>
              <View style={[styles.stepBadge, { backgroundColor: '#FEF3C7' }]}>
                <Text style={[styles.stepNum, { color: '#B45309' }]}>3</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong('en'), styles.stepTitle]}>
                  Free Legal Aid Access (15100)
                </Text>
                <Text style={[typography.caption('en'), styles.stepDesc]}>
                  Immediate one-tap connect to the National Legal Services Authority (NALSA) for free government legal counsel.
                </Text>
              </View>
            </View>
          </NeoCard>

          {/* COMMON CITIZEN SITUATIONS */}
          <View style={[styles.sectionHeaderWrap, { marginTop: 24 }]}>
            <Text style={typography.sectionLabel(lang)}>
              FREQUENT LEGAL ISSUES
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
                style={[styles.situationCard, neo.raisedSm]}
              >
                <View style={styles.situationIconTile}>
                  <item.icon size={20} color={theme.primary} />
                </View>
                <Text style={[typography.bodyStrong('en'), styles.situationTitle]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[typography.caption('en'), styles.situationDesc]} numberOfLines={2}>
                  {item.desc}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* KEY CONSTITUTIONAL PROTECTIONS */}
          <View style={[styles.sectionHeaderWrap, { marginTop: 24 }]}>
            <Text style={typography.sectionLabel(lang)}>
              YOUR FUNDAMENTAL SAFEGUARDS
            </Text>
          </View>

          <NeoCard style={styles.constCard}>
            <View style={styles.constRow}>
              <Text style={styles.articleBadge}>Article 21</Text>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong('en'), styles.constTitle]}>
                  Right to Life & Personal Liberty
                </Text>
                <Text style={[typography.caption('en'), styles.constDesc]}>
                  Guarantees dignity, fair procedure, and free legal aid for all citizens under Maneka Gandhi precedents.
                </Text>
              </View>
            </View>

            <View style={styles.stepDivider} />

            <View style={styles.constRow}>
              <Text style={styles.articleBadge}>Article 14</Text>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong('en'), styles.constTitle]}>
                  Equality Before the Law
                </Text>
                <Text style={[typography.caption('en'), styles.constDesc]}>
                  Prohibits arbitrary administrative action and discrimination across all public and judicial institutions.
                </Text>
              </View>
            </View>
          </NeoCard>

          {/* Emergency Strip (matches screenshot bottom) */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => setEmergencyVisible(true)}
            style={[styles.emergencyStrip, neo.raisedSm]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('emergency.strip')}
          >
            <Siren size={18} color={theme.dangerInk} strokeWidth={2.2} style={styles.stripIcon} />
            <Text
              style={[typography.caption(lang), styles.stripText]}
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
