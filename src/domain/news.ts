/**
 * « Quoi de neuf » : ce que les AUTRES participants ont ajouté au voyage depuis ma dernière visite.
 * On regroupe par personne et par type (« Léa a ajouté 2 envies ») pour rester court.
 * L'appelant ne passe que des éléments que la personne a le droit de voir.
 */
import { eventDay } from './eventTime';
import { lastMove } from './stepVoices';
import type { Expense, ID, ISODate, ISODateTime, PlanEvent } from './types';

export type NewsKind = 'move' | 'wish' | 'event' | 'expense' | 'edit' | 'repayment' | 'photo' | 'ticket';

/** Un ajout dans le voyage, ou un changement. */
export interface NewsEntry {
  kind: NewsKind;
  authorId: ID;
  at: ISODateTime;
  /** Nom de l'élément (« Colisée », « Pizza »), s'il en a un. */
  title?: string;
  /** Ce qui a changé (« sam. 16 mai, 20:00 → 21:00 »). */
  detail?: string;
  /** Ce qu'on ouvre d'un toucher : l'étape, la dépense, le lieu, l'album d'une photo. */
  opens?: ID;
  /** Jour d'une étape : la liste s'ouvre là. */
  day?: ISODate;
}

/** Une ligne à afficher : une personne, un type, combien, et le nom s'il n'y en a qu'un. */
export interface NewsLine {
  kind: NewsKind;
  authorId: ID;
  count: number;
  /** Rempli seulement quand `count` vaut 1. */
  title: string | null;
  detail?: string;
  lastAt: ISODateTime;
  /** Seulement si tout, dans cette ligne, s'ouvre au même endroit. */
  opens?: ID;
  /** Le premier jour concerné. */
  day?: ISODate;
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
  expenses: readonly Pick<Expense, 'id' | 'kind' | 'ownerId' | 'createdAt' | 'title' | 'editedBy' | 'editedAt'>[],
  options: { me: ID; since: ISODateTime },
): NewsEntry[] {
  return expenses.flatMap(({ id, kind, ownerId, createdAt, title, editedBy, editedAt }) => {
    if (!editedBy || !editedAt || kind === 'settlement' || discovered({ ownerId, createdAt }, options)) return [];
    return [{ kind: 'edit' as const, authorId: editedBy, at: editedAt, title, opens: id }];
  });
}

/** Ajouté par quelqu'un d'autre depuis ma dernière visite. */
function discovered({ ownerId, createdAt }: { ownerId: ID; createdAt: ISODateTime }, { me, since }: { me: ID; since: ISODateTime }): boolean {
  return ownerId !== me && Date.parse(createdAt) > Date.parse(since);
}

/** Dépenses ajoutées. Un remboursement n'en est pas une : seuls ceux qui l'ont versé ou reçu l'apprennent, sous son nom. */
export function addedExpenseNews(
  expenses: readonly Pick<Expense, 'id' | 'kind' | 'ownerId' | 'createdAt' | 'title' | 'paidBy' | 'shares'>[],
  me: ID,
): NewsEntry[] {
  return expenses.flatMap(({ id, kind, ownerId, createdAt, title, paidBy, shares }): NewsEntry[] => {
    if (kind !== 'settlement') return [{ kind: 'expense', authorId: ownerId, at: createdAt, title, opens: id }];
    const mine = paidBy === me || shares.some((share) => share.userId === me);
    return mine ? [{ kind: 'repayment', authorId: ownerId, at: createdAt }] : [];
  });
}

/**
 * Étapes dont quelqu'un d'autre a changé le jour ou l'heure (`stepVoices.ts`). Rien pour une étape que je découvre en même
 * temps (ajoutée depuis, ou arrivée ici avec son changement : je rejoins le voyage). La date est celle où ce téléphone l'a
 * appris : fait sans réseau, un changement arrive parfois après mon dernier « Vu ».
 */
export function movedEventNews(
  events: readonly PlanEvent[],
  options: { me: ID; since: ISODateTime; describe: (event: PlanEvent, from: ISODateTime) => string },
): NewsEntry[] {
  return events.flatMap((event) => {
    const move = lastMove(event, options.me);
    if (!move || event.heardAt === null || discovered(event, options)) return [];
    const { id, title } = event;
    return [{ kind: 'move' as const, authorId: move.by, at: event.heardAt ?? move.at, title, detail: options.describe(event, move.from), opens: id, day: eventDay(event) }];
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
      const { kind, authorId, title, detail, opens, day } = entry;
      groups.set(key, { kind, authorId, count: 1, title: title?.trim() || null, detail, lastAt: entry.at, opens, day });
    } else {
      group.count += 1;
      group.title = null;
      group.detail = undefined;
      if (group.opens !== entry.opens) group.opens = undefined;
      if (entry.day && (!group.day || entry.day < group.day)) group.day = entry.day;
      if (Date.parse(group.lastAt) < at) group.lastAt = entry.at;
    }
  }
  // Un rendez-vous déplacé passe devant : c'est ce qu'il ne faut pas manquer.
  const lines = [...groups.values()]
    .sort((a, b) => Number(b.kind === 'move') - Number(a.kind === 'move') || Date.parse(b.lastAt) - Date.parse(a.lastAt))
    .slice(0, options.max ?? NEWS_MAX_LINES);
  return { lines, total };
}
