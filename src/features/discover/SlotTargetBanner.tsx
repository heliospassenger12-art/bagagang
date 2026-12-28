import { StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, IconButton, Text, useTheme } from '@/ui';

import { clearSlotTarget, slotTargetLabel, useSlotTarget } from './slotTarget';

/** Case de la « Proposition de séjour » à remplir : rappel discret (« Pour mardi matin »). */
export function SlotTargetBanner({ tripId, userId }: { tripId: ID; userId: ID }) {
  const { spacing } = useTheme();
  const target = useSlotTarget(tripId, userId);
  if (!target) return null;
  return (
    <View style={[styles.row, { gap: spacing.sm }]} testID="discover-slot-target">
      <Icon name="calendar-outline" size={18} tone="primary" />
      <Text variant="footnote" weight="semibold" tone="primary" style={styles.flex}>
        {slotTargetLabel(target)}
      </Text>
      <IconButton icon="close" onPress={clearSlotTarget} accessibilityLabel={t('wishes.organizeScreen.forSlotClear')} testID="discover-slot-target-clear" />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' }, flex: { flex: 1 } });
