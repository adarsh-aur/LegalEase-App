import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Siren, Globe, ChevronDown, Settings as SettingsIcon } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
import { typography } from '../theme/typography';
import { NeoPill } from './NeoPill';
import { LegalEaseLogo } from './LegalEaseLogo';
import { ThemeToggle } from './ThemeToggle';
import { useSettingsStore, LANGUAGE_META } from '../state/settings';
import { soundEffects } from '../audio/sounds';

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
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';

  const handleEmergency = () => {
    soundEffects.play('click');
    if (onEmergencyPress) {
      onEmergencyPress();
    } else {
      router.push('/emergency');
    }
  };

  const handleLanguage = () => {
    soundEffects.play('click');
    if (onLanguagePress) {
      onLanguagePress();
    } else {
      router.push('/language');
    }
  };

  const handleSettings = () => {
    soundEffects.play('click');
    router.push('/settings');
  };

  const currentLangLabel = LANGUAGE_META[uiLang]?.nativeName || 'English';

  return (
    <View style={styles.header}>
      {/* Left: Brand logo tile + wordmark */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push('/')}
        style={styles.brandContainer}
      >
        <LegalEaseLogo size={36} variant={isDark ? 'dark' : 'brand'} />
        <Text style={[typography.h3(uiLang), styles.brandText, isDark && { color: '#F8FAFC' }]}>
          LegalEase
        </Text>
      </TouchableOpacity>

      {/* Right: Emergency pill + Language pill + Theme Toggle + Settings icon */}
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
        <ThemeToggle />
        {showSettings && (
          <TouchableOpacity
            onPress={handleSettings}
            style={[styles.settingsButton, neo.raisedSm, isDark && styles.settingsButtonDark]}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <SettingsIcon size={18} color={isDark ? '#2DD4BF' : theme.inkMuted} />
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
    paddingVertical: 10,
    width: '100%',
    flexWrap: 'nowrap',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  brandText: {
    marginLeft: 8,
    fontSize: 18,
    fontWeight: '800',
    color: theme.ink,
    letterSpacing: -0.4,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    justifyContent: 'flex-end',
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  settingsButton: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
    flexShrink: 0,
  },
  settingsButtonDark: {
    backgroundColor: '#161F30',
    borderColor: '#334155',
  },
});
