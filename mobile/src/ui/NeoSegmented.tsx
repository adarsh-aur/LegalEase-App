import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
import { typography } from '../theme/typography';
import { useTranslation } from '../i18n';

interface Option {
  label: string;
  value: string;
}

interface NeoSegmentedProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  style?: StyleProp<ViewStyle>;
}

export const NeoSegmented: React.FC<NeoSegmentedProps> = ({
  options,
  value,
  onChange,
  style,
}) => {
  const { lang } = useTranslation();

  return (
    <View style={[styles.container, neo.pressed, style]}>
      {options.map((opt) => {
        const isSelected = opt.value === value;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[
              styles.segment,
              isSelected && [styles.selectedSegment, neo.raisedSm],
            ]}
            accessible={true}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={opt.label}
          >
            <Text
              style={[
                typography.caption(lang),
                styles.segmentText,
                isSelected ? styles.selectedText : styles.unselectedText,
              ]}
              allowFontScaling={true}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.bg,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.outline,
    minHeight: 48,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  selectedSegment: {
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  segmentText: {
    fontWeight: '600',
  },
  selectedText: {
    color: theme.primary,
    fontWeight: '700',
  },
  unselectedText: {
    color: theme.inkMuted,
  },
});
