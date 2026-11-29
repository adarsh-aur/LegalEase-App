import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { useSettingsStore } from '@/state/settings';

interface LegalBackgroundProps {
  children?: React.ReactNode;
}

/**
 * Dynamic Legal Watermark & Ambient Law-themed Overlay.
 * Supports both pristine Light mode (#F8FAFC) and deep Dark mode (#0B0F17)
 * with proportional 4% ambient legal motifs.
 */
export const LegalBackground: React.FC<LegalBackgroundProps> = ({ children }) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';

  const strokeColor = isDark ? '#2DD4BF' : '#0D5C58';
  const bgColor = isDark ? '#0B0F17' : '#F8FAFC';
  const opacity = isDark ? 0.06 : 0.04;

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      {/* Ambient background watermark (pointer-events none) */}
      <View style={styles.svgWrapper} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 400 800" style={styles.svg}>
          <G stroke={strokeColor} strokeWidth="1.2" fill="none" opacity={opacity}>
            {/* Top Right: Scales of Justice */}
            <G transform="translate(240, 40) scale(1.1)">
              <Path d="M 60 10 L 60 120" strokeWidth="2.5" />
              <Path d="M 45 120 L 75 120" strokeWidth="3" />
              <Circle cx="60" cy="10" r="5" fill={strokeColor} />
              <Path d="M 15 28 L 105 28" strokeWidth="2.2" />
              <Path d="M 15 28 L 5 65" />
              <Path d="M 15 28 L 25 65" />
              <Path d="M 0 65 Q 15 80 30 65 Z" fill={strokeColor} opacity={0.03} />
              <Path d="M 105 28 L 95 65" />
              <Path d="M 105 28 L 115 65" />
              <Path d="M 90 65 Q 105 80 120 65 Z" fill={strokeColor} opacity={0.03} />
            </G>

            {/* Middle Left: Geometric Dharma Chakra / Ashoka Wheel motif */}
            <G transform="translate(-40, 320) scale(1.4)">
              <Circle cx="100" cy="100" r="80" strokeWidth="1.5" />
              <Circle cx="100" cy="100" r="68" strokeWidth="0.8" strokeDasharray="3, 3" />
              <Circle cx="100" cy="100" r="16" strokeWidth="1.5" />
              <Circle cx="100" cy="100" r="5" fill={strokeColor} />
              <Path d="M 100 20 L 100 84" />
              <Path d="M 100 116 L 100 180" />
              <Path d="M 20 100 L 84 100" />
              <Path d="M 116 100 L 180 100" />
              <Path d="M 43 43 L 88 88" />
              <Path d="M 112 112 L 157 157" />
              <Path d="M 157 43 L 112 88" />
              <Path d="M 88 112 L 43 157" />
            </G>

            {/* Bottom Right: Classical Pillars of Justice */}
            <G transform="translate(260, 580) scale(0.9)">
              <Path d="M 10 10 L 110 10" strokeWidth="2.5" />
              <Path d="M 20 10 L 20 150" strokeWidth="1.8" />
              <Path d="M 40 10 L 40 150" strokeWidth="1.2" />
              <Path d="M 60 10 L 60 150" strokeWidth="1.8" />
              <Path d="M 80 10 L 80 150" strokeWidth="1.2" />
              <Path d="M 100 10 L 100 150" strokeWidth="1.8" />
              <Path d="M 10 150 L 110 150" strokeWidth="3" />
            </G>
          </G>
        </Svg>
      </View>

      {/* Screen Content */}
      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  svgWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: 0,
  },
  svg: {
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    zIndex: 1,
  },
});
