/**
 * « Quoi de neuf » : ce que les AUTRES participants ont ajouté au voyage depuis ma dernière visite.
 * On regroupe par personne et par type (« Léa a ajouté 2 envies ») pour rester court.
 * L'appelant ne passe que des éléments que la personne a le droit de voir.
 */
import type { Expense, ID, ISODateTime } from './types';

export type NewsKind = 'wish' | 'event' | 'expense' | 'edit' | 'photo' | 'ticket';

/** Un ajout dans le voyage. */
export interface NewsEntry {
  kind: NewsKind;
  authorId: ID;
  at: ISODateTime;
  /** Nom de l'élément (« Colisée », « Pizza »), s'il en a un. */
  title?: string;
}

/** Une ligne à afficher : une personne, un type, combien, et le nom s'il n'y en a qu'un. */
export interface NewsLine {
  kind: NewsKind;
  authorId: ID;
  count: number;
  /** Rempli seulement quand `count` vaut 1. */
  title: string | null;
  lastAt: ISODateTime;
}

/** Nombre de lignes montrées au maximum. */
export const NEWS_MAX_LINES = 3;
/** Première visite : on remonte au plus à 7 jours. */
export const NEWS_FIRST_WINDOW_DAYS = 7;

/** Date à partir de laquelle on cherche les nouveautés. */
export function newsSince(seenAt: ISODateTime | undefined, now: Date): ISODateTime {
  if (seenAt) return seenAt;
  return new Date(now.getTime() - NEWS_FIRST_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Dépenses communes MODIFIÉES : chacun peut corriger celle d'un autre, tout le monde le sait. Rien pour une
 * dépense que je découvre en même temps : la ligne qui dit qu'elle a été ajoutée suffit.
 */
export function editedExpenseNews(
  expenses: readonly Pick<Expense, 'ownerId' | 'createdAt' | 'title' | 'editedBy' | 'editedAt'>[],
  options: { me: ID; since: ISODateTime },
): NewsEntry[] {
  const sinceMs = Date.parse(options.since);
  return expenses.flatMap(({ ownerId, createdAt, title, editedBy, editedAt }) => {
    if (!editedBy || !editedAt) return [];
    const discovered = ownerId !== options.me && Date.parse(createdAt) > sinceMs;
    return discovered ? [] : [{ kind: 'edit' as const, authorId: editedBy, at: editedAt, title }];
  });
}

export function tripNews(
  entries: readonly NewsEntry[],
  options: { me: ID; since: ISODateTime; max?: number },
): { lines: NewsLine[]; total: number } {
  const sinceMs = Date.parse(options.since);
  const groups = new Map<string, NewsLine>();
  let total = 0;
  for (const entry of entries) {
    if (entry.authorId === options.me) continue;
    const at = Date.parse(entry.at);
    if (!Number.isFinite(at) || at <= sinceMs) continue;
    total += 1;
    const key = `${entry.authorId}:${entry.kind}`;
    const group = groups.get(key);
    if (!group) {
      groups.set(key, { kind: entry.kind, authorId: entry.authorId, count: 1, title: entry.title?.trim() || null, lastAt: entry.at });
    } else {
      group.count += 1;
      group.title = null;
      if (Date.parse(group.lastAt) < at) group.lastAt = entry.at;
    }
  }
  const lines = [...groups.values()]
    .sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt))
    .slice(0, options.max ?? NEWS_MAX_LINES);
  return { lines, total };
}
