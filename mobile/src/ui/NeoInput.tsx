import React from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
import { typography } from '../theme/typography';
import { useTranslation } from '../i18n';

interface NeoInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rightSlot?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  editable?: boolean;
  accessibilityLabel?: string;
  onSubmitEditing?: () => void;
  secureTextEntry?: boolean;
  keyboardType?: any;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

export const NeoInput: React.FC<NeoInputProps> = ({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  rightSlot,
  style,
  editable = true,
  accessibilityLabel,
  onSubmitEditing,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
}) => {
  const { lang } = useTranslation();

  return (
    <View
      style={[
        styles.container,
        neo.pressed,
        multiline && styles.multilineContainer,
        style,
      ]}
    >
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.inkMuted + '90'}
        multiline={multiline}
        editable={editable}
        onSubmitEditing={onSubmitEditing}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={[
          styles.input,
          typography.body(lang),
          multiline && styles.multilineInput,
        ]}
        accessible={true}
        accessibilityLabel={accessibilityLabel || placeholder}
        allowFontScaling={true}
      />
      {rightSlot && <View style={styles.rightSlot}>{rightSlot}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: theme.radius.input,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.bg,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
    minHeight: 52,
  },
  multilineContainer: {
    minHeight: 110,
    alignItems: 'flex-start',
  },
  input: {
    flex: 1,
    padding: 0,
    margin: 0,
    color: theme.ink,
  },
  multilineInput: {
    minHeight: 86,
    textAlignVertical: 'top',
  },
  rightSlot: {
    marginLeft: 8,
    alignSelf: 'flex-end',
  },
});
