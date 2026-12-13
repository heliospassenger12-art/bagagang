import { View } from 'react-native';

import type { ChecklistCategory } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, SelectRow, Sheet } from '@/ui';

import { CATEGORIES, categoryIcon, categoryLabel } from './categories';

export interface CategorySheetProps {
  visible: boolean;
  value: ChecklistCategory;
  onSelect: (category: ChecklistCategory) => void;
  onClose: () => void;
  /** Appelé une fois la feuille disparue (pour rendre le clavier à la barre d'ajout). */
  onClosed?: () => void;
}

/** Feuille de choix de la catégorie des prochains éléments ajoutés. */
export function CategorySheet({ visible, value, onSelect, onClose, onClosed }: CategorySheetProps) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      title={t('checklists.quickAdd.categoryTitle')}
      scroll
      testID="category-sheet">
      <View accessibilityRole="radiogroup">
        {CATEGORIES.map((category) => (
          <SelectRow
            key={category}
            title={categoryLabel(category)}
            left={<Icon name={categoryIcon(category)} size={20} tone="secondary" />}
            selected={value === category}
            onPress={() => onSelect(category)}
            testID={`category-option-${category}`}
          />
        ))}
      </View>
    </Sheet>
  );
}
