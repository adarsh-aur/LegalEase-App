import React from 'react';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Rect } from 'react-native-svg';

interface LegalEaseLogoProps {
  size?: number;
  variant?: 'light' | 'dark' | 'brand';
}

/**
 * Custom-crafted, authoritative and distinct LegalEase Logo:
 * Features the Pillar of Truth intersecting with the balanced Scales of Justice
 * and an emergent protective leaf/shield dynamic representing empowerment & clarity.
 */
export const LegalEaseLogo: React.FC<LegalEaseLogoProps> = ({
  size = 48,
  variant = 'brand',
}) => {
  const isDark = variant === 'dark';
  const primaryColor = isDark ? '#2DD4BF' : '#0D5C58';
  const secondaryColor = isDark ? '#F8FAFC' : '#0F172A';
  const accentGold = '#F59E0B';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Defs>
        <LinearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#0D5C58" />
          <Stop offset="100%" stopColor="#064E3B" />
        </LinearGradient>
        <LinearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#F59E0B" />
          <Stop offset="100%" stopColor="#D97706" />
        </LinearGradient>
      </Defs>

      {/* Rounded Neomorphic Backdrop Shield */}
      <Rect
        x="6"
        y="6"
        width="88"
        height="88"
        rx="26"
        fill={isDark ? '#1E293B' : '#EDF7F6'}
        stroke={isDark ? '#334155' : '#D1ECE9'}
        strokeWidth="2"
      />

      {/* Central Pillar of Justice & Truth */}
      <Path
        d="M 50 18 L 50 82"
        stroke={primaryColor}
        strokeWidth="5"
        strokeLinecap="round"
      />
      
      {/* Pillar Base & Crown */}
      <Path
        d="M 38 82 L 62 82"
        stroke={primaryColor}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <Path
        d="M 44 26 L 56 26"
        stroke={primaryColor}
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Top Pinnacle / Ashoka Diamond */}
      <Circle cx="50" cy="18" r="4.5" fill={accentGold} />

      {/* Balancing Beam */}
      <Path
        d="M 22 36 Q 50 32 78 36"
        stroke={primaryColor}
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Left Scale: Cords & Golden Bowl */}
      <Path d="M 22 36 L 14 56" stroke={secondaryColor} strokeWidth="2" opacity="0.8" />
      <Path d="M 22 36 L 30 56" stroke={secondaryColor} strokeWidth="2" opacity="0.8" />
      <Path
        d="M 12 56 Q 22 68 32 56 Z"
        fill="url(#goldGrad)"
        stroke={accentGold}
        strokeWidth="1.5"
      />

      {/* Right Scale: Cords & Golden Bowl */}
      <Path d="M 78 36 L 70 56" stroke={secondaryColor} strokeWidth="2" opacity="0.8" />
      <Path d="M 78 36 L 86 56" stroke={secondaryColor} strokeWidth="2" opacity="0.8" />
      <Path
        d="M 68 56 Q 78 68 88 56 Z"
        fill="url(#goldGrad)"
        stroke={accentGold}
        strokeWidth="1.5"
      />

      {/* Subtle Voice Waveform Accent (Highlighting Voice-First Nature) */}
      <Circle cx="50" cy="48" r="2.5" fill={primaryColor} />
      <Path
        d="M 43 48 Q 43 44 45 44"
        stroke={accentGold}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <Path
        d="M 57 48 Q 57 44 55 44"
        stroke={accentGold}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </Svg>
  );
};
