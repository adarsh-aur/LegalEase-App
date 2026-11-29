import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { theme, darkTheme, lightTheme } from '../theme/tokens';
import { getNeoStyles } from '../theme/neo';
import { typography } from '../theme/typography';
import { useTranslation } from '../i18n';
import { useSettingsStore } from '../state/settings';
import { soundEffects } from '../audio/sounds';

interface NeoChipProps {
  label: string;
  icon?: LucideIcon;
  selected?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const NeoChip: React.FC<NeoChipProps> = ({
  label,
  icon: Icon,
  selected = false,
  onPress,
  style,
  accessibilityLabel,
}) => {
  const { lang } = useTranslation();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const currentTokens = isDark ? darkTheme : lightTheme;
  const neoStyles = getNeoStyles(isDark);

  const handlePress = () => {
    soundEffects.play('click');
    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      style={[
        styles.chip,
        {
          backgroundColor: selected
            ? (isDark ? '#134E4A' : currentTokens.primaryTint)
            : currentTokens.cardSurface,
          borderColor: selected
            ? currentTokens.primary
            : currentTokens.outline,
        },
        selected ? neoStyles.pressed : neoStyles.raisedSm,
        style,
      ]}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ selected }}
    >
      {Icon && (
        <Icon
          size={16}
          color={selected ? currentTokens.primary : currentTokens.inkMuted}
          strokeWidth={2}
          style={styles.icon}
        />
      )}
      <Text
        style={[
          typography.caption(lang),
          styles.label,
          {
            color: selected
              ? (isDark ? '#2DD4BF' : currentTokens.primary)
              : currentTokens.ink,
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.chip,
    borderWidth: 1,
    minHeight: 36,
  },
  icon: {
    marginRight: 6,
  },
  label: {
    fontWeight: '600',
    fontSize: 13,
  },
});
