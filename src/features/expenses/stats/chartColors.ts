/**
 * Couleurs des graphiques de dépenses, toutes prises dans le thème (clair et sombre).
 * Une catégorie garde toujours la même couleur, quel que soit son rang.
 */
import type { ExpenseCategory } from '@/domain/types';
import type { Theme } from '@/ui';

export function categoryColor(theme: Theme, category: ExpenseCategory): string {
  const { colors } = theme;
  switch (category) {
    case 'lodging':
      return colors.primary;
    case 'transport':
      return colors.private;
    case 'food':
      return colors.accent;
    case 'groceries':
      return colors.success;
    case 'activities':
      return colors.warning;
    case 'shopping':
      return colors.text;
    default:
      return colors.textTertiary;
  }
}

/** Vert = on me doit ; corail = je dois (mêmes couleurs que l'écran « Équilibrer les comptes »). */
export function balanceColor(theme: Theme, netMinor: number): string {
  if (netMinor > 0) return theme.colors.success;
  if (netMinor < 0) return theme.colors.accent;
  return theme.colors.textTertiary;
}
