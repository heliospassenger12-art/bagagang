import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DESTINATION_COUNTRIES } from '@/data/destinations';
import { t } from '@/i18n';
import { Card, Icon, Text, useTheme } from '@/ui';

import { EntryDocsSheet } from './EntryDocsSheet';
import { useEntryInfo } from './useEntryInfo';

/** Carte « Papiers d'entrée » (dans Billets) : rien si la destination n'est pas reconnue. */
export function EntryDocsCard({ destination }: { destination: string }) {
  const { spacing } = useTheme();
  const info = useEntryInfo(destination);
  const [open, setOpen] = useState(false);
  if (!info) return null;

  const country = DESTINATION_COUNTRIES[info.country]?.name ?? info.country;
  const summary = [t(`entry.document.${info.rule.document}`), info.rule.authorization?.name]
    .filter(Boolean)
    .join(' + ');

  return (
    <>
      <Card
        onPress={() => setOpen(true)}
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
      <EntryDocsSheet visible={open} onClose={() => setOpen(false)} info={info} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
