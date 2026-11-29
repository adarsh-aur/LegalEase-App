import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Siren, Globe, ChevronDown, Settings as SettingsIcon } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { theme, darkTheme, lightTheme } from '../theme/tokens';
import { getNeoStyles } from '../theme/neo';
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
  const currentTokens = isDark ? darkTheme : lightTheme;
  const neoStyles = getNeoStyles(isDark);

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
      {/* Left: Clean Brand Logo Only (no duplicate LegalEase text crowding the header) */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push('/')}
        style={styles.logoContainer}
        accessibilityRole="button"
        accessibilityLabel="LegalEase Home"
      >
        <LegalEaseLogo size={36} variant={isDark ? 'dark' : 'brand'} />
      </TouchableOpacity>

      {/* Right: Emergency 112/15100, Language Selector, Dark Mode Toggle, Settings */}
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
            style={[
              styles.settingsButton,
              neoStyles.raisedSm,
              {
                backgroundColor: currentTokens.cardSurface,
                borderColor: currentTokens.outline,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <SettingsIcon size={17} color={isDark ? '#2DD4BF' : currentTokens.inkMuted} />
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
  },
  logoContainer: {
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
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
    width: 34,
    height: 34,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    flexShrink: 0,
  },
});
