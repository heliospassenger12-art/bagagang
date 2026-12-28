import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Card, Icon, IconButton, Text, useTheme } from '@/ui';

import { ImportCall } from './ImportCall';
import { importSummary, type PendingImport } from './importBookingModel';

export interface ImportBookingCardProps {
  pending: PendingImport | null;
  onOpen: () => void;
  onRemove: () => void;
  /** Libellé du bouton (par défaut « Déjà réservé ? Importer »). */
  label?: string;
}

/**
 * En haut de « Nouveau voyage » : « Déjà réservé ? Importer », puis, une fois importé,
 * le résumé de ce qui sera ajouté au voyage (en privé) avec « modifier » et « retirer ».
 */
export function ImportBookingCard({ pending, onOpen, onRemove, label }: ImportBookingCardProps) {
  const { colors, spacing } = useTheme();

  if (!pending) return <ImportCall label={label ?? t('trip.import.open')} onPress={onOpen} />;

  const parts = importSummary(pending);
  return (
    <Card padding="sm" testID="import-summary">
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Icon name="checkmark-circle" size={22} color={colors.success} />
        <View style={styles.flex} accessible accessibilityLabel={t('trip.import.summaryA11y', { details: parts.join(', ') })}>
          <Text weight="semibold">{parts[0]}</Text>
          <Text variant="footnote" tone="secondary">
            {[...parts.slice(1), t('trip.import.privateNote')].join(' · ')}
          </Text>
        </View>
        <IconButton icon="create-outline" onPress={onOpen} accessibilityLabel={t('trip.import.edit')} testID="import-edit" />
        <IconButton icon="close" onPress={onRemove} accessibilityLabel={t('trip.import.remove')} testID="import-remove" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
