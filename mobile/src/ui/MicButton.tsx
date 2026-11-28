import React, { useEffect, useRef } from 'react';
import {
  TouchableOpacity,
  View,
  ActivityIndicator,
  Animated,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { Mic, Square, MicOff } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';

export type MicState = 'idle' | 'recording' | 'processing' | 'disabled';

interface MicButtonProps {
  state: MicState;
  onPress: () => void;
  size?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const MicButton: React.FC<MicButtonProps> = ({
  state = 'idle',
  onPress,
  size = 120,
  style,
  accessibilityLabel,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;
    if (state === 'recording') {
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.14,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1.0,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
    } else {
      pulseAnim.setValue(1);
    }

    return () => {
      if (animation) animation.stop();
    };
  }, [state, pulseAnim]);

  const handlePress = () => {
    if (state === 'disabled') return;
    try {
      Haptics.impactAsync(
        state === 'recording'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light
      ).catch(() => {});
    } catch {}
    onPress();
  };

  const isRecording = state === 'recording';
  const isProcessing = state === 'processing';
  const isDisabled = state === 'disabled';

  let defaultA11yLabel = 'Tap to speak';
  if (isRecording) defaultA11yLabel = 'Recording, tap to stop';
  if (isProcessing) defaultA11yLabel = 'Processing audio';
  if (isDisabled) defaultA11yLabel = 'Microphone unavailable';

  return (
    <View style={[styles.wrapper, { width: size + 24, height: size + 24 }]}>
      {isRecording && (
        <Animated.View
          style={[
            styles.pulseRing,
            {
              width: size + 20,
              height: size + 20,
              borderRadius: (size + 20) / 2,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />
      )}
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={handlePress}
        disabled={isDisabled || isProcessing}
        style={[
          styles.button,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: isRecording ? theme.dangerInk : theme.primary,
          },
          isRecording ? neo.pressed : neo.primaryRaised,
          isDisabled && styles.disabled,
          style,
        ]}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || defaultA11yLabel}
        accessibilityState={{
          busy: isProcessing,
          disabled: isDisabled,
        }}
      >
        {isProcessing ? (
          <ActivityIndicator color={theme.white} size="large" />
        ) : isRecording ? (
          <Square size={Math.round(size * 0.36)} color={theme.white} fill={theme.white} />
        ) : isDisabled ? (
          <MicOff size={Math.round(size * 0.42)} color={theme.white} />
        ) : (
          <Mic size={Math.round(size * 0.46)} color={theme.white} strokeWidth={2.2} />
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: 'rgba(159, 7, 18, 0.35)',
    backgroundColor: 'rgba(254, 242, 242, 0.4)',
  },
  disabled: {
    opacity: 0.55,
  },
});
