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
  ScrollView,
} from 'react-native';
import {
  Siren,
  Phone,
  ShieldCheck,
  X,
  ExternalLink,
  Globe,
  AlertOctagon,
  Scale,
} from 'lucide-react-native';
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

  const handleCallOrWeb = async (number: string, webUrl: string) => {
    if (Platform.OS === 'web') {
      // In web browser: open official government grievance portal
      window.open(webUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    // On mobile phone: open native phone dialer with number pre-dialed
    const telUrl = `tel:${number}`;
    try {
      const supported = await Linking.canOpenURL(telUrl);
      if (supported) {
        await Linking.openURL(telUrl);
      } else {
        await Linking.openURL(webUrl);
      }
    } catch {
      await Linking.openURL(webUrl);
    }
  };

  const openPortal = (url: string) => {
    Linking.openURL(url).catch(() => {});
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
            {Platform.OS === 'web'
              ? 'Connect directly to official Government emergency services and statutory legal grievance portals.'
              : t('emergency.sub')}
          </Text>

          <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
            {/* Primary Action 1: Police / Ambulance 112 */}
            <View style={[styles.cardWrapper, neo.raisedSm]}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleCallOrWeb('112', 'https://112.gov.in/')}
                style={styles.mainCallRow}
                accessibilityRole="button"
                accessibilityLabel="Call 112 for Police and Ambulance or open portal"
              >
                <View style={[styles.callIconTile, { backgroundColor: theme.dangerBg }]}>
                  <Phone size={22} color={theme.dangerInk} />
                </View>
                <View style={styles.callContent}>
                  <Text style={styles.callNumber}>112</Text>
                  <Text style={[typography.body(lang), styles.callLabel]}>
                    {t('emergency.police')}
                  </Text>
                </View>
                <View style={styles.actionPill}>
                  <Text style={styles.actionPillText}>
                    {Platform.OS === 'web' ? 'Open Portal ↗' : 'Dial 112'}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openPortal('https://112.gov.in/')}
                style={styles.portalSubRow}
              >
                <Globe size={14} color={theme.subtleSlate} style={{ marginRight: 6 }} />
                <Text style={styles.portalSubText}>Visit 112.gov.in (National ERSS Portal)</Text>
              </TouchableOpacity>
            </View>

            {/* Primary Action 2: Free Legal Aid NALSA 15100 */}
            <View style={[styles.cardWrapper, neo.raisedSm]}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleCallOrWeb('15100', 'https://nalsa.gov.in/')}
                style={styles.mainCallRow}
                accessibilityRole="button"
                accessibilityLabel="Call 15100 for NALSA Free Legal Aid or open portal"
              >
                <View style={[styles.callIconTile, { backgroundColor: theme.primaryTint }]}>
                  <ShieldCheck size={22} color={theme.primary} />
                </View>
                <View style={styles.callContent}>
                  <Text style={[styles.callNumber, { color: theme.primary }]}>15100</Text>
                  <Text style={[typography.body(lang), styles.callLabel]}>
                    {t('emergency.legal_aid')}
                  </Text>
                </View>
                <View style={[styles.actionPill, { backgroundColor: theme.primaryTint }]}>
                  <Text style={[styles.actionPillText, { color: theme.primary }]}>
                    {Platform.OS === 'web' ? 'Open NALSA ↗' : 'Dial 15100'}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openPortal('https://nalsa.gov.in/')}
                style={styles.portalSubRow}
              >
                <Globe size={14} color={theme.primary} style={{ marginRight: 6 }} />
                <Text style={[styles.portalSubText, { color: theme.primary }]}>
                  Visit nalsa.gov.in (National Legal Services Authority)
                </Text>
              </TouchableOpacity>
            </View>

            {/* Additional Statutory Portals */}
            <Text style={[typography.sectionLabel(lang), styles.sectionLabel]}>
              Official Complaint & Grievance Portals
            </Text>

            <TouchableOpacity
              onPress={() => openPortal('https://cybercrime.gov.in/')}
              style={[styles.portalTile, neo.flat]}
              accessibilityRole="link"
            >
              <AlertOctagon size={18} color="#991B1B" style={{ marginRight: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong('en'), { fontSize: 13, color: theme.ink }]}>
                  National Cyber Crime Reporting Portal
                </Text>
                <Text style={[typography.caption('en'), { color: theme.subtleSlate, fontSize: 11 }]}>
                  Report online fraud, UPI scams, and cyber offenses (cybercrime.gov.in)
                </Text>
              </View>
              <ExternalLink size={16} color={theme.subtleSlate} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => openPortal('https://consumerhelpline.gov.in/')}
              style={[styles.portalTile, neo.flat]}
              accessibilityRole="link"
            >
              <Scale size={18} color={theme.primary} style={{ marginRight: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong('en'), { fontSize: 13, color: theme.ink }]}>
                  National Consumer Helpline (NCH - 1915)
                </Text>
                <Text style={[typography.caption('en'), { color: theme.subtleSlate, fontSize: 11 }]}>
                  File consumer complaints against deficient goods & services
                </Text>
              </View>
              <ExternalLink size={16} color={theme.subtleSlate} />
            </TouchableOpacity>
          </ScrollView>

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
    backgroundColor: 'rgba(15, 23, 42, 0.60)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.white,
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
    marginBottom: 16,
    color: theme.inkMuted,
    lineHeight: 20,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
  },
  cardWrapper: {
    backgroundColor: theme.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.outline,
    marginBottom: 14,
    overflow: 'hidden',
  },
  mainCallRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  callIconTile: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  callContent: {
    flex: 1,
  },
  callNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.dangerInk,
  },
  callLabel: {
    fontSize: 13,
    color: theme.ink,
    marginTop: 2,
  },
  actionPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.chip,
    backgroundColor: theme.dangerBg,
  },
  actionPillText: {
    color: theme.dangerInk,
    fontWeight: '700',
    fontSize: 12,
  },
  portalSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: theme.outline,
  },
  portalSubText: {
    fontSize: 11,
    color: theme.subtleSlate,
    fontWeight: '600',
  },
  sectionLabel: {
    color: theme.label,
    marginTop: 6,
    marginBottom: 10,
  },
  portalTile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    marginBottom: 8,
    backgroundColor: theme.white,
  },
  disclaimerBox: {
    marginTop: 12,
    alignItems: 'center',
  },
  disclaimerText: {
    fontSize: 12,
    color: theme.inkMuted,
    textAlign: 'center',
  },
});
