import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ChevronRight,
  Server,
  Mic,
  Shield,
  Clock,
  Stethoscope,
  History,
} from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { useTranslation } from '@/i18n';
import { useSessionStore } from '@/state/session';

interface SettingRow {
  label: string;
  subtitle?: string;
  icon: React.ComponentType<any>;
  route: string;
}

const ROWS: SettingRow[] = [
  { label: 'Server & Setup', subtitle: 'URL, bootstrap, manifests', icon: Server, route: '/settings/server' },
  { label: 'Voice', subtitle: 'TTS voices, speaking rate, auto-play', icon: Mic, route: '/settings/voice' },
  { label: 'Privacy & Data', subtitle: 'Consent, storage, delete data', icon: Shield, route: '/settings/privacy' },
  { label: 'My Activity', subtitle: 'Past questions stored on server', icon: Clock, route: '/settings/activity' },
  { label: 'Diagnostics', subtitle: 'Compliance, ingest status', icon: Stethoscope, route: '/settings/diagnostics' },
];

export default function SettingsIndexScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const history = useSessionStore((s) => s.history);
  const serverHealthy = useSessionStore((s) => s.serverHealthy);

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
          <Text style={[typography.h2(lang), styles.title]}>Settings</Text>
          <View style={{ width: 38 }} />
        </View>

        {/* Server health status indicator */}
        <View style={[styles.healthPill, { backgroundColor: serverHealthy ? theme.successBg : theme.warnBg }]}>
          <View style={[styles.healthDot, { backgroundColor: serverHealthy ? theme.success : theme.warn }]} />
          <Text style={[typography.caption(lang), { color: serverHealthy ? theme.success : theme.warn, fontWeight: '700' }]}>
            {serverHealthy ? 'Server Online' : 'Server Offline'}
          </Text>
        </View>

        <ScrollView contentContainerStyle={styles.list}>
          {ROWS.map((row) => (
            <TouchableOpacity
              key={row.route}
              onPress={() => router.push(row.route as any)}
              accessibilityRole="button"
              accessibilityLabel={row.label}
            >
              <NeoCard style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: theme.primaryTint }]}>
                  <row.icon size={20} color={theme.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body(lang), { color: theme.ink, fontWeight: '700' }]}>
                    {row.label}
                  </Text>
                  {row.subtitle && (
                    <Text style={[typography.caption(lang), { color: theme.inkMuted }]}>
                      {row.subtitle}
                    </Text>
                  )}
                </View>
                <ChevronRight size={18} color={theme.inkMuted} />
              </NeoCard>
            </TouchableOpacity>
          ))}

          {/* History section */}
          <TouchableOpacity
            onPress={() => router.push('/history')}
            accessibilityRole="button"
            accessibilityLabel="History"
          >
            <NeoCard style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: theme.primaryTint }]}>
                <History size={20} color={theme.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body(lang), { color: theme.ink, fontWeight: '700' }]}>
                  History
                </Text>
                <Text style={[typography.caption(lang), { color: theme.inkMuted }]}>
                  {history.length} recent question{history.length !== 1 ? 's' : ''}
                </Text>
              </View>
              <ChevronRight size={18} color={theme.inkMuted} />
            </NeoCard>
          </TouchableOpacity>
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
    width: 38, height: 38, borderRadius: theme.radius.pill,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  title: { color: theme.ink },
  healthPill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: theme.radius.chip, alignSelf: 'flex-start', marginBottom: 16,
  },
  healthDot: { width: 8, height: 8, borderRadius: 4 },
  list: { paddingBottom: 40 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: theme.spacing.md, marginBottom: 10,
  },
  iconBox: {
    width: 40, height: 40, borderRadius: theme.radius.chip,
    alignItems: 'center', justifyContent: 'center',
  },
});
