import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BadgeCheck, AlertTriangle } from 'lucide-react-native';
import { theme } from '../theme/tokens';
import { typography } from '../theme/typography';
import { useTranslation } from '../i18n';

interface VerifiedBadgeProps {
  status: 'VERIFIED' | 'UNVERIFIED';
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({ status }) => {
  const { lang, t } = useTranslation();
  const isVerified = status === 'VERIFIED';

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: isVerified ? theme.primaryTint : theme.dangerBg,
          borderColor: isVerified ? theme.primary : theme.dangerBorder,
        },
      ]}
      accessible={true}
      accessibilityRole="text"
      accessibilityLabel={isVerified ? t('result.verified') : 'Unverified'}
    >
      {isVerified ? (
        <BadgeCheck size={14} color={theme.primary} strokeWidth={2.2} style={styles.icon} />
      ) : (
        <AlertTriangle size={14} color={theme.dangerInk} strokeWidth={2.2} style={styles.icon} />
      )}
      <Text
        style={[
          typography.caption(lang),
          styles.text,
          { color: isVerified ? theme.primary : theme.dangerInk },
        ]}
      >
        {isVerified ? t('result.verified') : 'Unverified'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.chip,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});
