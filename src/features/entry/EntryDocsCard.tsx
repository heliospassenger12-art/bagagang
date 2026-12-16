import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { DESTINATION_COUNTRIES } from '@/data/destinations';
import { t } from '@/i18n';
import { Card, Icon, Text, useTheme } from '@/ui';

import { useEntryInfo } from './useEntryInfo';

/** Carte « Papiers d'entrée » (dans Billets) : ouvre « Documents légaux ». Rien si la destination n'est pas reconnue. */
export function EntryDocsCard({ tripId, destination }: { tripId: string; destination: string }) {
  const { spacing } = useTheme();
  const info = useEntryInfo(destination);
  if (!info) return null;

  const country = DESTINATION_COUNTRIES[info.country]?.name ?? info.country;
  const summary = [t(`entry.document.${info.rule.document}`), info.rule.authorization?.name]
    .filter(Boolean)
    .join(' + ');

  return (
    <Card
      onPress={() => router.push(`/trip/${tripId}/documents`)}
      accessibilityLabel={t('entry.card.openA11y', { country, summary })}
      testID="entry-card">
      <View style={[styles.row, { gap: spacing.md }]}>
        <Icon name="id-card-outline" size={24} tone="primary" />
        <View style={styles.flex}>
          <Text variant="body" weight="semibold">
            {t('entry.title')}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {summary}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} tone="secondary" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
