import type { ID } from '@/domain/types';

/** Déplace un élément de `from` vers `to` (les autres se décalent). */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
  return next;
}

/** Place d'une carte pendant qu'une autre passe de `from` à `to` : elle s'écarte d'un cran, ou ne bouge pas. */
export function shiftedIndex(index: number, from: number, to: number): number {
  if (index === from) return to;
  if (index > from && index <= to) return index - 1;
  if (index < from && index >= to) return index + 1;
  return index;
}

/**
 * Applique l'ordre choisi à la main à une liste DÉJÀ rangée par dates. Sans ordre choisi, elle ne change pas. Un voyage
 * absent de cet ordre (tout juste créé ou rejoint) se glisse à sa place par date : devant le premier qui vient après lui.
 */
export function applyOrder<T extends { id: ID }>(items: readonly T[], order: readonly ID[]): T[] {
  const byDate = new Map(items.map((item, index) => [item.id, index]));
  const rank = new Map(order.map((id, index) => [id, index]));
  const result = items.filter((item) => rank.has(item.id)).sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
  items.forEach((item, index) => {
    if (rank.has(item.id)) return;
    const next = result.findIndex((other) => (byDate.get(other.id) ?? 0) > index);
    result.splice(next < 0 ? result.length : next, 0, item);
  });
  return result;
}
