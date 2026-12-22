import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Card, Icon, IconButton, PressableScale, Text, useTheme } from '@/ui';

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
  const { colors, radius, spacing } = useTheme();

  if (!pending) {
    return (
      <PressableScale
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t('trip.import.openA11y')}
        style={[styles.row, { gap: spacing.md, borderRadius: radius.lg, backgroundColor: colors.primarySoft, padding: spacing.md }]}
        testID="import-open">
        <View style={[styles.bubble, { backgroundColor: colors.surface }]}>
          <Icon name="documents-outline" size={22} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text variant="headline">{label ?? t('trip.import.open')}</Text>
          <Text variant="footnote" tone="secondary">
            {t('trip.import.openHint')}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} color={colors.primary} />
      </PressableScale>
    );
  }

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
  bubble: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
