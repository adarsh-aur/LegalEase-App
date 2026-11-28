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
  Settings as SettingsIcon,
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Screenshot-matched Header */}
        <ScreenHeader
          onEmergencyPress={() => setEmergencyVisible(true)}
          showSettings={true}
        />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Status Banners (F0 requirement) */}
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

          {/* Hero Titles */}
          <View style={styles.heroSection}>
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
                  <Text style={[typography.h2(lang), styles.cardTitle]}>
                    {t('home.lawyer.title')}
                  </Text>
                  <ChevronRight size={20} color={theme.inkMuted} style={styles.cardArrow} />
                </View>
                <Text style={[typography.body(lang), styles.cardBody]} allowFontScaling={true}>
                  {t('home.lawyer.body')}
                </Text>
              </View>
            </View>
          </NeoCard>

          {/* TRY A SAMPLE: Section */}
          <View style={[styles.sectionHeaderWrap, { marginTop: 24 }]}>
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
    paddingBottom: 24,
  },
  heroSection: {
    marginTop: 12,
    marginBottom: 20,
  },
  appTitle: {
    color: theme.ink,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
  },
  appSubtitle: {
    color: theme.inkMuted,
    fontSize: 17,
    lineHeight: 24,
    marginTop: 6,
  },
  sectionHeaderWrap: {
    marginBottom: 12,
  },
  roleCard: {
    marginBottom: 16,
    padding: 20,
    borderRadius: theme.radius.card,
  },
  roleCardInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  roleIcon: {
    marginRight: 16,
    marginTop: 2,
  },
  roleTextContainer: {
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cardTitle: {
    color: theme.ink,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '700',
  },
  cardArrow: {
    marginLeft: 4,
  },
  cardBody: {
    color: theme.inkMuted,
    fontSize: 15,
    lineHeight: 21,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  sampleChip: {
    marginBottom: 4,
  },
  emergencyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: theme.dangerBg,
    borderWidth: 1,
    borderColor: theme.dangerBorder,
    marginBottom: 18,
    minHeight: 52,
  },
  stripIcon: {
    marginRight: 10,
  },
  stripText: {
    color: theme.dangerInk,
    fontWeight: '700',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  footerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  footerIcon: {
    marginRight: 6,
  },
  footerText: {
    color: theme.inkMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});
