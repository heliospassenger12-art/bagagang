/**
 * Les personnes des comptes : les participants, et les amis SANS l'app, c'est-à-dire les « personnes
 * prévues » du voyage (`Trip.plannedGuests`). Un ami sans l'app peut avoir payé et avoir une part : son
 * identifiant de personne prévue tient lieu de compte dans `paidBy` et `shares`.
 *
 * - La base n'en sait rien : tout le contenu d'une dépense lui arrive chiffré (`services/expenses.ts`
 *   refuse un ami sans l'app dans un voyage en ligne en clair).
 * - La dépense retient aussi son prénom (`Expense.guests`) : il reste lisible s'il quitte la liste.
 * - Quand il rejoint le voyage, `givePerson` fait passer ce qu'il a payé et ses parts à son compte.
 *
 * Logique PURE, testée dans expensePeople.test.ts.
 */
import { plannedGuestsOf } from './plannedGuests';
import type { Expense, ExpenseShare, ID, PlannedGuest, Trip, User } from './types';
import { pickAvatarColor, sameName } from './users';

type Accounts = Pick<Expense, 'paidBy' | 'shares'>;

/** Vrai si cette personne a payé la dépense ou en a une part. */
export function concerns(expense: Accounts, personId: ID): boolean {
  return expense.paidBy === personId || expense.shares.some((share) => share.userId === personId);
}

/** Ceux que citent les dépenses COMMUNES : payeurs et parts, remboursements compris. */
export function citedPeople(expenses: readonly Pick<Expense, 'paidBy' | 'shares' | 'visibility'>[]): Set<ID> {
  const ids = new Set<ID>();
  for (const expense of expenses) {
    if (expense.visibility !== 'group') continue;
    ids.add(expense.paidBy);
    expense.shares.forEach((share) => ids.add(share.userId));
  }
  return ids;
}

export interface AccountGuests {
  /** Amis sans l'app proposés dans une nouvelle dépense. */
  choices: PlannedGuest[];
  /** Tous ceux dont l'écran doit savoir écrire le nom : les mêmes, et ceux que seule une dépense cite encore. */
  known: PlannedGuest[];
}

/**
 * Les amis sans l'app d'un voyage. Quelqu'un qui porte le prénom d'un participant n'est pas proposé (il a
 * sans doute rejoint le voyage sans dire « C'est moi » : il compterait deux fois), sauf si une dépense le cite.
 */
export function accountGuests(
  trip: Pick<Trip, 'memberIds' | 'plannedGuests'>,
  expenses: readonly Expense[],
  memberNames: readonly string[],
): AccountGuests {
  const cited = citedPeople(expenses);
  const known = plannedGuestsOf(trip).filter((guest) => !trip.memberIds.includes(guest.id));
  const choices = known.filter((guest) => cited.has(guest.id) || !memberNames.some((name) => sameName(name, guest.name)));
  for (const expense of expenses) {
    for (const guest of expense.guests ?? []) {
      const isNew = !trip.memberIds.includes(guest.id) && !known.some((other) => other.id === guest.id);
      if (isNew && cited.has(guest.id)) known.push(guest);
    }
  }
  return { choices, known };
}

/** Prénoms à garder avec une dépense : les amis sans l'app qu'elle cite. */
export function guestsCitedBy(expense: Accounts, known: readonly PlannedGuest[]): PlannedGuest[] {
  return known.filter((guest) => concerns(expense, guest.id)).map(({ id, name }) => ({ id, name }));
}

/** Ami sans l'app, sous la forme attendue par les avatars et les noms. Sa couleur ne dépend que de lui. */
export function guestAsUser(guest: PlannedGuest): User {
  const seed = Array.from(guest.id).reduce((sum, letter) => sum + (letter.codePointAt(0) ?? 0), 0);
  return { id: guest.id, createdAt: '', updatedAt: '', name: guest.name, color: pickAvatarColor(seed), isSimulated: false };
}

/** Deux parts d'une même personne n'en font qu'une. */
function mergedShares(shares: readonly ExpenseShare[]): ExpenseShare[] {
  const byUser = new Map<ID, ExpenseShare>();
  for (const share of shares) {
    const same = byUser.get(share.userId);
    byUser.set(
      share.userId,
      same ? { ...same, amountMinor: same.amountMinor + share.amountMinor, weight: same.weight + share.weight } : { ...share },
    );
  }
  return [...byUser.values()];
}

/**
 * Fait passer à `toId` ce que `fromId` a payé et ses parts. Les montants ne bougent pas : seul le nom change.
 * `null` : la dépense ne cite pas cette personne.
 */
export function givePerson(
  expense: Pick<Expense, 'paidBy' | 'shares' | 'splitMode' | 'guests'>,
  fromId: ID,
  toId: ID,
): Pick<Expense, 'paidBy' | 'shares' | 'splitMode' | 'guests'> | null {
  if (fromId === toId || !concerns(expense, fromId)) return null;
  const shares = mergedShares(expense.shares.map((share) => (share.userId === fromId ? { ...share, userId: toId } : share)));
  // Deux parts réunies : « à parts égales » serait faux à la prochaine modification.
  const merged = shares.length < expense.shares.length;
  const guests = (expense.guests ?? []).filter((guest) => guest.id !== fromId);
  return {
    paidBy: expense.paidBy === fromId ? toId : expense.paidBy,
    shares,
    splitMode: merged && expense.splitMode === 'equal' ? 'amounts' : expense.splitMode,
    ...(expense.guests ? { guests } : null),
  };
}
