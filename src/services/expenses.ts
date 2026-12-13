/**
 * Dépenses : toutes les écritures.
 *
 * Deux sortes de dépenses :
 * - COMMUNE (partagée au groupe) : entre dans les comptes « qui doit combien
 *   à qui ». Comme dans les applis de comptes entre amis, tout participant
 *   peut la corriger ou la supprimer.
 * - PERSO (privée) : visible de son auteur seulement, hors comptes du groupe.
 *   Sert à suivre son propre budget.
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { buildSettlement, type Transfer } from '@/domain/balances';
import { todayISO, isValidISODate } from '@/domain/dates';
import { defaultRate, roundRate } from '@/domain/money';
import { GROUP, PRIVATE } from '@/domain/permissions';
import { validateExpenseShares } from '@/domain/splits';
import type {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  ExpenseShare,
  ID,
  ISODate,
  SplitMode,
  Trip,
} from '@/domain/types';

import { ServiceError } from './errors';
import { requireRow, requireText, requireTripMember } from './guards';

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

type ExpenseFields = Omit<Expense, 'id' | 'createdAt' | 'updatedAt' | 'tripId' | 'kind' | 'ownerId'>;

/** Vérifie la saisie et renvoie les champs prêts à enregistrer. */
function buildFields(input: ExpenseInput, trip: Trip, actorId: ID): ExpenseFields {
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
      ...PRIVATE,
    };
  }

  const members = new Set(trip.memberIds);
  if (!members.has(input.paidBy)) throw new ServiceError('invalid', 'payer is not a member');
  if (!input.shares.every((share) => members.has(share.userId))) {
    throw new ServiceError('invalid', 'share for a non-member');
  }
  if (!validateExpenseShares({ amountMinor: input.amountMinor, shares: input.shares })) {
    throw new ServiceError('invalid', 'shares do not match the amount');
  }
  return {
    ...common,
    paidBy: input.paidBy,
    splitMode: input.splitMode,
    shares: input.shares.map((share) => ({ ...share })),
    ...GROUP,
  };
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
  return db.update('expenses', expenseId, buildFields(input, trip, expense.ownerId)) ?? expense;
}

export async function deleteExpense(expenseId: ID, actorId: ID): Promise<void> {
  const expense = requireRow('expenses', expenseId);
  requireCanEdit(expense, actorId);
  db.remove('expenses', expenseId);
}

/**
 * Enregistre un remboursement (« Malik a remboursé 30 € à Léa »). Il entre
 * dans les comptes comme une dépense payée par celui qui rembourse, au seul
 * bénéfice de celui qui reçoit.
 */
export async function recordSettlement(
  tripId: ID,
  transfer: Transfer,
  actorId: ID,
  date: ISODate = todayISO(),
): Promise<Expense> {
  const trip = requireTripMember(tripId, actorId);
  const members = new Set(trip.memberIds);
  if (!members.has(transfer.from) || !members.has(transfer.to) || transfer.from === transfer.to) {
    throw new ServiceError('invalid', 'transfer participants');
  }
  if (!Number.isSafeInteger(transfer.amountMinor) || transfer.amountMinor <= 0) {
    throw new ServiceError('invalid', 'amount');
  }
  const settlement = buildSettlement(transfer, { tripId, baseCurrency: trip.baseCurrency, date }, newEntity());
  return db.insert('expenses', { ...settlement, ownerId: actorId });
}
