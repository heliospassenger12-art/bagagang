/** Icône et libellé français de chaque catégorie d'une liste. */
import { CATEGORY_ORDER } from '@/domain/checklistTemplates';
import type { ChecklistCategory } from '@/domain/types';
import { t, type TKey } from '@/i18n';
import type { IconName } from '@/ui';

const ICONS: Record<ChecklistCategory, IconName> = {
  documents: 'document-text-outline',
  clothes: 'shirt-outline',
  toiletries: 'water-outline',
  health: 'medkit-outline',
  electronics: 'phone-portrait-outline',
  gear: 'briefcase-outline',
  tasks: 'checkbox-outline',
  misc: 'pricetag-outline',
};

const LABELS: Record<ChecklistCategory, TKey> = {
  documents: 'checklists.category.documents',
  clothes: 'checklists.category.clothes',
  toiletries: 'checklists.category.toiletries',
  health: 'checklists.category.health',
  electronics: 'checklists.category.electronics',
  gear: 'checklists.category.gear',
  tasks: 'checklists.category.tasks',
  misc: 'checklists.category.misc',
};

export function categoryIcon(category: ChecklistCategory): IconName {
  return ICONS[category];
}

export function categoryLabel(category: ChecklistCategory): string {
  return t(LABELS[category]);
}

/** Catégories dans l'ordre d'affichage (le même que dans la liste). */
export const CATEGORIES: readonly ChecklistCategory[] = CATEGORY_ORDER;
