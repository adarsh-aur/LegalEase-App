import React from 'react';
import { TouchableOpacity, View, ViewStyle, StyleSheet, StyleProp } from 'react-native';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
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
  const cardStyle = [
    styles.card,
    variant === 'raised' && neo.raised,
    variant === 'pressed' && neo.pressed,
    variant === 'flat' && neo.flat,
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
    padding: theme.spacing.xl,
    backgroundColor: theme.bg,
  },
});
