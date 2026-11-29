import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
import { typography } from '../theme/typography';
import { useTranslation } from '../i18n';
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

  const isDanger = tone === 'danger';
  const isPrimary = tone === 'primary';

  let backgroundColor: string = theme.white;
  let textColor: string = theme.ink;
  let iconColor: string = theme.inkMuted;
  let borderColor: string = theme.outline;

  if (isDanger) {
    backgroundColor = theme.dangerBg;
    textColor = theme.dangerInk;
    iconColor = theme.dangerInk;
    borderColor = theme.dangerBorder;
  } else if (isPrimary) {
    backgroundColor = theme.primary;
    textColor = theme.white;
    iconColor = theme.white;
    borderColor = theme.primary;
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
        neo.raisedSm,
        { backgroundColor, borderColor },
        style,
      ]}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
    >
      {Icon && (
        <Icon
          size={16}
          color={iconColor}
          strokeWidth={2.2}
          style={styles.icon}
        />
      )}
      <Text
        style={[
          typography.caption(lang),
          styles.label,
          { color: textColor },
        ]}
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
    minHeight: 40,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  icon: {
    marginRight: 6,
  },
  rightIcon: {
    marginLeft: 4,
  },
  label: {
    fontWeight: '600',
    fontSize: 13,
  },
});
