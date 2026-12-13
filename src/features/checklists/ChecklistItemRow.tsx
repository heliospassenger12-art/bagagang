import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ChecklistItem } from '@/domain/types';
import { t } from '@/i18n';
import { CheckCircle, hairline, Text, useTheme } from '@/ui';

import type { RowPosition } from './checklistModel';

export interface ChecklistItemRowProps {
  item: ChecklistItem;
  /** Place dans le bloc de la catégorie : arrondit le haut et/ou le bas. */
  position: RowPosition;
  /** « Coché par Léa » : fourni seulement sur une liste partagée, pour une ligne cochée. */
  doneByText?: string;
  onToggle: (item: ChecklistItem) => void;
  onEdit: (item: ChecklistItem) => void;
}

/**
 * Une ligne de liste : la coche (animée, avec retour haptique) à gauche,
 * le libellé à droite. Toucher la coche coche/décoche ; toucher le libellé
 * ouvre la modification. Une ligne effectuée est barrée et grisée.
 */
export const ChecklistItemRow = memo(function ChecklistItemRow({
  item,
  position,
  doneByText,
  onToggle,
  onEdit,
}: ChecklistItemRowProps) {
  const { colors, spacing, radius } = useTheme();
  const roundTop = position === 'first' || position === 'only';
  const roundBottom = position === 'last' || position === 'only';

  return (
    <View
      testID={`item-row-${item.id}`}
      style={[
        styles.row,
        {
          backgroundColor: colors.surface,
          paddingLeft: spacing.md,
          borderTopLeftRadius: roundTop ? radius.lg : 0,
          borderTopRightRadius: roundTop ? radius.lg : 0,
          borderBottomLeftRadius: roundBottom ? radius.lg : 0,
          borderBottomRightRadius: roundBottom ? radius.lg : 0,
          // Filet entre deux lignes d'un même bloc.
          borderTopWidth: roundTop ? 0 : hairline,
          borderTopColor: colors.border,
        },
      ]}>
      <CheckCircle
        checked={item.done}
        onToggle={() => onToggle(item)}
        accessibilityLabel={t('checklists.detail.checkA11y', { label: item.label })}
        testID={`item-check-${item.id}`}
      />
      <Pressable
        onPress={() => onEdit(item)}
        accessibilityRole="button"
        accessibilityLabel={t('checklists.detail.editA11y', { label: item.label })}
        testID={`item-label-${item.id}`}
        style={({ pressed }) => [
          styles.label,
          { paddingVertical: spacing.md, paddingLeft: spacing.md, paddingRight: spacing.md, gap: spacing.sm },
          pressed ? { opacity: 0.6 } : null,
        ]}>
        <View style={styles.flex}>
          <Text strike={item.done} tone={item.done ? 'tertiary' : 'default'}>
            {item.label}
          </Text>
          {doneByText ? (
            <Text variant="caption" tone="secondary" style={styles.doneBy}>
              {doneByText}
            </Text>
          ) : null}
        </View>
        {item.quantity > 1 ? (
          <View style={[styles.quantity, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill }]}>
            <Text variant="footnote" weight="semibold" tone={item.done ? 'tertiary' : 'secondary'}>
              {t('checklists.detail.quantity', { count: item.quantity })}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  label: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  doneBy: { marginTop: 2 },
  quantity: { paddingHorizontal: 8, paddingVertical: 2 },
});
