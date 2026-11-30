import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Scale,
  ShieldCheck,
  CheckCircle,
  Building2,
  Briefcase,
  LogIn,
  LogOut,
  UserPlus,
  Search,
  Mail,
  Lock,
  Phone,
  FileCheck,
  User,
} from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoInput } from '@/ui/NeoInput';
import { NeoButton } from '@/ui/NeoButton';
import { NeoCard } from '@/ui/NeoCard';
import { NeoSegmented } from '@/ui/NeoSegmented';
import { Banner } from '@/ui/Banner';
import { useTranslation } from '@/i18n';
import { useSettingsStore, LawyerProfile } from '@/state/settings';
import { soundEffects } from '@/audio/sounds';
import { registerLawyer, loginLawyer, logoutLawyer, searchLawyers } from '@/api/endpoints';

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

export default function LawyerAuthScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const setLawyerProfile = useSettingsStore((s) => s.setLawyerProfile);
  const clearLawyerProfile = useSettingsStore((s) => s.clearLawyerProfile);
  const existingProfile = useSettingsStore((s) => s.lawyerProfile);

  const [activeTab, setActiveTab] = useState<'login' | 'signup' | 'profile' | 'directory'>(
    existingProfile ? 'profile' : 'login'
  );

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup form state
  const [fullName, setFullName] = useState('');
  const [barEnrollmentNo, setBarEnrollmentNo] = useState('');
  const [stateBarCouncil, setStateBarCouncil] = useState(STATE_BARS[0]);
  const [yearOfEnrollment, setYearOfEnrollment] = useState('2020');
  const [primaryPracticeArea, setPrimaryPracticeArea] = useState(PRACTICE_AREAS[0]);
  const [primaryCourt, setPrimaryCourt] = useState('High Court');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPassword, setContactPassword] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [bio, setBio] = useState('');

  // Directory search state
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [directoryResults, setDirectoryResults] = useState<any[]>([]);
  const [searchingDirectory, setSearchingDirectory] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Handle Login
  const handleLogin = async () => {
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await loginLawyer({
        email: loginEmail.trim(),
        password: loginPassword.trim(),
      });

      const profile: LawyerProfile = {
        fullName: res.lawyer.full_name,
        barEnrollmentNo: res.lawyer.bar_enrollment_no,
        stateBarCouncil: res.lawyer.state_bar_council,
        yearOfEnrollment: res.lawyer.year_of_enrollment || '2020',
        primaryPracticeArea: res.lawyer.primary_practice_area || 'Constitutional Law & Writs',
        primaryCourt: res.lawyer.primary_court || 'High Court',
        contactEmail: res.lawyer.email,
        contactPhone: res.lawyer.contact_phone || '',
        registrationDate: new Date().toISOString(),
        isVerified: true,
        status: 'VERIFIED',
      };

      await setLawyerProfile(profile);
      soundEffects.play('success');
      setLoading(false);
      setActiveTab('profile');
      setSuccessMessage('Successfully logged in as verified advocate.');
    } catch (err: any) {
      setLoading(false);
      setErrorMessage(err.message || 'Login failed. Please check your credentials.');
    }
  };

  // Handle Signup / Registration
  const handleRegister = async () => {
    if (!fullName.trim() || !barEnrollmentNo.trim() || !contactEmail.trim() || !contactPassword.trim()) {
      setErrorMessage('Please fill in your full name, email, password, and Bar enrollment number.');
      return;
    }

    if (barEnrollmentNo.trim().length < 4) {
      setErrorMessage('Please enter a valid Bar Council enrollment number (e.g. D/1420/2018).');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await registerLawyer({
        full_name: fullName.trim(),
        email: contactEmail.trim(),
        password: contactPassword.trim(),
        bar_enrollment_no: barEnrollmentNo.trim().toUpperCase(),
        state_bar_council: stateBarCouncil,
        year_of_enrollment: yearOfEnrollment.trim() || '2020',
        primary_practice_area: primaryPracticeArea,
        primary_court: primaryCourt.trim() || 'High Court',
        contact_phone: contactPhone.trim(),
        bio: bio.trim(),
      });

      const profile: LawyerProfile = {
        fullName: res.lawyer.full_name,
        barEnrollmentNo: res.lawyer.bar_enrollment_no,
        stateBarCouncil: res.lawyer.state_bar_council,
        yearOfEnrollment: res.lawyer.year_of_enrollment || '2020',
        primaryPracticeArea: res.lawyer.primary_practice_area || 'Constitutional Law & Writs',
        primaryCourt: res.lawyer.primary_court || 'High Court',
        contactEmail: res.lawyer.email,
        contactPhone: res.lawyer.contact_phone || '',
        registrationDate: new Date().toISOString(),
        isVerified: true,
        status: 'VERIFIED',
      };

      await setLawyerProfile(profile);
      soundEffects.play('success');
      setLoading(false);
      setActiveTab('profile');
      setSuccessMessage('Advocate account registered and indexed in Lawyer Vector DB.');
    } catch (err: any) {
      setLoading(false);
      setErrorMessage(err.message || 'Registration failed. Email or enrollment may already be registered.');
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    setLoading(true);
    try {
      await logoutLawyer();
    } catch {}
    await clearLawyerProfile();
    setLoading(false);
    setActiveTab('login');
    setSuccessMessage('Logged out successfully.');
  };

  // Handle Directory Vector Search
  const handleDirectorySearch = async () => {
    if (directoryQuery.trim().length < 2) return;
    setSearchingDirectory(true);
    setErrorMessage(null);
    try {
      const res = await searchLawyers(directoryQuery.trim());
      setDirectoryResults(res.results || []);
    } catch (err: any) {
      setErrorMessage(err.message || 'Directory search failed.');
    } finally {
      setSearchingDirectory(false);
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
          <Text style={[typography.h2(lang), styles.title]}>Advocate Portal</Text>
          <View style={{ width: 38 }} />
        </View>

        {/* Tab switcher */}
        <View style={{ marginBottom: 14 }}>
          {existingProfile ? (
            <NeoSegmented
              options={[
                { value: 'profile', label: 'My Profile' },
                { value: 'directory', label: 'Vector Directory' },
              ]}
              value={activeTab === 'directory' ? 'directory' : 'profile'}
              onChange={(v) => {
                setActiveTab(v as any);
                setErrorMessage(null);
              }}
            />
          ) : (
            <NeoSegmented
              options={[
                { value: 'login', label: 'Log In' },
                { value: 'signup', label: 'Sign Up (Enroll)' },
                { value: 'directory', label: 'Search Directory' },
              ]}
              value={activeTab === 'signup' ? 'signup' : activeTab === 'directory' ? 'directory' : 'login'}
              onChange={(v) => {
                setActiveTab(v as any);
                setErrorMessage(null);
              }}
            />
          )}
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {errorMessage && <Banner tone="danger" text={errorMessage} onDismiss={() => setErrorMessage(null)} />}
          {successMessage && <Banner tone="info" text={successMessage} onDismiss={() => setSuccessMessage(null)} />}

          {/* TAB: PROFILE (when logged in) */}
          {activeTab === 'profile' && existingProfile && (
            <View>
              <NeoCard style={styles.heroCard}>
                <View style={styles.heroIconBox}>
                  <ShieldCheck size={28} color={theme.primary} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong('en'), styles.heroTitle]}>
                    ⚖️ {existingProfile.fullName}
                  </Text>
                  <Text style={[typography.caption('en'), { color: theme.primary, fontWeight: '700' }]}>
                    Enrolled Advocate · {existingProfile.stateBarCouncil}
                  </Text>
                </View>
              </NeoCard>

              <NeoCard style={{ padding: theme.spacing.lg, marginBottom: 16 }}>
                <Text style={[typography.sectionLabel('en'), { color: theme.ink, marginBottom: 12 }]}>
                  Bar Credentials & Practice Details
                </Text>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Bar Enrollment No:</Text>
                  <Text style={styles.detailValue}>{existingProfile.barEnrollmentNo}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Primary Court:</Text>
                  <Text style={styles.detailValue}>{existingProfile.primaryCourt}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Practice Area:</Text>
                  <Text style={styles.detailValue}>{existingProfile.primaryPracticeArea}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Year of Enrollment:</Text>
                  <Text style={styles.detailValue}>{existingProfile.yearOfEnrollment}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Email:</Text>
                  <Text style={styles.detailValue}>{existingProfile.contactEmail}</Text>
                </View>

                {existingProfile.contactPhone ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Phone:</Text>
                    <Text style={styles.detailValue}>{existingProfile.contactPhone}</Text>
                  </View>
                ) : null}
              </NeoCard>

              <NeoButton
                label="Log Out of Advocate Account"
                icon={LogOut}
                tone="danger"
                loading={loading}
                onPress={handleLogout}
                style={{ minHeight: 48, marginBottom: 12 }}
              />

              <NeoButton
                label="Go to Legal Research"
                icon={Scale}
                tone="primary"
                onPress={() => router.replace('/lawyer')}
                style={{ minHeight: 48 }}
              />
            </View>
          )}

          {/* TAB: LOGIN */}
          {activeTab === 'login' && !existingProfile && (
            <View>
              <NeoCard style={styles.heroCard}>
                <View style={styles.heroIconBox}>
                  <LogIn size={26} color={theme.primary} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong('en'), styles.heroTitle]}>
                    Advocate Sign In
                  </Text>
                  <Text style={[typography.caption('en'), styles.heroSub]}>
                    Access verified Indian case law, citation analysis, and lawyer vector directory.
                  </Text>
                </View>
              </NeoCard>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Email Address</Text>
                <NeoInput
                  value={loginEmail}
                  onChangeText={setLoginEmail}
                  placeholder="advocate@barcouncil.in"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Password</Text>
                <NeoInput
                  value={loginPassword}
                  onChangeText={setLoginPassword}
                  placeholder="••••••••"
                  secureTextEntry={true}
                  onSubmitEditing={handleLogin}
                />
              </View>

              <NeoButton
                label="Sign In as Advocate"
                icon={LogIn}
                tone="primary"
                loading={loading}
                onPress={handleLogin}
                style={{ minHeight: 50, marginTop: 8 }}
              />

              <TouchableOpacity
                onPress={() => setActiveTab('signup')}
                style={{ paddingVertical: 14, alignItems: 'center' }}
              >
                <Text style={[typography.caption('en'), { color: theme.primary, fontWeight: '700' }]}>
                  New Advocate? Enroll & Create Account →
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* TAB: SIGNUP */}
          {activeTab === 'signup' && !existingProfile && (
            <View>
              <NeoCard style={styles.heroCard}>
                <View style={styles.heroIconBox}>
                  <Scale size={26} color={theme.primary} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong('en'), styles.heroTitle]}>
                    Advocate Enrollment & Vector DB
                  </Text>
                  <Text style={[typography.caption('en'), styles.heroSub]}>
                    Register your Bar Council credentials. Information is stored in our dedicated lawyer vector DB for verified citation discovery.
                  </Text>
                </View>
              </NeoCard>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Full Legal Name</Text>
                <NeoInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g. Adv. Rajesh Sharma"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Email (Login Identity)</Text>
                <NeoInput
                  value={contactEmail}
                  onChangeText={setContactEmail}
                  placeholder="rajesh@law.in"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Password</Text>
                <NeoInput
                  value={contactPassword}
                  onChangeText={setContactPassword}
                  placeholder="At least 6 characters"
                  secureTextEntry={true}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Bar Enrollment Number</Text>
                <NeoInput
                  value={barEnrollmentNo}
                  onChangeText={setBarEnrollmentNo}
                  placeholder="e.g. D/1420/2018 or WB/982/2016"
                  autoCapitalize="characters"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>State Bar Council</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                  {STATE_BARS.map((bar) => (
                    <TouchableOpacity
                      key={bar}
                      onPress={() => setStateBarCouncil(bar)}
                      style={[
                        styles.chipBtn,
                        stateBarCouncil === bar && styles.chipBtnSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          stateBarCouncil === bar && styles.chipTextSelected,
                        ]}
                      >
                        {bar}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Primary Practice Area</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                  {PRACTICE_AREAS.map((area) => (
                    <TouchableOpacity
                      key={area}
                      onPress={() => setPrimaryPracticeArea(area)}
                      style={[
                        styles.chipBtn,
                        primaryPracticeArea === area && styles.chipBtnSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          primaryPracticeArea === area && styles.chipTextSelected,
                        ]}
                      >
                        {area}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Primary Court of Practice</Text>
                <NeoInput
                  value={primaryCourt}
                  onChangeText={setPrimaryCourt}
                  placeholder="e.g. Supreme Court of India / High Court of Delhi"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Phone Number</Text>
                <NeoInput
                  value={contactPhone}
                  onChangeText={setContactPhone}
                  placeholder="+91 98765 43210"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[typography.sectionLabel('en'), styles.fieldLabel]}>Professional Bio / Specialization</Text>
                <NeoInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Specialization in writ petitions, bail matters, consumer disputes..."
                />
              </View>

              <NeoButton
                label="Sign Up & Store in Vector DB"
                icon={UserPlus}
                tone="primary"
                loading={loading}
                onPress={handleRegister}
                style={{ minHeight: 50, marginTop: 10 }}
              />
            </View>
          )}

          {/* TAB: DIRECTORY VECTOR SEARCH */}
          {activeTab === 'directory' && (
            <View>
              <NeoCard style={styles.heroCard}>
                <View style={styles.heroIconBox}>
                  <Search size={26} color={theme.primary} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong('en'), styles.heroTitle]}>
                    Lawyer Vector Database
                  </Text>
                  <Text style={[typography.caption('en'), styles.heroSub]}>
                    Semantic search across enrolled advocates, specializations, and jurisdictions powered by Chroma vector embeddings.
                  </Text>
                </View>
              </NeoCard>

              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <NeoInput
                    value={directoryQuery}
                    onChangeText={setDirectoryQuery}
                    placeholder="Search by practice area, court, topic..."
                    onSubmitEditing={handleDirectorySearch}
                  />
                </View>
                <NeoButton
                  label="Search"
                  icon={Search}
                  tone="primary"
                  loading={searchingDirectory}
                  onPress={handleDirectorySearch}
                  style={{ minWidth: 90 }}
                />
              </View>

              {directoryResults.map((item) => (
                <NeoCard key={item.lawyer_id} style={{ padding: theme.spacing.md, marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={[typography.bodyStrong('en'), { color: theme.ink }]}>
                      ⚖️ {item.full_name}
                    </Text>
                    <View style={styles.scorePill}>
                      <Text style={styles.scorePillText}>
                        {Math.round((item.score || 0) * 100)}% match
                      </Text>
                    </View>
                  </View>

                  <Text style={[typography.caption('en'), { color: theme.primary, fontWeight: '600', marginTop: 4 }]}>
                    {item.primary_practice_area} · {item.primary_court}
                  </Text>
                  <Text style={[typography.caption('en'), { color: theme.subtleSlate, marginTop: 2 }]}>
                    Bar: {item.bar_enrollment_no} ({item.state_bar_council})
                  </Text>
                  {item.email ? (
                    <Text style={[typography.caption('en'), { color: theme.inkMuted, marginTop: 4 }]}>
                      ✉️ {item.email} {item.contact_phone ? `· 📞 ${item.contact_phone}` : ''}
                    </Text>
                  ) : null}
                </NeoCard>
              ))}

              {directoryResults.length === 0 && !searchingDirectory && directoryQuery.length >= 2 && (
                <Text style={[typography.caption('en'), { color: theme.inkMuted, textAlign: 'center', marginTop: 14 }]}>
                  No matching advocates found for this query in the vector database.
                </Text>
              )}
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
  },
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
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.outline,
  },
  title: {
    color: theme.ink,
    flex: 1,
    textAlign: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.lg,
    marginBottom: 14,
    backgroundColor: theme.primaryTint,
    borderColor: theme.outline,
    borderWidth: 1,
  },
  heroIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.cardSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  heroTitle: {
    color: theme.ink,
    fontSize: 16,
  },
  heroSub: {
    color: theme.inkMuted,
    lineHeight: 18,
    marginTop: 2,
  },
  formGroup: {
    marginBottom: 12,
  },
  fieldLabel: {
    color: theme.ink,
    marginBottom: 6,
    fontWeight: '600',
  },
  chipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: theme.cardSurface,
    borderWidth: 1,
    borderColor: theme.outline,
    marginRight: 8,
  },
  chipBtnSelected: {
    backgroundColor: theme.primary,
    borderColor: theme.primary,
  },
  chipText: {
    fontSize: 12,
    color: theme.ink,
    fontWeight: '500',
  },
  chipTextSelected: {
    color: theme.white,
    fontWeight: '700',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.outline,
  },
  detailLabel: {
    fontSize: 13,
    color: theme.inkMuted,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    color: theme.ink,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  scorePill: {
    backgroundColor: theme.primaryTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.primary,
  },
  scorePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.primary,
  },
});
