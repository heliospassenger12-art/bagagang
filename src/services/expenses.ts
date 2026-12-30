/**
 * Dépenses : toutes les écritures.
 *
 * Deux sortes de dépenses :
 * - COMMUNE (partagée au groupe) : entre dans les comptes « qui doit combien
 *   à qui ». Comme dans les applis de comptes entre amis, tout participant
 *   peut la corriger ou la supprimer. Une modification laisse une trace
 *   (`editedBy`, `editedAt`), lue dans la fiche et dans « Quoi de neuf ».
 * - PERSO (privée) : visible de son auteur seulement, hors comptes du groupe.
 *   Sert à suivre son propre budget.
 *
 * Un ami SANS l'app (personne prévue du voyage) peut avoir payé et avoir une
 * part : voir `domain/expensePeople.ts`. Quand il rejoint le voyage,
 * `giveGuestExpenses` lui rend ses comptes.
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { syncState } from '@/data/syncState';
import { buildSettlement, type Transfer } from '@/domain/balances';
import { todayISO, isValidISODate } from '@/domain/dates';
import { accountGuests, citedPeople, givePerson, guestsCitedBy } from '@/domain/expensePeople';
import { defaultRate, roundRate } from '@/domain/money';
import { GROUP, PRIVATE } from '@/domain/permissions';
import { plannedGuestsOf } from '@/domain/plannedGuests';
import { validateExpenseShares } from '@/domain/splits';
import type {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  ExpenseShare,
  ID,
  ISODate,
  PlannedGuest,
  SplitMode,
  Trip,
} from '@/domain/types';

import { ServiceError } from './errors';
import { requireRow, requireText, requireTripMember } from './guards';
import { isTripSealed } from './sync/vault';

export interface ExpenseInput {
  title: string;
  /** Montant total, en unité mineure de `currency` (centimes). */
  amountMinor: number;
  currency: CurrencyCode;
  /** 1 unité de `currency` = `rateToBase` unités de la devise du voyage. Calculé si absent. */
  rateToBase?: number;
  paidBy: ID;
  splitMode: SplitMode;
  /** Parts calculées avec `buildShares` (src/domain/splits). Ignorées pour une dépense perso. */
  shares: ExpenseShare[];
  category: ExpenseCategory;
  date: ISODate;
  note?: string;
  /** Dépense perso : visible de moi seul, hors comptes du groupe. */
  isPrivate?: boolean;
}

type ExpenseFields = Omit<Expense, 'id' | 'createdAt' | 'updatedAt' | 'tripId' | 'kind' | 'ownerId' | 'editedBy' | 'editedAt'>;

const groupExpenses = (tripId: ID) => db.list('expenses', (row) => row.tripId === tripId && row.visibility === 'group');

/**
 * Un ami sans l'app peut figurer dans les comptes de ce voyage. Seule exception : un voyage en ligne EN CLAIR
 * (d'avant le chiffrement), où la base vérifie que chaque payeur a un compte.
 */
export function canCountGuests(tripId: ID): boolean {
  return !syncState.isTripOnline(tripId) || isTripSealed(tripId);
}

/** Qui peut figurer dans les comptes : participants, amis sans l'app, et ceux qu'une dépense cite déjà. */
function accountPeople(trip: Trip): { ids: Set<ID>; guests: PlannedGuest[] } {
  const expenses = groupExpenses(trip.id);
  const guests = canCountGuests(trip.id) ? accountGuests(trip, expenses, []).known : [];
  return { ids: new Set([...trip.memberIds, ...guests.map((guest) => guest.id), ...citedPeople(expenses)]), guests };
}

/** Prénoms des amis sans l'app, gardés avec la dépense qui les cite. Rien à écrire s'il n'y en a pas. */
function citedGuests(accounts: Pick<Expense, 'paidBy' | 'shares'>, guests: readonly PlannedGuest[], previous?: Expense): Pick<Expense, 'guests'> {
  const cited = guestsCitedBy(accounts, guests);
  return cited.length > 0 || previous?.guests ? { guests: cited } : {};
}

/** Vérifie la saisie et renvoie les champs prêts à enregistrer. */
function buildFields(input: ExpenseInput, trip: Trip, actorId: ID, previous?: Expense): ExpenseFields {
  const title = requireText(input.title, 'title');
  if (!Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new ServiceError('invalid', 'amount');
  }
  if (!isValidISODate(input.date)) throw new ServiceError('invalid', 'date');
  const sameCurrency = input.currency === trip.baseCurrency;
  const rateToBase = sameCurrency ? 1 : roundRate(input.rateToBase ?? defaultRate(input.currency, trip.baseCurrency));
  if (!sameCurrency && input.rateToBase !== undefined && !(input.rateToBase > 0)) {
    throw new ServiceError('invalid', 'rate');
  }
  const common = {
    title,
    amountMinor: input.amountMinor,
    currency: input.currency,
    rateToBase,
    category: input.category,
    date: input.date,
    note: (input.note ?? '').trim(),
  };

  if (input.isPrivate) {
    // Dépense perso : payée par moi, pour moi.
    return {
      ...common,
      paidBy: actorId,
      splitMode: 'equal',
      shares: [{ userId: actorId, amountMinor: input.amountMinor, weight: 1 }],
      ...(previous?.guests ? { guests: [] } : null),
      ...PRIVATE,
    };
  }

  const people = accountPeople(trip);
  if (!people.ids.has(input.paidBy)) throw new ServiceError('invalid', 'payer is not in the trip');
  if (!input.shares.every((share) => people.ids.has(share.userId))) {
    throw new ServiceError('invalid', 'share for someone outside the trip');
  }
  if (!validateExpenseShares({ amountMinor: input.amountMinor, shares: input.shares })) {
    throw new ServiceError('invalid', 'shares do not match the amount');
  }
  return {
    ...common,
    paidBy: input.paidBy,
    splitMode: input.splitMode,
    shares: input.shares.map((share) => ({ ...share })),
    ...citedGuests(input, people.guests, previous),
    ...GROUP,
  };
}

/** Même contenu, quel que soit l'ordre des champs (celui d'une ligne reçue du serveur peut différer). */
function sameFields(expense: Expense, fields: ExpenseFields): boolean {
  const print = (value: unknown) =>
    JSON.stringify(value, (_key, part: unknown) =>
      part && typeof part === 'object' && !Array.isArray(part) ? Object.fromEntries(Object.entries(part).sort()) : part,
    );
  return (Object.keys(fields) as (keyof ExpenseFields)[]).every((key) => print(fields[key]) === print(expense[key]));
}

export async function createExpense(tripId: ID, input: ExpenseInput, actorId: ID): Promise<Expense> {
  const trip = requireTripMember(tripId, actorId);
  const expense: Expense = {
    ...newEntity(),
    tripId,
    kind: 'expense',
    ownerId: actorId,
    ...buildFields(input, trip, actorId),
  };
  return db.insert('expenses', expense);
}

/** Qui peut modifier ou supprimer : l'auteur pour une dépense perso, tout participant pour une dépense commune. */
function requireCanEdit(expense: Expense, actorId: ID): Trip {
  const trip = requireTripMember(expense.tripId, actorId);
  if (expense.visibility !== 'group' && expense.ownerId !== actorId) {
    throw new ServiceError('forbidden', 'private expense of someone else');
  }
  return trip;
}

export async function updateExpense(expenseId: ID, input: ExpenseInput, actorId: ID): Promise<Expense> {
  const expense = requireRow('expenses', expenseId);
  const trip = requireCanEdit(expense, actorId);
  if (expense.kind === 'settlement') throw new ServiceError('invalid', 'a settlement can only be deleted');
  const wasPrivate = expense.visibility !== 'group';
  const becomesPrivate = !!input.isPrivate;
  // Passer de commune à perso (ou l'inverse) change qui voit la dépense : réservé à son auteur.
  if (wasPrivate !== becomesPrivate && expense.ownerId !== actorId) {
    throw new ServiceError('forbidden', 'only the author changes the privacy of an expense');
  }
  const fields = buildFields(input, trip, expense.ownerId, expense);
  if (sameFields(expense, fields)) return expense; // enregistrée sans rien changer : ni envoi, ni trace
  // Tout le monde peut corriger une dépense commune : on dit qui l'a fait, et quand.
  const trace = wasPrivate || becomesPrivate ? null : { editedBy: actorId, editedAt: new Date().toISOString() };
  return db.update('expenses', expenseId, { ...fields, ...trace }) ?? expense;
}

export async function deleteExpense(expenseId: ID, actorId: ID): Promise<void> {
  const expense = requireRow('expenses', expenseId);
  requireCanEdit(expense, actorId);
  db.remove('expenses', expenseId);
}

/**
 * Enregistre un remboursement (« Malik a remboursé 30 € à Léa »). Il entre
 * dans les comptes comme une dépense payée par celui qui rembourse, au seul
 * bénéfice de celui qui reçoit. Le montant peut être PARTIEL : ce qui reste dû
 * est recalculé tout seul.
 */
export async function recordSettlement(
  tripId: ID,
  transfer: Transfer,
  actorId: ID,
  date: ISODate = todayISO(),
): Promise<Expense> {
  const trip = requireTripMember(tripId, actorId);
  const people = accountPeople(trip);
  if (!people.ids.has(transfer.from) || !people.ids.has(transfer.to) || transfer.from === transfer.to) {
    throw new ServiceError('invalid', 'transfer participants');
  }
  if (!Number.isSafeInteger(transfer.amountMinor) || transfer.amountMinor <= 0) {
    throw new ServiceError('invalid', 'amount');
  }
  const settlement = buildSettlement(transfer, { tripId, baseCurrency: trip.baseCurrency, date }, newEntity());
  return db.insert('expenses', { ...settlement, ...citedGuests(settlement, people.guests), ownerId: actorId });
}

/**
 * L'ami sans l'app `guestId` a rejoint le voyage : ce qu'il a payé, ses parts et ses remboursements passent au
 * compte `toUserId`, sans changer un centime. Tout participant peut le faire, comme il peut corriger une dépense
 * commune. Renvoie le nombre de dépenses concernées.
 */
export function giveGuestExpenses(tripId: ID, guestId: ID, toUserId: ID, actorId: ID): number {
  const trip = requireTripMember(tripId, actorId);
  if (!trip.memberIds.includes(toUserId) || trip.memberIds.includes(guestId)) throw new ServiceError('invalid', 'guest or member');
  let changed = 0;
  for (const expense of groupExpenses(tripId)) {
    const fields = givePerson(expense, guestId, toUserId);
    if (!fields) continue;
    changed += 1;
    const toOneself = expense.kind === 'settlement' && fields.shares.every((share) => share.userId === fields.paidBy);
    if (toOneself) db.remove('expenses', expense.id);
    else db.update('expenses', expense.id, fields);
  }
  // Sa place parmi les personnes prévues n'a plus lieu d'être ; seul le créateur du voyage peut la retirer.
  const guests = plannedGuestsOf(trip);
  if (trip.createdBy === actorId && guests.some((guest) => guest.id === guestId)) {
    db.update('trips', tripId, { plannedGuests: guests.filter((guest) => guest.id !== guestId) });
  }
  return changed;
}

/**
 * « C'est moi » : tout ce que les dépenses notent à la place que j'ai prise en rejoignant passe à mon compte.
 * Rappelé après chaque synchronisation : un téléphone resté sans réseau peut encore envoyer une dépense à ce nom.
 */
export function takeMyGuestPlaces(me: ID): void {
  for (const [tripId, guestId] of Object.entries(syncState.get().guestPlaces)) {
    const trip = db.get('trips', tripId);
    if (trip?.memberIds.includes(me) && !trip.memberIds.includes(guestId)) giveGuestExpenses(tripId, guestId, me, me);
  }
}
