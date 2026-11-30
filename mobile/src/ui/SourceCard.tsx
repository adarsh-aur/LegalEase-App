import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BookOpen, Scale, ChevronRight } from 'lucide-react-native';
import { theme } from '../theme/tokens';
import { neo } from '../theme/neo';
import { typography } from '../theme/typography';
import { VerifiedBadge } from './VerifiedBadge';
import { useTranslation } from '../i18n';
import { SourceItem } from '../api/types';

export interface SourceCardProps {
  kind?: 'article' | 'case';
  title?: string;
  excerpt?: string;
  provenance?: string;
  score?: number;
  source?: SourceItem;
  lang?: string;
  onPress?: () => void;
}

export const SourceCard: React.FC<SourceCardProps> = ({
  kind: propKind,
  title: propTitle,
  excerpt: propExcerpt,
  provenance: propProvenance,
  score: propScore,
  source,
  lang: propLang,
  onPress,
}) => {
  const { lang: contextLang } = useTranslation();
  const lang = (propLang as any) || contextLang;

  const kind = source ? source.kind : propKind || 'article';
  const title = source
    ? source.title || source.case_title || (source.article_no ? `Article ${source.article_no}` : 'Verified Record')
    : propTitle || '';
  const excerpt = source ? source.excerpt : propExcerpt || '';
  const provenance = source
    ? `${source.source_repo}${source.revision ? ` @ ${source.revision}` : ''}`
    : propProvenance;
  const score = source ? source.score : propScore;

  const isArticle = kind === 'article';
  const Icon = isArticle ? BookOpen : Scale;

  const content = (
    <View style={[styles.card, neo.flat]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Icon size={16} color={theme.primary} strokeWidth={2} style={styles.icon} />
          <Text style={[typography.bodyStrong(lang), styles.title]} numberOfLines={2}>
            {title}
          </Text>
        </View>
        <VerifiedBadge status="VERIFIED" />
      </View>

      <Text
        style={[typography.caption(lang), styles.excerpt]}
        numberOfLines={4}
        selectable={true}
        allowFontScaling={true}
      >
        "{excerpt}"
      </Text>

      <View style={styles.footerRow}>
        {provenance ? (
          <Text style={[typography.caption(lang), styles.provenance]} numberOfLines={1}>
            Source: {isArticle ? `Constitution of India (Articles 12–35, 300A)` : provenance}
          </Text>
        ) : isArticle ? (
          <Text style={[typography.caption(lang), styles.provenance]} numberOfLines={1}>
            Source: Constitution of India (Articles 12–35, 300A)
          </Text>
        ) : (
          <View />
        )}
        {score !== undefined && (
          <Text style={[typography.caption(lang), styles.score]}>
            Match: {Math.round(score * 100)}%
          </Text>
        )}
        {onPress && <ChevronRight size={16} color={theme.inkMuted} />}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`View record detail for ${title}`}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 14,
    marginVertical: 6,
    backgroundColor: theme.bg,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  icon: {
    marginRight: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.ink,
  },
  excerpt: {
    color: theme.ink,
    lineHeight: 20,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: theme.outline + '40',
    paddingTop: 6,
  },
  provenance: {
    fontSize: 11,
    color: theme.inkMuted,
    flex: 1,
  },
  score: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.primary,
    marginLeft: 8,
  },
});
