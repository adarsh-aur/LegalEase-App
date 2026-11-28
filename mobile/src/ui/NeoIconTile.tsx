import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';

interface NeoIconTileProps {
  icon: LucideIcon;
  tone?: 'primary' | 'tint';
  size?: number;
  style?: ViewStyle;
}

export const NeoIconTile: React.FC<NeoIconTileProps> = ({
  icon: Icon,
  tone = 'primary',
  size = 64,
  style,
}) => {
  const isPrimary = tone === 'primary';
  const iconColor = isPrimary ? theme.white : theme.primary;
  const tileBackground = isPrimary ? theme.primary : theme.primaryTint;

  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: theme.radius.tile,
          backgroundColor: tileBackground,
        },
        isPrimary ? neo.primaryRaised : neo.raisedSm,
        style,
      ]}
      accessible={false}
      importantForAccessibility="no"
    >
      <Icon size={Math.round(size * 0.52)} color={iconColor} strokeWidth={2.2} />
    </View>
  );
};

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
