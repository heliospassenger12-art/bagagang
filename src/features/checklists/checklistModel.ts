/**
 * Petites fonctions PURES des écrans de listes (tri, filtre, mise à plat pour
 * l'affichage). Sans React : elles sont testées dans `checklistModel.test.ts`.
 */
import type { CategoryGroup } from '@/domain/checklists';
import type { Checklist, ChecklistCategory, ChecklistItem, ChecklistKind, ID } from '@/domain/types';

/** Filtre de l'onglet Listes. */
export type ListFilter = 'all' | 'private' | 'shared';

export const LIST_FILTERS: readonly ListFilter[] = ['all', 'private', 'shared'];

/** Ordre des deux sections de l'onglet. */
export const KIND_ORDER: readonly ChecklistKind[] = ['packing', 'todo'];

export function matchesFilter(list: Pick<Checklist, 'visibility'>, filter: ListFilter): boolean {
  if (filter === 'private') return list.visibility === 'private';
  if (filter === 'shared') return list.visibility !== 'private';
  return true;
}

/** Mes listes d'abord, puis celles des autres ; à égalité, la plus ancienne en premier (ordre stable). */
export function sortLists(lists: readonly Checklist[], meId: ID): Checklist[] {
  return [...lists].sort((a, b) => {
    const mineA = a.ownerId === meId ? 0 : 1;
    const mineB = b.ownerId === meId ? 0 : 1;
    if (mineA !== mineB) return mineA - mineB;
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.title.localeCompare(b.title, 'fr');
  });
}

export interface ListSection {
  kind: ChecklistKind;
  data: Checklist[];
}

/** Sections « Valises » puis « To-do », sans les sections vides. */
export function buildSections(lists: readonly Checklist[], meId: ID, filter: ListFilter): ListSection[] {
  const kept = sortLists(
    lists.filter((list) => matchesFilter(list, filter)),
    meId,
  );
  return KIND_ORDER.map((kind) => ({ kind, data: kept.filter((list) => list.kind === kind) })).filter(
    (section) => section.data.length > 0,
  );
}

/** Range les lignes par liste, pour calculer l'avancement de chaque carte en un seul passage. */
export function itemsByChecklist(items: readonly ChecklistItem[]): Record<ID, ChecklistItem[]> {
  const byList: Record<ID, ChecklistItem[]> = {};
  for (const item of items) {
    (byList[item.checklistId] ??= []).push(item);
  }
  return byList;
}

/** Place d'une ligne dans le bloc de sa catégorie (sert à arrondir les coins du bloc). */
export type RowPosition = 'only' | 'first' | 'middle' | 'last';

export type DetailRow =
  | { type: 'header'; key: string; group: CategoryGroup }
  | { type: 'item'; key: string; item: ChecklistItem; position: RowPosition };

/**
 * Met à plat les catégories pour une `FlatList` : un en-tête par catégorie puis
 * ses lignes. Une catégorie dont toutes les lignes sont masquées garde son
 * en-tête (on voit « 7/7 »).
 */
export function buildDetailRows(groups: readonly CategoryGroup[]): DetailRow[] {
  const rows: DetailRow[] = [];
  for (const group of groups) {
    rows.push({ type: 'header', key: `header-${group.category}`, group });
    group.items.forEach((item, index) => {
      const last = index === group.items.length - 1;
      const position: RowPosition =
        group.items.length === 1 ? 'only' : index === 0 ? 'first' : last ? 'last' : 'middle';
      rows.push({ type: 'item', key: item.id, item, position });
    });
  }
  return rows;
}

/** Catégorie proposée par défaut dans la barre d'ajout. */
export function defaultCategory(kind: ChecklistKind, lastUsed?: ChecklistCategory): ChecklistCategory {
  if (lastUsed) return lastUsed;
  return kind === 'todo' ? 'tasks' : 'clothes';
}

/** « de » ou « d’ » devant un prénom : Liste de Léa, Liste d’Hugo, Liste d’Élise. */
export function dePrefix(name: string): string {
  const first = name.trim().charAt(0).toLowerCase().normalize('NFD').charAt(0);
  return 'aeiouyh'.includes(first) && first !== '' ? 'd’' : 'de ';
}

/** Quantité saisie avec le « + / − » : toujours entre 1 et 99. */
export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(99, Math.max(1, Math.round(value)));
}
