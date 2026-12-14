/** Logique des listes : progression, regroupement par catégorie, coche. */
import { CATEGORY_ORDER, type ChecklistTemplate } from './checklistTemplates';
import { canView, isTripMember } from './permissions';
import type { BaseEntity, Checklist, ChecklistCategory, ChecklistItem, ID, ISODateTime, Trip } from './types';

export interface Progress {
  done: number;
  total: number;
  /** Entre 0 et 1 (0 pour une liste vide). */
  ratio: number;
}

/** « 12/20 effectués » : nombre de lignes cochées sur le total. */
export function computeProgress(items: readonly Pick<ChecklistItem, 'done'>[]): Progress {
  const total = items.length;
  const done = items.filter((item) => item.done).length;
  return { done, total, ratio: total === 0 ? 0 : done / total };
}

/** Nombre de lignes pas encore cochées (« 3 éléments restants »). */
export function remainingCount(items: readonly Pick<ChecklistItem, 'done'>[]): number {
  return items.filter((item) => !item.done).length;
}

/**
 * Total des lignes non cochées dans les listes du voyage que la personne VOIT : c'est le chiffre
 * de la pastille de l'onglet « Listes ». Une liste privée d'un autre participant n'est jamais
 * comptée (on ne doit pas deviner qu'elle existe), et une personne hors du voyage obtient 0.
 */
export function tripRemainingCount(
  lists: readonly Checklist[],
  items: readonly Pick<ChecklistItem, 'checklistId' | 'done'>[],
  viewerId: ID | null | undefined,
  trip: Pick<Trip, 'id' | 'memberIds'> | null | undefined,
): number {
  if (!viewerId || !trip || !isTripMember(trip, viewerId)) return 0;
  const visible = new Set(
    lists.filter((list) => list.tripId === trip.id && canView(list, viewerId, trip)).map((list) => list.id),
  );
  return items.filter((item) => !item.done && visible.has(item.checklistId)).length;
}

export interface CategoryGroup {
  category: ChecklistCategory;
  /** Lignes à afficher (sans les lignes effectuées si `hideDone`). */
  items: ChecklistItem[];
  /** Compteurs calculés sur TOUTES les lignes de la catégorie, même masquées. */
  done: number;
  total: number;
}

/**
 * Range les lignes par catégorie, dans l'ordre habituel (vêtements, toilette,
 * papiers…), puis par position. Les catégories vides ne sont pas renvoyées.
 */
export function groupByCategory(
  items: readonly ChecklistItem[],
  options: { hideDone: boolean },
): CategoryGroup[] {
  return CATEGORY_ORDER.map((category) => {
    const all = items
      .filter((item) => item.category === category)
      .sort((a, b) => a.sortIndex - b.sortIndex || (a.createdAt < b.createdAt ? -1 : 1));
    return {
      category,
      items: options.hideDone ? all.filter((item) => !item.done) : all,
      done: all.filter((item) => item.done).length,
      total: all.length,
    };
  }).filter((group) => group.total > 0);
}

/** Position à donner à une nouvelle ligne pour qu'elle arrive en dernier. */
export function nextSortIndex(items: readonly Pick<ChecklistItem, 'sortIndex'>[]): number {
  return items.reduce((max, item) => Math.max(max, item.sortIndex), -1) + 1;
}

/**
 * Modification à appliquer quand on touche la coche : cocher enregistre qui
 * et quand (affiché sur les listes partagées), décocher l'efface.
 */
export function toggleItemPatch(
  item: Pick<ChecklistItem, 'done'>,
  userId: ID,
  now: ISODateTime,
): Pick<ChecklistItem, 'done' | 'doneBy' | 'doneAt'> {
  return item.done ? { done: false, doneBy: null, doneAt: null } : { done: true, doneBy: userId, doneAt: now };
}

/** Crée les lignes d'une liste à partir d'un modèle. `makeEntity` fournit id et dates. */
export function buildItemsFromTemplate(
  template: ChecklistTemplate,
  base: { checklistId: ID; tripId: ID; addedBy: ID },
  makeEntity: () => BaseEntity,
): ChecklistItem[] {
  return template.items.map((item, index) => ({
    ...makeEntity(),
    checklistId: base.checklistId,
    tripId: base.tripId,
    label: item.label,
    category: item.category,
    quantity: item.quantity ?? 1,
    done: false,
    doneBy: null,
    doneAt: null,
    addedBy: base.addedBy,
    sortIndex: index,
  }));
}
