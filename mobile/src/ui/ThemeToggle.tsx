import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { Sun, Moon } from 'lucide-react-native';
import { useSettingsStore } from '@/state/settings';
import { soundEffects } from '@/audio/sounds';

export const ThemeToggle: React.FC = () => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);

  const isDark = themeMode === 'dark';

  const handleToggle = () => {
    soundEffects.play('click');
    setThemeMode(isDark ? 'light' : 'dark');
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handleToggle}
      style={[
        styles.switchContainer,
        isDark ? styles.switchContainerDark : styles.switchContainerLight,
      ]}
      accessibilityRole="switch"
      accessibilityLabel={`Toggle theme, current is ${themeMode}`}
      accessibilityState={{ checked: isDark }}
    >
      <View
        style={[
          styles.switchThumb,
          isDark ? styles.switchThumbDark : styles.switchThumbLight,
        ]}
      >
        {isDark ? (
          <Moon size={14} color="#2DD4BF" strokeWidth={2.5} />
        ) : (
          <Sun size={14} color="#0D5C58" strokeWidth={2.5} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  switchContainer: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 2,
    justifyContent: 'center',
    borderWidth: 1,
  },
  switchContainerLight: {
    backgroundColor: '#EDF7F6',
    borderColor: '#D1ECE9',
  },
  switchContainerDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  switchThumbLight: {
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  switchThumbDark: {
    backgroundColor: '#0F172A',
    alignSelf: 'flex-end',
  },
});
