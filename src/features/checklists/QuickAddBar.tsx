import { useState, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ChecklistCategory, ChecklistKind } from '@/domain/types';
import { t } from '@/i18n';
import { Chip, IconButton, TextField, useTheme, type TextFieldRef } from '@/ui';

import { categoryIcon, categoryLabel } from './categories';

export interface QuickAddBarProps {
  kind: ChecklistKind;
  /** Catégorie donnée aux éléments ajoutés (la dernière utilisée). */
  category: ChecklistCategory;
  onCategoryPress: () => void;
  /** Ajoute l'élément ; renvoie `false` si l'ajout a échoué (le texte est alors rendu). */
  onAdd: (label: string) => Promise<boolean>;
  inputRef: RefObject<TextFieldRef | null>;
}

/**
 * Barre d'ajout rapide collée en bas (au-dessus du clavier) : catégorie,
 * texte, bouton. Après un ajout le champ est vidé mais GARDE le clavier,
 * pour enchaîner plusieurs éléments.
 */
export function QuickAddBar({ kind, category, onCategoryPress, onAdd, inputRef }: QuickAddBarProps) {
  const { spacing } = useTheme();
  const [text, setText] = useState('');
  const canAdd = text.trim().length > 0;

  const submit = async () => {
    const label = text.trim();
    if (label.length === 0) return;
    // On vide tout de suite : l'utilisateur peut déjà taper l'élément suivant.
    setText('');
    // Sur le web, toucher le bouton retire le curseur du champ : on le lui rend.
    inputRef.current?.focus();
    const added = await onAdd(label);
    if (!added) setText((current) => (current.length === 0 ? label : current));
  };

  return (
    <View style={[styles.row, { gap: spacing.sm }]} testID="quick-add">
      <Chip
        label={categoryLabel(category)}
        icon={categoryIcon(category)}
        onPress={onCategoryPress}
        accessibilityLabel={t('checklists.quickAdd.categoryA11y', { category: categoryLabel(category) })}
        testID="quick-add-category"
      />
      <TextField
        ref={inputRef}
        value={text}
        onChangeText={setText}
        placeholder={t('checklists.quickAdd.placeholder')}
        accessibilityLabel={kind === 'todo' ? t('checklists.quickAdd.inputA11yTodo') : t('checklists.quickAdd.inputA11y')}
        onSubmitEditing={submit}
        // « submit » : la touche Entrée valide SANS fermer le clavier.
        submitBehavior="submit"
        // Même réglage pour la version web, qui ne connaît que l'ancien nom de cette option.
        blurOnSubmit={false}
        returnKeyType="done"
        enablesReturnKeyAutomatically
        maxLength={80}
        containerStyle={styles.flex}
        testID="quick-add-input"
      />
      <IconButton
        icon="arrow-up"
        onPress={submit}
        accessibilityLabel={t('checklists.quickAdd.add')}
        tone="primary"
        filled
        size="lg"
        disabled={!canAdd}
        testID="quick-add-submit"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
