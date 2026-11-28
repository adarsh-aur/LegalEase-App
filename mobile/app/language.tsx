import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, X, Globe } from 'lucide-react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';
import { useSettingsStore, SupportedLang, LANGUAGE_META } from '@/state/settings';
import { useTranslation } from '@/i18n';

export default function LanguageScreen() {
  const router = useRouter();
  const { lang, t } = useTranslation();
  const currentLang = useSettingsStore((s) => s.uiLang);
  const setUiLang = useSettingsStore((s) => s.setUiLang);

  const languages: SupportedLang[] = ['en', 'hi', 'bn', 'mr', 'kn', 'ml'];

  const selectLanguage = async (selected: SupportedLang) => {
    await setUiLang(selected);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.titleWrap}>
            <View style={[styles.iconTile, neo.primaryRaised]}>
              <Globe size={22} color={theme.white} />
            </View>
            <Text style={[typography.h2(lang), styles.title]}>Choose Language</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.closeBtn, neo.raisedSm]}
            accessibilityRole="button"
            accessibilityLabel={t('action.close')}
          >
            <X size={20} color={theme.ink} />
          </TouchableOpacity>
        </View>

        <Text style={[typography.body(lang), styles.subtitle]}>
          Select your preferred interface language. (Answers will always reply in the language you speak or type).
        </Text>

        <FlatList
          data={languages}
          keyExtractor={(item) => item}
          renderItem={({ item }) => {
            const isSelected = item === currentLang;
            const meta = LANGUAGE_META[item];
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => selectLanguage(item)}
                style={[
                  styles.languageCard,
                  isSelected ? [styles.selectedCard, neo.pressed] : neo.raisedSm,
                ]}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`${meta.name}, ${meta.nativeName}`}
                accessibilityState={{ selected: isSelected }}
              >
                <View style={styles.langLeft}>
                  <Text style={styles.flag}>{meta.flag}</Text>
                  <View style={styles.langTexts}>
                    <Text
                      style={[
                        typography.bodyStrong(item),
                        styles.nativeName,
                        isSelected && { color: theme.primary },
                      ]}
                    >
                      {meta.nativeName}
                    </Text>
                    <Text style={[typography.caption('en'), styles.englishName]}>
                      {meta.name}
                    </Text>
                  </View>
                </View>
                {isSelected && (
                  <View style={styles.checkCircle}>
                    <Check size={16} color={theme.white} strokeWidth={2.6} />
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.listContent}
        />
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
    padding: theme.spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginTop: 8,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  title: {
    color: theme.ink,
  },
  subtitle: {
    color: theme.inkMuted,
    marginBottom: 20,
    lineHeight: 22,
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
  listContent: {
    gap: 12,
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 22,
    backgroundColor: theme.bg,
    borderWidth: 1,
    borderColor: theme.outline,
    minHeight: 68,
  },
  selectedCard: {
    backgroundColor: theme.primaryTint,
    borderColor: theme.primary,
  },
  langLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flag: {
    fontSize: 26,
    marginRight: 16,
  },
  langTexts: {
    justifyContent: 'center',
  },
  nativeName: {
    fontSize: 18,
    color: theme.ink,
  },
  englishName: {
    color: theme.inkMuted,
    marginTop: 2,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
