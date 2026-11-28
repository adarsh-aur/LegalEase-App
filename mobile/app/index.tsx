import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/theme/tokens';
import { neo } from '@/theme/neo';
import { typography } from '@/theme/typography';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <View style={[styles.card, neo.raised]}>
        <Text style={typography.title('en')}>LegalEase</Text>
        <Text style={[typography.body('en'), { marginTop: 8 }]}>
          Understand your legal problem and what to do next.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  card: {
    padding: theme.spacing.xl,
    borderRadius: theme.radius.card,
    width: '100%',
    maxWidth: 400,
  },
});
