import React from 'react';
import { TouchableOpacity, View, ViewStyle, StyleSheet, StyleProp } from 'react-native';
import { theme, darkTheme, lightTheme } from '../theme/tokens';
import { getNeoStyles } from '../theme/neo';
import { useSettingsStore } from '../state/settings';
import { soundEffects } from '../audio/sounds';

interface NeoCardProps {
  variant?: 'raised' | 'pressed' | 'flat';
  onPress?: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessible?: boolean;
  accessibilityRole?: any;
  accessibilityLabel?: string;
}

export const NeoCard: React.FC<NeoCardProps> = ({
  variant = 'raised',
  onPress,
  children,
  style,
  accessible = true,
  accessibilityRole = onPress ? 'button' : undefined,
  accessibilityLabel,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const neoStyles = getNeoStyles(isDark);
  const currentTokens = isDark ? darkTheme : lightTheme;

  const cardStyle = [
    styles.card,
    { backgroundColor: currentTokens.cardSurface, borderColor: currentTokens.outline },
    variant === 'raised' && neoStyles.raised,
    variant === 'pressed' && neoStyles.pressed,
    variant === 'flat' && neoStyles.flat,
    style,
  ];

  if (onPress) {
    const handlePress = () => {
      soundEffects.play('click');
      onPress();
    };

    return (
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={handlePress}
        style={cardStyle}
        accessible={accessible}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View
      style={cardStyle}
      accessible={accessible}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.card,
    overflow: 'hidden',
  },
});
