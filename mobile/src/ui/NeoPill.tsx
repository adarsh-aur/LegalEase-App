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

interface NeoPillProps {
  icon?: LucideIcon;
  label: string;
  tone?: 'danger' | 'neutral' | 'primary';
  rightIcon?: LucideIcon;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const NeoPill: React.FC<NeoPillProps> = ({
  icon: Icon,
  label,
  tone = 'neutral',
  rightIcon: RightIcon,
  onPress,
  style,
  accessibilityLabel,
}) => {
  const { lang } = useTranslation();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const currentTokens = isDark ? darkTheme : lightTheme;
  const neoStyles = getNeoStyles(isDark);

  const isDanger = tone === 'danger';
  const isPrimary = tone === 'primary';

  let backgroundColor: string = currentTokens.cardSurface;
  let textColor: string = currentTokens.ink;
  let iconColor: string = currentTokens.inkMuted;
  let borderColor: string = currentTokens.outline;

  if (isDanger) {
    backgroundColor = isDark ? '#3B1215' : currentTokens.dangerBg;
    textColor = isDark ? '#FCA5A5' : currentTokens.dangerInk;
    iconColor = isDark ? '#FCA5A5' : currentTokens.dangerInk;
    borderColor = isDark ? '#7F1D1D' : currentTokens.dangerBorder;
  } else if (isPrimary) {
    backgroundColor = currentTokens.primary;
    textColor = isDark ? '#0F172A' : '#FFFFFF';
    iconColor = isDark ? '#0F172A' : '#FFFFFF';
    borderColor = currentTokens.primary;
  }

  const handlePress = () => {
    soundEffects.play('click');
    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      style={[
        styles.pill,
        neoStyles.raisedSm,
        { backgroundColor, borderColor },
        style,
      ]}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
    >
      {Icon && (
        <Icon
          size={14}
          color={iconColor}
          strokeWidth={2.2}
          style={styles.icon}
        />
      )}
      <Text
        style={[
          typography.caption(lang),
          styles.text,
          { color: textColor },
        ]}
        numberOfLines={1}
        allowFontScaling={true}
      >
        {label}
      </Text>
      {RightIcon && (
        <RightIcon
          size={14}
          color={iconColor}
          strokeWidth={2}
          style={styles.rightIcon}
        />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    minHeight: 34,
  },
  icon: {
    marginRight: 5,
  },
  rightIcon: {
    marginLeft: 4,
  },
  text: {
    fontWeight: '600',
    fontSize: 12,
  },
});
