import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Pressable,
  Platform,
} from 'react-native';
import { Siren, Phone, ShieldCheck, X } from 'lucide-react-native';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
import { typography } from '../theme/typography';
import { useTranslation } from '../i18n';

interface EmergencySheetProps {
  visible: boolean;
  onClose: () => void;
}

export const EmergencySheet: React.FC<EmergencySheetProps> = ({ visible, onClose }) => {
  const { lang, t } = useTranslation();

  const handleCall = async (number: string) => {
    const url = `tel:${number}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        // Tablet or emulator fallback
      }
    } catch {
      // Fallback
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, neo.raised]} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <View style={[styles.sirenIcon, neo.raisedSm]}>
                <Siren size={24} color={theme.dangerInk} strokeWidth={2.2} />
              </View>
              <Text style={[typography.h2(lang), styles.title]}>
                {t('emergency.title')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, neo.raisedSm]}
              accessibilityRole="button"
              accessibilityLabel={t('action.close')}
            >
              <X size={20} color={theme.ink} />
            </TouchableOpacity>
          </View>

          <Text style={[typography.body(lang), styles.subtitle]}>
            {t('emergency.sub')}
          </Text>

          {/* Row 1: Police / Ambulance 112 */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleCall('112')}
            style={[styles.callRow, neo.raisedSm]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Call 112 for Police and Ambulance"
          >
            <View style={[styles.callIconTile, { backgroundColor: theme.dangerBg }]}>
              <Phone size={24} color={theme.dangerInk} />
            </View>
            <View style={styles.callContent}>
              <Text style={styles.callNumber}>112</Text>
              <Text style={[typography.body(lang), styles.callLabel]}>
                {t('emergency.police')}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Row 2: Free Legal Aid NALSA 15100 */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleCall('15100')}
            style={[styles.callRow, neo.raisedSm]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Call 15100 for Free legal aid NALSA"
          >
            <View style={[styles.callIconTile, { backgroundColor: theme.primaryTint }]}>
              <ShieldCheck size={24} color={theme.primary} />
            </View>
            <View style={styles.callContent}>
              <Text style={[styles.callNumber, { color: theme.primary }]}>15100</Text>
              <Text style={[typography.body(lang), styles.callLabel]}>
                {t('emergency.legal_aid')}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.disclaimerBox}>
            <Text style={[typography.caption(lang), styles.disclaimerText]}>
              {t('disclaimer.footer')}
            </Text>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 44, 34, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.bg,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 28,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sirenIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: theme.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  title: {
    fontSize: 22,
    color: theme.ink,
  },
  subtitle: {
    marginBottom: 20,
    color: theme.inkMuted,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
  },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 22,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
    marginBottom: 14,
    minHeight: 72,
  },
  callIconTile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  callContent: {
    flex: 1,
  },
  callNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.dangerInk,
    fontFamily: Platform.OS === 'ios' ? 'Helvetica Neue' : undefined,
  },
  callLabel: {
    fontSize: 14,
    color: theme.ink,
    marginTop: 2,
  },
  disclaimerBox: {
    marginTop: 10,
    alignItems: 'center',
  },
  disclaimerText: {
    fontSize: 12,
    color: theme.inkMuted,
    textAlign: 'center',
  },
});
