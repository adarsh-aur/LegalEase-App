import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Scale, Siren, Globe, ChevronDown, Settings as SettingsIcon } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
import { typography } from '../theme/typography';
import { NeoPill } from './NeoPill';
import { useSettingsStore, LANGUAGE_META } from '../state/settings';
import { useTranslation } from '../i18n';

interface ScreenHeaderProps {
  onEmergencyPress?: () => void;
  onLanguagePress?: () => void;
  showSettings?: boolean;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  onEmergencyPress,
  onLanguagePress,
  showSettings = false,
}) => {
  const router = useRouter();
  const uiLang = useSettingsStore((s) => s.uiLang);
  const { t } = useTranslation();

  const handleEmergency = () => {
    if (onEmergencyPress) {
      onEmergencyPress();
    } else {
      router.push('/emergency');
    }
  };

  const handleLanguage = () => {
    if (onLanguagePress) {
      onLanguagePress();
    } else {
      router.push('/language');
    }
  };

  const currentLangLabel = LANGUAGE_META[uiLang]?.nativeName || 'English';

  return (
    <View style={styles.header}>
      {/* Left: Brand logo tile + wordmark */}
      <View style={styles.brandContainer}>
        <View style={[styles.logoTile, neo.primaryRaised]}>
          <Scale size={20} color={theme.white} strokeWidth={2.2} />
        </View>
        <Text style={[typography.h3(uiLang), styles.brandText]}>LegalEase</Text>
      </View>

      {/* Right: Emergency pill + Language pill + optional Settings */}
      <View style={styles.actionsContainer}>
        <NeoPill
          icon={Siren}
          label="112 · 15100"
          tone="danger"
          onPress={handleEmergency}
          accessibilityLabel="Emergency call 112 or 15100"
          style={styles.pill}
        />
        <NeoPill
          icon={Globe}
          label={currentLangLabel}
          tone="neutral"
          rightIcon={ChevronDown}
          onPress={handleLanguage}
          accessibilityLabel={`Change language, current is ${currentLangLabel}`}
          style={styles.pill}
        />
        {showSettings && (
          <TouchableOpacity
            onPress={() => router.push('/settings')}
            style={[styles.settingsButton, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <SettingsIcon size={18} color={theme.inkMuted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    width: '100%',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    marginLeft: 10,
    fontSize: 19,
    fontWeight: '700',
    color: theme.ink,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 10,
  },
  settingsButton: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
    marginLeft: 2,
  },
});
