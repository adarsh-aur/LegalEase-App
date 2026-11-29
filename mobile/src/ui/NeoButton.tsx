import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
import { typography } from '../theme/typography';
import { useTranslation } from '../i18n';
import { soundEffects } from '../audio/sounds';

interface NeoButtonProps {
  label: string;
  icon?: LucideIcon;
  tone?: 'primary' | 'neutral' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const NeoButton: React.FC<NeoButtonProps> = ({
  label,
  icon: Icon,
  tone = 'primary',
  loading = false,
  disabled = false,
  onPress,
  style,
  accessibilityLabel,
}) => {
  const { lang } = useTranslation();

  const isPrimary = tone === 'primary';
  const isDanger = tone === 'danger';

  let backgroundColor: string = theme.primary;
  let textColor: string = theme.white;
  let shadowStyle = neo.primaryRaised;

  if (tone === 'neutral') {
    backgroundColor = theme.bg;
    textColor = theme.ink;
    shadowStyle = neo.raisedSm;
  } else if (isDanger) {
    backgroundColor = theme.dangerBg;
    textColor = theme.dangerInk;
    shadowStyle = neo.raisedSm;
  }

  const opacity = disabled ? 0.55 : 1;

  const handlePress = () => {
    soundEffects.play('click');
    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handlePress}
      disabled={disabled || loading}
      style={[
        styles.button,
        shadowStyle,
        { backgroundColor, opacity },
        isDanger && styles.dangerBorder,
        style,
      ]}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {Icon && (
            <Icon
              size={20}
              color={textColor}
              strokeWidth={2}
              style={{ marginRight: 8 }}
            />
          )}
          <Text
            style={[
              typography.button(lang),
              { color: textColor },
            ]}
            allowFontScaling={true}
          >
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBorder: {
    borderWidth: 1,
    borderColor: theme.dangerBorder,
  },
});
