import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ChecklistCategory, ChecklistItem } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import type { ChecklistItemInput } from '@/services/checklists';
import { haptics } from '@/services/haptics';
import { Button, Chip, IconButton, Sheet, Text, TextField, useTheme } from '@/ui';

import { CATEGORIES, categoryIcon, categoryLabel } from './categories';
import { clampQuantity } from './checklistModel';

export interface ItemEditSheetProps {
  visible: boolean;
  /** Ligne en cours de modification (gardée pendant l'animation de fermeture). */
  item: ChecklistItem | null;
  onClose: () => void;
  /** Enregistre ; doit lever l'erreur du service en cas d'échec (affichée dans la feuille). */
  onSave: (item: ChecklistItem, patch: ChecklistItemInput) => Promise<void>;
  onDelete: (item: ChecklistItem) => Promise<void>;
}

/** Feuille de modification d'une ligne : nom, catégorie, quantité, suppression. */
export function ItemEditSheet({ visible, item, onClose, onSave, onDelete }: ItemEditSheetProps) {
  const { spacing, colors, radius } = useTheme();
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<ChecklistCategory>('misc');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  // À chaque ouverture, on recopie la ligne dans le brouillon (la feuille reste montée entre deux ouvertures).
  const openKey = visible && item ? item.id : null;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  if (openKey !== loadedKey) {
    setLoadedKey(openKey);
    if (openKey && item) {
      setLabel(item.label);
      setCategory(item.category);
      setQuantity(item.quantity);
      setError(undefined);
      setBusy(false);
    }
  }

  // Les erreurs s'affichent DANS la feuille : un toast serait caché dessous sur iPhone.
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      setError(
        errorMessage(failure, {
          invalid: t('checklists.item.labelRequired'),
          forbidden: t('checklists.errors.forbiddenContribute'),
          'not-found': t('common.errors.notFound'),
        }),
      );
      setBusy(false);
    }
  };

  const save = () => {
    if (!item) return;
    if (label.trim().length === 0) {
      setError(t('checklists.item.labelRequired'));
      return;
    }
    void run(() => onSave(item, { label, category, quantity }));
  };

  const remove = () => {
    if (!item) return;
    void run(() => onDelete(item));
  };

  const step = (delta: number) => {
    haptics.selection();
    setQuantity((current) => clampQuantity(current + delta));
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('checklists.item.editTitle')}
      scroll
      footer={<Button title={t('common.save')} onPress={save} loading={busy} fullWidth testID="item-edit-save" />}
      testID="item-edit-sheet">
      <View style={{ gap: spacing.lg }}>
        <TextField
          label={t('checklists.item.label')}
          value={label}
          onChangeText={(text) => {
            setLabel(text);
            if (error) setError(undefined);
          }}
          error={error}
          maxLength={80}
          returnKeyType="done"
          testID="item-edit-label"
        />

        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('checklists.item.category')}
          </Text>
          <View accessibilityRole="radiogroup" style={[styles.chips, { gap: spacing.sm }]}>
            {CATEGORIES.map((value) => (
              <Chip
                key={value}
                label={categoryLabel(value)}
                icon={categoryIcon(value)}
                selected={category === value}
                onPress={() => setCategory(value)}
                testID={`item-edit-category-${value}`}
              />
            ))}
          </View>
        </View>

        <View style={[styles.quantityRow, { gap: spacing.md }]}>
          <Text variant="subhead" weight="medium" tone="secondary" style={styles.flex}>
            {t('checklists.item.quantity')}
          </Text>
          <View
            style={[
              styles.stepper,
              { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, gap: spacing.xs, padding: 2 },
            ]}>
            <IconButton
              icon="remove"
              onPress={() => step(-1)}
              accessibilityLabel={t('checklists.item.decrease')}
              disabled={quantity <= 1}
              size="lg"
              testID="item-edit-minus"
            />
            <Text
              variant="headline"
              align="center"
              style={styles.quantityValue}
              accessibilityLabel={t('checklists.item.quantityA11y', { count: quantity })}
              testID="item-edit-quantity">
              {quantity}
            </Text>
            <IconButton
              icon="add"
              onPress={() => step(1)}
              accessibilityLabel={t('checklists.item.increase')}
              disabled={quantity >= 99}
              size="lg"
              testID="item-edit-plus"
            />
          </View>
        </View>

        <Button
          title={t('checklists.item.delete')}
          variant="ghost"
          icon="trash-outline"
          onPress={remove}
          disabled={busy}
          testID="item-edit-delete"
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  quantityRow: { flexDirection: 'row', alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  quantityValue: { minWidth: 32 },
});
