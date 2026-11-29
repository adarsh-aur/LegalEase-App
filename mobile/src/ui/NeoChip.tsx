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
        selected ? [neo.pressed, styles.selected] : [neo.raisedSm, styles.unselected],
        style,
      ]}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ selected }}
    >
      {Icon && (
        <Icon
          size={18}
          color={selected ? theme.primary : theme.primary}
          strokeWidth={2}
          style={styles.icon}
        />
      )}
      <Text
        style={[
          typography.caption(lang),
          styles.text,
          selected ? styles.textSelected : styles.textUnselected,
        ]}
        allowFontScaling={true}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    minHeight: 48,
    borderRadius: theme.radius.chip,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  unselected: {
    backgroundColor: theme.bg,
    borderColor: theme.outline,
  },
  selected: {
    backgroundColor: theme.primaryTint,
    borderColor: theme.primary,
  },
  icon: {
    marginRight: 6,
  },
  text: {
    fontWeight: '600',
  },
  textUnselected: {
    color: theme.inkMuted,
  },
  textSelected: {
    color: theme.primary,
    fontWeight: '700',
  },
});
