import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Clipboard,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Copy, FileText, CheckCircle, Volume2, PlusSquare } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { NeoCard } from '@/ui/NeoCard';
import { NeoButton } from '@/ui/NeoButton';
import { Banner } from '@/ui/Banner';
import { VerifiedBadge } from '@/ui/VerifiedBadge';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore, BriefItem } from '@/state/session';
import { getConstitutionArticle, getCaseRecord, requestTts } from '@/api/endpoints';
import { fixHost } from '@/api/client';
import { speakWithDeviceTts } from '@/audio/clientTts';
import { LegalAudioPlayer } from '@/audio/player';
import { ConstitutionHit, CaseHit } from '@/api/types';

type RecordType = 'constitution' | 'case';

export default function LawyerRecordScreen() {
  const router = useRouter();
  const { lang } = useTranslation();
  const { type, id } = useLocalSearchParams<{ type: RecordType; id: string }>();
  const userId = useSettingsStore((s) => s.userId);
  const speakingRate = useSettingsStore((s) => s.speakingRate);
  const addBriefItem = useSessionStore((s) => s.addBriefItem);
  const briefItems = useSessionStore((s) => s.briefItems);

  const [record, setRecord] = useState<ConstitutionHit | CaseHit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inBrief, setInBrief] = useState(false);

  const player = React.useRef(new LegalAudioPlayer((p) => setTtsPlaying(p)));

  useEffect(() => {
    if (!id || !type) return;
    setLoading(true);
    const fetch = type === 'constitution'
      ? getConstitutionArticle(id)
      : getCaseRecord(id);

    fetch
      .then((r) => {
        setRecord(r);
        const bid = type === 'constitution' ? (r as ConstitutionHit).article_no : (r as CaseHit).record_id;
        setInBrief(briefItems.some((b) => b.id === `${type}:${bid}`));
      })
      .catch((err) => setError(err.status === 404 ? 'Not in the verified dataset.' : err.message || 'Failed to load record.'))
      .finally(() => setLoading(false));
  }, [id, type]);

  const getTitle = () => {
    if (!record) return '';
    if (type === 'constitution') {
      const h = record as ConstitutionHit;
      return `Article ${h.article_no} — ${h.title}`;
    }
    const c = record as CaseHit;
    return `${c.case_title} (${c.year})`;
  };

  const getCitation = () => {
    if (!record) return '';
    if (type === 'constitution') {
      const h = record as ConstitutionHit;
      return `Constitution of India, Article ${h.article_no} — ${h.title}`;
    }
    const c = record as CaseHit;
    return `${c.case_title}, ${c.year}, ${c.court}`;
  };

  const handleCopyCitation = useCallback(() => {
    Clipboard.setString(getCitation());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [record, type]);

  const handleAddToBrief = useCallback(() => {
    if (!record) return;
    const bid = type === 'constitution'
      ? (record as ConstitutionHit).article_no
      : (record as CaseHit).record_id;
    const item: BriefItem = {
      id: `${type}:${bid}`,
      kind: type === 'constitution' ? 'article' : 'case',
      title: getTitle(),
      citation: getCitation(),
      excerpt: record.text.slice(0, 300),
      provenance: `${record.verification.provenance?.source_repo ?? ''} @ ${record.verification.provenance?.revision ?? ''}`,
    };
    addBriefItem(item);
    setInBrief(true);
    Alert.alert('Added to Brief', 'This record has been added to your brief.');
  }, [record, type, addBriefItem]);

  const handleReadAloud = useCallback(async () => {
    if (!record) return;
    setTtsPlaying(true);
    try {
      const res = await requestTts({
        text: record.text.slice(0, 2000),
        lang: 'en',
        user_id: userId,
        speaking_rate: speakingRate,
      });
      await player.current.loadAndPlay(fixHost(res.audio_url));
    } catch (err: any) {
      try {
        await speakWithDeviceTts(record.text.slice(0, 1000), 'en', speakingRate);
      } catch (e: any) {
        setError(err.message || 'TTS failed.');
      }
    } finally {
      setTtsPlaying(false);
    }
  }, [record, userId, speakingRate]);

  const handleVerify = useCallback(() => {
    if (!record) return;
    if (type === 'constitution') {
      router.push({ pathname: '/lawyer/verify', params: { tab: 'article', value: (record as ConstitutionHit).article_no } });
    } else {
      router.push({ pathname: '/lawyer/verify', params: { tab: 'case', value: (record as CaseHit).case_title } });
    }
  }, [record, type, router]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/lawyer'))}
            style={[styles.backBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={theme.ink} />
          </TouchableOpacity>
          <Text style={[typography.h2(lang), styles.title]} numberOfLines={2}>
            {getTitle()}
          </Text>
          <View style={{ width: 38 }} />
        </View>

        {error && <Banner tone="danger" text={error} />}
        {loading && (
          <Text style={[typography.body(lang), { color: theme.inkMuted, textAlign: 'center', marginTop: 24 }]}>
            Loading...
          </Text>
        )}

        {record && (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Verification status */}
            <View style={styles.verificationRow}>
              <VerifiedBadge status={record.verification.status} />
              {record.verification.integrity_ok === false && (
                <Banner tone="danger" text="Integrity check failed for this record." />
              )}
              <Text style={[typography.caption('en'), { color: theme.inkMuted }]}>
                {record.verification.provenance?.source_repo ?? ''} · rev {record.verification.provenance?.revision ?? ''}
              </Text>
            </View>

            {/* Full verbatim text */}
            <NeoCard style={styles.textCard}>
              <Text
                style={[typography.body('en'), styles.recordText]}
                selectable={true}
              >
                {record.text}
              </Text>
            </NeoCard>

            {/* Actions */}
            <View style={styles.actions}>
              <NeoButton
                label={copied ? 'Copied!' : 'Copy Citation'}
                icon={copied ? CheckCircle : Copy}
                tone="neutral"
                onPress={handleCopyCitation}
                style={styles.actionBtn}
              />
              <NeoButton
                label={inBrief ? 'In Brief' : 'Add to Brief'}
                icon={PlusSquare}
                tone={inBrief ? 'neutral' : 'primary'}
                onPress={handleAddToBrief}
                disabled={inBrief}
                style={styles.actionBtn}
              />
              <NeoButton
                label="Verify This"
                icon={CheckCircle}
                tone="neutral"
                onPress={handleVerify}
                style={styles.actionBtn}
              />
              <NeoButton
                label={ttsPlaying ? 'Playing...' : 'Read Aloud'}
                icon={Volume2}
                tone="neutral"
                loading={ttsPlaying}
                onPress={handleReadAloud}
                style={styles.actionBtn}
              />
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.bg },
  container: { flex: 1, padding: theme.spacing.xl },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 12,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: theme.radius.pill,
    backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: theme.outline,
  },
  title: { color: theme.ink, flex: 1, textAlign: 'center', fontSize: 16 },
  scrollContent: { paddingBottom: 40 },
  verificationRow: { gap: 6, marginBottom: 14 },
  textCard: { padding: theme.spacing.lg, marginBottom: 16 },
  recordText: { color: theme.ink, lineHeight: 24 },
  actions: { gap: 10 },
  actionBtn: { minHeight: 48 },
});
