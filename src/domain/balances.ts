/**
 * Soldes du groupe et « qui doit combien à qui ».
 *
 * 1. `computeBalances` calcule le solde de chacun dans la devise du voyage :
 *    positif = le groupe lui doit de l'argent, négatif = il doit de l'argent.
 * 2. `simplifyDebts` transforme ces soldes en un nombre MINIMAL de virements.
 *
 * Seules les dépenses partagées au groupe comptent. Une dépense privée
 * (budget perso) n'entre jamais dans les comptes communs.
 */
import { convertMinor } from './money';
import type { BaseEntity, CurrencyCode, Expense, ID, ISODate } from './types';

export interface Transfer {
  /** Celui qui paie. */
  from: ID;
  /** Celui qui reçoit. */
  to: ID;
  amountMinor: number;
}

type ExpenseLike = Pick<Expense, 'amountMinor' | 'currency' | 'rateToBase' | 'paidBy' | 'shares'>;

/**
 * Convertit une dépense dans la devise du voyage. Les parts converties sont
 * réajustées pour que leur somme soit exactement le total converti (les
 * centimes d'arrondi vont à ceux qui en étaient le plus proches).
 */
export function expenseToBase(
  expense: ExpenseLike,
  baseCurrency: CurrencyCode,
): { totalBaseMinor: number; sharesBase: { userId: ID; amountMinor: number }[] } {
  const rate = expense.currency === baseCurrency ? 1 : expense.rateToBase;
  const totalBaseMinor = convertMinor(expense.amountMinor, expense.currency, baseCurrency, rate);
  const sumShares = expense.shares.reduce((sum, share) => sum + share.amountMinor, 0);
  if (sumShares <= 0) {
    // Dépense sans répartition exploitable : elle ne crée de dette pour personne.
    return { totalBaseMinor, sharesBase: [{ userId: expense.paidBy, amountMinor: totalBaseMinor }] };
  }
  const rows = expense.shares.map((share) => {
    const exact = (totalBaseMinor * share.amountMinor) / sumShares;
    const floor = Math.floor(exact + 1e-9);
    return { userId: share.userId, floor, fraction: exact - floor };
  });
  let remainder = totalBaseMinor - rows.reduce((sum, row) => sum + row.floor, 0);
  const order = [...rows].sort((a, b) => b.fraction - a.fraction || (a.userId < b.userId ? -1 : 1));
  for (let i = 0; remainder > 0 && order.length > 0; i += 1, remainder -= 1) {
    order[i % order.length].floor += 1;
  }
  return { totalBaseMinor, sharesBase: rows.map((row) => ({ userId: row.userId, amountMinor: row.floor })) };
}

function countsForGroup(expense: Pick<Expense, 'visibility'>): boolean {
  return expense.visibility === 'group';
}

/**
 * Solde de chaque participant dans la devise du voyage (unité mineure).
 * Celui qui a payé est crédité du total ; chacun est débité de sa part.
 * Un remboursement (`kind: 'settlement'`) suit exactement la même règle.
 * La somme des soldes vaut toujours 0.
 */
export function computeBalances(
  expenses: readonly Expense[],
  memberIds: readonly ID[],
  baseCurrency: CurrencyCode,
): Record<ID, number> {
  const balances: Record<ID, number> = {};
  memberIds.forEach((id) => {
    balances[id] = 0;
  });
  for (const expense of expenses) {
    if (!countsForGroup(expense)) continue;
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, baseCurrency);
    balances[expense.paidBy] = (balances[expense.paidBy] ?? 0) + totalBaseMinor;
    for (const share of sharesBase) {
      balances[share.userId] = (balances[share.userId] ?? 0) - share.amountMinor;
    }
  }
  return balances;
}

/** Au-delà, le calcul exact deviendrait trop lent sur un téléphone : on passe à une méthode approchée. */
const EXACT_LIMIT = 16;

interface Entry {
  id: ID;
  amount: number;
}

/** Règle un groupe dont la somme est nulle : le plus gros débiteur paie le plus gros créancier, etc. */
function settleGreedy(entries: readonly Entry[]): Transfer[] {
  const byAmountThenId = (a: Entry, b: Entry) => b.amount - a.amount || (a.id < b.id ? -1 : 1);
  const creditors = entries.filter((e) => e.amount > 0).map((e) => ({ ...e }));
  const debtors = entries.filter((e) => e.amount < 0).map((e) => ({ id: e.id, amount: -e.amount }));
  const transfers: Transfer[] = [];
  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort(byAmountThenId);
    debtors.sort(byAmountThenId);
    const creditor = creditors[0];
    const debtor = debtors[0];
    const amount = Math.min(creditor.amount, debtor.amount);
    transfers.push({ from: debtor.id, to: creditor.id, amountMinor: amount });
    creditor.amount -= amount;
    debtor.amount -= amount;
    if (creditor.amount === 0) creditors.shift();
    if (debtor.amount === 0) debtors.shift();
  }
  return transfers;
}

/**
 * Découpe les participants en un MAXIMUM de sous-groupes dont la somme des
 * soldes vaut 0. Chaque sous-groupe de k personnes se règle en k-1 virements :
 * plus il y a de sous-groupes, moins il y a de virements au total.
 * (Programmation dynamique sur les sous-ensembles, exacte.)
 */
function partitionIntoZeroSumGroups(entries: readonly Entry[]): Entry[][] {
  const n = entries.length;
  const size = 1 << n;
  const sums = new Float64Array(size);
  const best = new Int16Array(size);
  for (let mask = 1; mask < size; mask += 1) {
    const lowBit = mask & -mask;
    const index = 31 - Math.clz32(lowBit);
    sums[mask] = sums[mask ^ lowBit] + entries[index].amount;
    let max = 0;
    for (let i = 0; i < n; i += 1) {
      const bit = 1 << i;
      if (mask & bit && best[mask ^ bit] > max) max = best[mask ^ bit];
    }
    best[mask] = max + (sums[mask] === 0 ? 1 : 0);
  }
  // On remonte le chemin optimal : chaque fois qu'on retombe sur une somme nulle, un groupe est complet.
  const groups: Entry[][] = [];
  let current: Entry[] = [];
  let mask = size - 1;
  while (mask !== 0) {
    const target = best[mask] - (sums[mask] === 0 ? 1 : 0);
    let chosen = -1;
    for (let i = 0; i < n; i += 1) {
      const bit = 1 << i;
      if (mask & bit && best[mask ^ bit] === target) {
        chosen = i;
        break;
      }
    }
    if (chosen === -1) break; // ne peut pas arriver, garde-fou
    current.push(entries[chosen]);
    mask ^= 1 << chosen;
    if (mask === 0 || sums[mask] === 0) {
      groups.push(current);
      current = [];
    }
  }
  return groups;
}

/**
 * Transforme des soldes en virements, avec le MOINS de virements possible.
 * Exemple : A doit 10 à B et B doit 10 à C → un seul virement, A paie 10 à C.
 * Lève une erreur si la somme des soldes n'est pas nulle (données incohérentes).
 */
export function simplifyDebts(balances: Record<ID, number>): Transfer[] {
  const entries: Entry[] = Object.keys(balances)
    .sort()
    .map((id) => ({ id, amount: balances[id] }))
    .filter((entry) => entry.amount !== 0);
  if (entries.some((entry) => !Number.isSafeInteger(entry.amount))) {
    throw new Error('Les soldes doivent être des entiers (unité mineure).');
  }
  if (entries.reduce((sum, entry) => sum + entry.amount, 0) !== 0) {
    throw new Error('La somme des soldes doit être nulle.');
  }
  if (entries.length === 0) return [];
  const groups = entries.length <= EXACT_LIMIT ? partitionIntoZeroSumGroups(entries) : [entries];
  const transfers = groups.flatMap((group) => settleGreedy(group));
  return transfers.sort(
    (a, b) => b.amountMinor - a.amountMinor || (a.from < b.from ? -1 : a.from > b.from ? 1 : a.to < b.to ? -1 : 1),
  );
}

/** Virements à l'écran : ce que je dois, puis ce qu'on me doit, puis ceux des autres (l'ordre reçu est gardé). */
export function mineFirst(transfers: readonly Transfer[], meId: ID): Transfer[] {
  const rank = (transfer: Transfer) => (transfer.from === meId ? 0 : transfer.to === meId ? 1 : 2);
  return [...transfers].sort((a, b) => rank(a) - rank(b));
}

export interface UserSummary {
  /** Ce qu'il a avancé pour le groupe. */
  paidMinor: number;
  /** Ce que le voyage lui a coûté (sa part des dépenses communes). */
  shareMinor: number;
  /** Solde : positif = on lui doit, négatif = il doit. Tient compte des remboursements. */
  netMinor: number;
}

/** Vue d'ensemble des dépenses communes (hors remboursements pour les totaux dépensés). */
export function summarize(
  expenses: readonly Expense[],
  memberIds: readonly ID[],
  baseCurrency: CurrencyCode,
): { totalGroupMinor: number; perUser: Record<ID, UserSummary> } {
  const balances = computeBalances(expenses, memberIds, baseCurrency);
  const perUser: Record<ID, UserSummary> = {};
  const ensure = (id: ID): UserSummary => {
    perUser[id] ??= { paidMinor: 0, shareMinor: 0, netMinor: 0 };
    return perUser[id];
  };
  Object.keys(balances).forEach((id) => {
    ensure(id).netMinor = balances[id];
  });
  let totalGroupMinor = 0;
  for (const expense of expenses) {
    if (!countsForGroup(expense) || expense.kind !== 'expense') continue;
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, baseCurrency);
    totalGroupMinor += totalBaseMinor;
    ensure(expense.paidBy).paidMinor += totalBaseMinor;
    sharesBase.forEach((share) => {
      ensure(share.userId).shareMinor += share.amountMinor;
    });
  }
  return { totalGroupMinor, perUser };
}

/** « Mon budget » : mes dépenses privées + ma part des dépenses communes. */
export function personalBudget(
  expenses: readonly Expense[],
  userId: ID,
  baseCurrency: CurrencyCode,
): { privateMinor: number; shareOfGroupMinor: number; totalMinor: number } {
  let privateMinor = 0;
  let shareOfGroupMinor = 0;
  for (const expense of expenses) {
    if (expense.kind !== 'expense') continue;
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, baseCurrency);
    if (countsForGroup(expense)) {
      shareOfGroupMinor += sharesBase.find((share) => share.userId === userId)?.amountMinor ?? 0;
    } else if (expense.ownerId === userId) {
      privateMinor += totalBaseMinor;
    }
  }
  return { privateMinor, shareOfGroupMinor, totalMinor: privateMinor + shareOfGroupMinor };
}

/** Crée la ligne « remboursement » correspondant à un virement proposé. */
export function buildSettlement(
  transfer: Transfer,
  base: { tripId: ID; baseCurrency: CurrencyCode; date: ISODate },
  entity: BaseEntity,
): Expense {
  return {
    ...entity,
    tripId: base.tripId,
    kind: 'settlement',
    title: 'Remboursement',
    amountMinor: transfer.amountMinor,
    currency: base.baseCurrency,
    rateToBase: 1,
    paidBy: transfer.from,
    splitMode: 'amounts',
    shares: [{ userId: transfer.to, amountMinor: transfer.amountMinor, weight: 1 }],
    category: 'other',
    date: base.date,
    note: '',
    ownerId: transfer.from,
    visibility: 'group',
    sharedWith: [],
  };
}
