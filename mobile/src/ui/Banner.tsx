import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Info, AlertTriangle, AlertCircle, X } from 'lucide-react-native';
import { theme } from '../theme/tokens';
import { typography } from '../theme/typography';
import { useTranslation } from '../i18n';

interface BannerProps {
  tone?: 'info' | 'warn' | 'danger' | 'success';
  text: string;
  action?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  style?: ViewStyle;
}

export const Banner: React.FC<BannerProps> = ({
  tone = 'info',
  text,
  action,
  onAction,
  onDismiss,
  style,
}) => {
  const { lang } = useTranslation();

  let bg: string = theme.primaryTint;
  let border: string = theme.outline;
  let ink: string = theme.primary;
  let Icon = Info;

  if (tone === 'warn') {
    bg = '#FFFBEB';
    border = '#FDE68A';
    ink = theme.warning;
    Icon = AlertTriangle;
  } else if (tone === 'danger') {
    bg = theme.dangerBg;
    border = theme.dangerBorder;
    ink = theme.dangerInk;
    Icon = AlertCircle;
  } else if (tone === 'success') {
    bg = theme.primaryTint;
    border = theme.success;
    ink = theme.success;
    Icon = Info;
  }

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: bg, borderColor: border },
        style,
      ]}
      accessible={true}
      accessibilityRole="alert"
    >
      <Icon size={18} color={ink} strokeWidth={2.2} style={styles.icon} />
      <View style={styles.content}>
        <Text
          style={[typography.caption(lang), styles.text, { color: theme.ink }]}
          allowFontScaling={true}
        >
          {text}
        </Text>
        {action && onAction && (
          <TouchableOpacity
            onPress={onAction}
            style={styles.actionBtn}
            accessibilityRole="button"
            accessibilityLabel={action}
          >
            <Text
              style={[
                typography.caption(lang),
                styles.actionText,
                { color: ink },
              ]}
            >
              {action}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      {onDismiss && (
        <TouchableOpacity
          onPress={onDismiss}
          style={styles.dismissBtn}
          accessibilityRole="button"
          accessibilityLabel="Dismiss banner"
        >
          <X size={16} color={theme.inkMuted} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginVertical: 6,
    width: '100%',
  },
  icon: {
    marginRight: 10,
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  text: {
    lineHeight: 20,
  },
  actionBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  actionText: {
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  dismissBtn: {
    padding: 4,
    marginLeft: 6,
  },
});
