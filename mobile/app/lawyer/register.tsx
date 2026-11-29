import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Scale,
  ShieldCheck,
  CheckCircle,
  FileCheck,
  Building2,
  Briefcase,
} from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { NeoCard } from '@/ui/NeoCard';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore, LawyerProfile } from '@/state/settings';
import { soundEffects } from '@/audio/sounds';

const STATE_BARS = [
  'Bar Council of Delhi',
  'Bar Council of Maharashtra & Goa',
  'Bar Council of Karnataka',
  'Bar Council of Tamil Nadu',
  'Bar Council of West Bengal',
  'Bar Council of Uttar Pradesh',
  'Bar Council of Kerala',
  'Bar Council of Gujarat',
  'Other State Bar Council',
];

const PRACTICE_AREAS = [
  'Constitutional Law & Writs',
  'Criminal Defense & Bails',
  'Civil & Property Disputes',
  'Consumer Protection & RERA',
  'Corporate & Commercial',
  'Labor & Employment',
];

export default function LawyerRegisterScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const setLawyerProfile = useSettingsStore((s) => s.setLawyerProfile);
  const existingProfile = useSettingsStore((s) => s.lawyerProfile);

  const [fullName, setFullName] = useState(existingProfile?.fullName || '');
  const [barEnrollmentNo, setBarEnrollmentNo] = useState(existingProfile?.barEnrollmentNo || '');
  const [stateBarCouncil, setStateBarCouncil] = useState(existingProfile?.stateBarCouncil || STATE_BARS[0]);
  const [yearOfEnrollment, setYearOfEnrollment] = useState(existingProfile?.yearOfEnrollment || '2020');
  const [primaryPracticeArea, setPrimaryPracticeArea] = useState(existingProfile?.primaryPracticeArea || PRACTICE_AREAS[0]);
  const [primaryCourt, setPrimaryCourt] = useState(existingProfile?.primaryCourt || 'High Court');
  const [contactEmail, setContactEmail] = useState(existingProfile?.contactEmail || '');
  const [contactPhone, setContactPhone] = useState(existingProfile?.contactPhone || '');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRegister = async () => {
    if (!fullName.trim() || !barEnrollmentNo.trim()) {
      setErrorMessage('Please provide your full legal name and Bar Council enrollment number.');
      return;
    }

    if (barEnrollmentNo.trim().length < 4) {
      setErrorMessage('Please enter a valid Bar Council enrollment number (e.g. D/1420/2018).');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const profile: LawyerProfile = {
        fullName: fullName.trim(),
        barEnrollmentNo: barEnrollmentNo.trim().toUpperCase(),
        stateBarCouncil,
        yearOfEnrollment: yearOfEnrollment.trim() || '2020',
        primaryPracticeArea,
        primaryCourt: primaryCourt.trim() || 'High Court',
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        registrationDate: new Date().toISOString(),
        isVerified: false,
        status: 'PROVISIONAL',
      };

      await setLawyerProfile(profile);
      soundEffects.play('success');
      setLoading(false);
      router.replace('/lawyer');
    } catch (err: any) {
      setLoading(false);
      setErrorMessage(err.message || 'Failed to save lawyer registration.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={theme.ink} />
          </TouchableOpacity>
          <Text style={[typography.h2(lang), styles.title]}>
            Advocate Enrollment
          </Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Trust Banner */}
          <NeoCard style={styles.heroCard}>
            <View style={styles.heroIconBox}>
              <Scale size={24} color={theme.primary} strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyStrong('en'), styles.heroTitle]}>
                Legal Professional Gateway
              </Text>
              <Text style={[typography.caption('en'), styles.heroSub]}>
                Enroll your Bar Council credentials to access our verified constitutional dataset, case precedents, and citation verification suite.
              </Text>
            </View>
          </NeoCard>

          {errorMessage && <Banner tone="danger" text={errorMessage} />}

          {/* Form Fields */}
          <View style={styles.formGroup}>
            <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>
              Full Name (As on Bar Council Identity Card)
            </Text>
            <NeoInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g. Adv. Rajesh Sharma"
              accessibilityLabel="Full legal name"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>
              Bar Council Enrollment Number
            </Text>
            <NeoInput
              value={barEnrollmentNo}
              onChangeText={setBarEnrollmentNo}
              placeholder="e.g. D/1420/2018 or MAH/3512/2016"
              accessibilityLabel="Bar Council enrollment number"
            />
            <Text style={[typography.caption('en'), styles.hint]}>
              Used for automated verification against Bar Council registries.
            </Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>
              State Bar Council
            </Text>
            <View style={styles.chipGrid}>
              {STATE_BARS.map((bar) => {
                const isSelected = stateBarCouncil === bar;
                return (
                  <TouchableOpacity
                    key={bar}
                    onPress={() => setStateBarCouncil(bar)}
                    style={[
                      styles.stateChip,
                      isSelected ? styles.stateChipSelected : neo.raisedSm,
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption('en'),
                        isSelected ? styles.chipTextSelected : styles.chipTextUnselected,
                      ]}
                    >
                      {bar}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>
              Primary Practice Area
            </Text>
            <View style={styles.chipGrid}>
              {PRACTICE_AREAS.map((area) => {
                const isSelected = primaryPracticeArea === area;
                return (
                  <TouchableOpacity
                    key={area}
                    onPress={() => setPrimaryPracticeArea(area)}
                    style={[
                      styles.stateChip,
                      isSelected ? styles.stateChipSelected : neo.raisedSm,
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption('en'),
                        isSelected ? styles.chipTextSelected : styles.chipTextUnselected,
                      ]}
                    >
                      {area}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>
                Primary Court
              </Text>
              <NeoInput
                value={primaryCourt}
                onChangeText={setPrimaryCourt}
                placeholder="e.g. High Court / Supreme Court"
                accessibilityLabel="Primary court jurisdiction"
              />
            </View>
            <View style={{ width: 110 }}>
              <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>
                Year
              </Text>
              <NeoInput
                value={yearOfEnrollment}
                onChangeText={setYearOfEnrollment}
                placeholder="2020"
                accessibilityLabel="Enrollment year"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>
              Official Email & Phone (Optional)
            </Text>
            <NeoInput
              value={contactEmail}
              onChangeText={setContactEmail}
              placeholder="advocate@chamber.in"
              accessibilityLabel="Contact email"
              style={{ marginBottom: 8 }}
            />
            <NeoInput
              value={contactPhone}
              onChangeText={setContactPhone}
              placeholder="+91 98765 43210"
              accessibilityLabel="Contact phone"
            />
          </View>

          {/* Verification Protocol Notice */}
          <View style={styles.noticeBox}>
            <ShieldCheck size={18} color={theme.goldAccent} style={{ marginRight: 8 }} />
            <Text style={[typography.caption('en'), styles.noticeText]}>
              Your registration is granted <Text style={{ fontWeight: '700' }}>Provisional Access</Text> immediately. Official credentials will be verified against the state enrollment rolls.
            </Text>
          </View>

          {/* Action */}
          <NeoButton
            label={loading ? 'Registering...' : 'Enroll & Access Legal Suite'}
            icon={FileCheck}
            tone="primary"
            loading={loading}
            onPress={handleRegister}
            style={styles.submitBtn}
          />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.bg },
  container: { flex: 1, padding: theme.spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
  },
  title: { color: theme.ink, flex: 1, textAlign: 'center' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 48 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.lg,
    marginBottom: 20,
    backgroundColor: theme.white,
  },
  heroIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: theme.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  heroTitle: { color: theme.ink, fontSize: 16, marginBottom: 4 },
  heroSub: { color: theme.inkMuted, lineHeight: 18 },
  formGroup: { marginBottom: 18 },
  formRow: { flexDirection: 'row', marginBottom: 18 },
  fieldLabel: { color: theme.inkMuted, marginBottom: 8, fontSize: 13 },
  hint: { color: theme.subtleSlate, marginTop: 4, fontSize: 11 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stateChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.chip,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  stateChipSelected: {
    backgroundColor: theme.primary,
    borderColor: theme.primary,
  },
  chipTextSelected: {
    color: theme.white,
    fontWeight: '700',
    fontSize: 12,
  },
  chipTextUnselected: {
    color: theme.ink,
    fontSize: 12,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.goldTint,
    borderRadius: 14,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.goldAccent + '40',
  },
  noticeText: {
    color: '#78350F',
    lineHeight: 18,
    flex: 1,
    fontSize: 12,
  },
  submitBtn: {
    minHeight: 54,
  },
});
