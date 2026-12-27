import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { DESTINATION_COUNTRIES, DESTINATIONS } from '@/data/destinations';
import { destinationCountry } from '@/domain/entryRules';
import { t } from '@/i18n';
import { Card, Icon, Text, useTheme } from '@/ui';

import { AlertDot } from './AlertDot';
import { useEntryInfo } from './useEntryInfo';
import { usePapersAlert } from './usePapersAlert';

/**
 * Carte « Papiers d'entrée », section « Papiers » de « Billets et papiers » : ouvre « Papiers », même si la destination
 * n'est pas reconnue (on y choisit le pays). Pastille rouge « ! » tant qu'il manque un papier demandé.
 */
export function EntryDocsCard({ tripId, destination, userId }: { tripId: string; destination: string; userId: string }) {
  const { spacing } = useTheme();
  const info = useEntryInfo(destination);
  const missing = usePapersAlert(destination, userId);

  const country = info ? (DESTINATION_COUNTRIES[info.country]?.name ?? info.country) : null;
  const summary = info
    ? [t(`entry.document.${info.rule.document}`), info.rule.authorization?.name].filter(Boolean).join(' + ')
    : t(destinationCountry(destination, DESTINATIONS) === 'FR' ? 'entry.card.france' : 'entry.card.unknown');
  const label = country ? t('entry.card.openA11y', { country, summary }) : `${t('entry.title')}. ${summary}`;

  return (
    <Card
      onPress={() => router.push(`/trip/${tripId}/documents`)}
      accessibilityLabel={missing ? `${label}. ${t('entry.missing')}` : label}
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
        {missing ? <AlertDot size={22} testID="documents-alert" /> : null}
        <Icon name="chevron-forward" size={18} tone="secondary" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
