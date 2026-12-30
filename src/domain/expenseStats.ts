/**
 * Statistiques des dépenses pour les graphiques de l'onglet « Dépenses » :
 * - « Moi » : ma situation (payé, part, remboursements, solde) et les virements conseillés ;
 * - « Chacun » : ce que chaque participant a payé, sa part, son solde ;
 * - « Voyage » : coût total, par personne, par jour, par catégorie.
 *
 * Tout est calculé en entiers (centimes) dans la devise du voyage.
 * CONFIDENTIALITÉ : seules les dépenses COMMUNES (`visibility: 'group'`) entrent
 * dans un chiffre vu par le groupe. Les dépenses perso n'apparaissent que dans
 * `myCost`, pour leur seul propriétaire.
 */
import { computeBalances, expenseToBase, mineFirst, simplifyDebts, type Transfer } from './balances';
import { addDays, diffDays, tripDurationDays } from './dates';
import type { CurrencyCode, Expense, ExpenseCategory, ID, ISODate } from './types';

function isGroup(expense: Pick<Expense, 'visibility'>): boolean {
  return expense.visibility === 'group';
}

/** Division entière arrondie au plus proche (centimes). 0 si le diviseur est nul. */
export function divideMinor(totalMinor: number, by: number): number {
  if (!Number.isFinite(by) || by <= 0) return 0;
  return Math.round(totalMinor / by);
}

// ---------------------------------------------------------------------------
// « Moi »
// ---------------------------------------------------------------------------

/**
 * Une seule vérité à l'écran : le solde, et les virements conseillés qui le règlent. Les comptes deux à
 * deux (« Camille me doit 5 €, je dois 8 € à Thomas ») donneraient d'autres montants que « Qui rembourse
 * qui ? » : ils ne sont plus calculés.
 */
export interface MyPosition {
  /** Ce que j'ai avancé pour le groupe (dépenses communes, hors remboursements). */
  paidMinor: number;
  /** Ma part des dépenses communes. */
  shareMinor: number;
  /** Remboursements que j'ai faits. */
  settlementsPaidMinor: number;
  /** Remboursements que j'ai reçus. */
  settlementsReceivedMinor: number;
  /** Solde : positif = on me doit, négatif = je dois. */
  netMinor: number;
  /** Virements conseillés (les moins nombreux possible) qui me concernent, ceux que JE dois d'abord. */
  transfers: Transfer[];
}

/** Ma situation dans les comptes communs. */
export function myPosition(
  expenses: readonly Expense[],
  meId: ID,
  memberIds: readonly ID[],
  baseCurrency: CurrencyCode,
): MyPosition {
  const group = expenses.filter(isGroup);
  let paidMinor = 0;
  let shareMinor = 0;
  let settlementsPaidMinor = 0;
  let settlementsReceivedMinor = 0;

  for (const expense of group) {
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, baseCurrency);
    const myShare = sharesBase.filter((s) => s.userId === meId).reduce((sum, s) => sum + s.amountMinor, 0);
    if (expense.kind === 'settlement') {
      if (expense.paidBy === meId) settlementsPaidMinor += totalBaseMinor;
      settlementsReceivedMinor += myShare;
    } else {
      if (expense.paidBy === meId) paidMinor += totalBaseMinor;
      shareMinor += myShare;
    }
  }

  const balances = computeBalances(group, memberIds, baseCurrency);
  let transfers: Transfer[] = [];
  try {
    transfers = mineFirst(simplifyDebts(balances), meId).filter((transfer) => transfer.from === meId || transfer.to === meId);
  } catch {
    transfers = []; // données incohérentes : on n'invente aucun virement
  }

  const netMinor = balances[meId] ?? 0;
  return { paidMinor, shareMinor, settlementsPaidMinor, settlementsReceivedMinor, netMinor, transfers };
}

/**
 * Ce que le voyage me coûte : ma part des dépenses communes + MES dépenses perso.
 * Les dépenses perso des autres sont ignorées, même si elles étaient fournies.
 */
export function myCost(
  expenses: readonly Expense[],
  meId: ID,
  baseCurrency: CurrencyCode,
): { shareMinor: number; privateMinor: number; privateCount: number; totalMinor: number } {
  let shareMinor = 0;
  let privateMinor = 0;
  let privateCount = 0;
  for (const expense of expenses) {
    if (expense.kind !== 'expense') continue;
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, baseCurrency);
    if (isGroup(expense)) {
      shareMinor += sharesBase.filter((s) => s.userId === meId).reduce((sum, s) => sum + s.amountMinor, 0);
    } else if (expense.ownerId === meId) {
      privateMinor += totalBaseMinor;
      privateCount += 1;
    }
  }
  return { shareMinor, privateMinor, privateCount, totalMinor: shareMinor + privateMinor };
}

// ---------------------------------------------------------------------------
// « Chacun »
// ---------------------------------------------------------------------------

export interface MemberStats {
  userId: ID;
  /** Total avancé pour le groupe. */
  paidMinor: number;
  /** Sa part des dépenses communes. */
  shareMinor: number;
  /** Remboursements déjà faits : sans eux, « payé − part » ne tombe pas sur le solde affiché. */
  settlementsPaidMinor: number;
  /** Remboursements déjà reçus. */
  settlementsReceivedMinor: number;
  /** Solde : payé − part + remboursé − reçu. Positif = on lui doit. */
  netMinor: number;
  /** Nombre de dépenses communes qu'il ou elle a payées. */
  paidCount: number;
}

/** Chiffres de chaque participant, dans l'ordre du voyage (plus les partis avec un solde non nul). */
export function memberStats(
  expenses: readonly Expense[],
  memberIds: readonly ID[],
  baseCurrency: CurrencyCode,
): MemberStats[] {
  const group = expenses.filter(isGroup);
  const balances = computeBalances(group, memberIds, baseCurrency);
  const stats: Record<ID, MemberStats> = {};
  const ensure = (userId: ID): MemberStats => {
    stats[userId] ??= {
      userId,
      paidMinor: 0,
      shareMinor: 0,
      settlementsPaidMinor: 0,
      settlementsReceivedMinor: 0,
      netMinor: 0,
      paidCount: 0,
    };
    return stats[userId];
  };
  memberIds.forEach(ensure);
  for (const expense of group) {
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, baseCurrency);
    const payer = ensure(expense.paidBy);
    if (expense.kind === 'settlement') {
      payer.settlementsPaidMinor += totalBaseMinor;
      sharesBase.forEach((s) => {
        ensure(s.userId).settlementsReceivedMinor += s.amountMinor;
      });
      continue;
    }
    payer.paidMinor += totalBaseMinor;
    payer.paidCount += 1;
    sharesBase.forEach((s) => {
      ensure(s.userId).shareMinor += s.amountMinor;
    });
  }
  Object.keys(balances).forEach((id) => {
    ensure(id).netMinor = balances[id];
  });
  const extra = Object.keys(stats)
    .filter((id) => !memberIds.includes(id))
    .filter((id) => {
      const row = stats[id];
      return row.netMinor !== 0 || row.paidMinor !== 0 || row.shareMinor !== 0 || row.settlementsPaidMinor !== 0;
    })
    .sort();
  return [...memberIds, ...extra].map((id) => stats[id]);
}

export interface PersonExpenseLine {
  expense: Expense;
  /** Ce qu'il ou elle a payé pour cette dépense (0 si quelqu'un d'autre a payé). */
  paidMinor: number;
  /** Sa part de cette dépense. */
  shareMinor: number;
}

/** Les dépenses COMMUNES d'une personne (payées par elle ou dont elle a une part), plus récentes d'abord. */
export function personExpenses(
  expenses: readonly Expense[],
  userId: ID,
  baseCurrency: CurrencyCode,
): PersonExpenseLine[] {
  const lines: PersonExpenseLine[] = [];
  for (const expense of expenses) {
    if (!isGroup(expense) || expense.kind !== 'expense') continue;
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, baseCurrency);
    const shareMinor = sharesBase.filter((s) => s.userId === userId).reduce((sum, s) => sum + s.amountMinor, 0);
    const paidMinor = expense.paidBy === userId ? totalBaseMinor : 0;
    if (paidMinor === 0 && shareMinor === 0) continue;
    lines.push({ expense, paidMinor, shareMinor });
  }
  return lines.sort((a, b) => {
    if (a.expense.date !== b.expense.date) return a.expense.date < b.expense.date ? 1 : -1;
    if (a.expense.createdAt !== b.expense.createdAt) return a.expense.createdAt < b.expense.createdAt ? 1 : -1;
    return a.expense.id < b.expense.id ? -1 : 1;
  });
}

// ---------------------------------------------------------------------------
// « Voyage »
// ---------------------------------------------------------------------------

export interface TripCost {
  /** Total des dépenses communes (hors remboursements). */
  totalMinor: number;
  expenseCount: number;
  /** Coût moyen par personne : les participants, et qui d'autre a une part (ami sans l'app, participant parti). */
  perPersonMinor: number;
  /** Coût moyen par jour de voyage. */
  perDayMinor: number;
  tripDays: number;
  /** Catégories qui ont des dépenses, de la plus chère à la moins chère. */
  byCategory: { category: ExpenseCategory; minor: number; percent: number }[];
  /** Dépenses par jour, dans l'ordre chronologique (jours sans dépense inclus si l'écart est court). */
  byDay: { day: ISODate; minor: number }[];
  /** Plus grosse dépense commune (montant dans la devise du voyage). */
  biggest: { expense: Expense; minor: number } | null;
}

/** Au-delà de cet écart entre le premier et le dernier jour, on ne montre que les jours avec dépense. */
const MAX_FILLED_DAYS = 14;

/** Pourcentages entiers dont la somme fait exactement 100 (méthode du plus fort reste). */
export function percentages(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
  if (total <= 0) return values.map(() => 0);
  const rows = values.map((value, index) => {
    const exact = (Math.max(0, value) * 100) / total;
    return { index, floor: Math.floor(exact), fraction: exact - Math.floor(exact) };
  });
  let remainder = 100 - rows.reduce((sum, row) => sum + row.floor, 0);
  const order = [...rows].sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; remainder > 0; i += 1, remainder -= 1) order[i % order.length].floor += 1;
  return rows.map((row) => row.floor);
}

/** Récapitulatif du coût du voyage, à partir des seules dépenses communes. */
export function tripCost(
  expenses: readonly Expense[],
  trip: { memberIds: readonly ID[]; startDate: ISODate; endDate: ISODate; oneWay?: boolean },
  baseCurrency: CurrencyCode,
): TripCost {
  const items = expenses.filter((expense) => isGroup(expense) && expense.kind === 'expense');
  let totalMinor = 0;
  const categories = new Map<ExpenseCategory, number>();
  const days = new Map<ISODate, number>();
  const people = new Set<ID>(trip.memberIds);
  let biggest: TripCost['biggest'] = null;
  for (const expense of items) {
    const { totalBaseMinor } = expenseToBase(expense, baseCurrency);
    totalMinor += totalBaseMinor;
    expense.shares.forEach((share) => {
      if (share.amountMinor > 0) people.add(share.userId);
    });
    categories.set(expense.category, (categories.get(expense.category) ?? 0) + totalBaseMinor);
    days.set(expense.date, (days.get(expense.date) ?? 0) + totalBaseMinor);
    if (
      !biggest ||
      totalBaseMinor > biggest.minor ||
      (totalBaseMinor === biggest.minor && expense.date < biggest.expense.date)
    ) {
      biggest = { expense, minor: totalBaseMinor };
    }
  }

  const sortedCategories = [...categories.entries()]
    .filter(([, minor]) => minor > 0)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const percents = percentages(sortedCategories.map(([, minor]) => minor));
  const byCategory = sortedCategories.map(([category, minor], index) => ({ category, minor, percent: percents[index] }));

  const dayKeys = [...days.keys()].sort();
  let byDay: TripCost['byDay'] = dayKeys.map((day) => ({ day, minor: days.get(day) ?? 0 }));
  if (dayKeys.length > 1) {
    const span = diffDays(dayKeys[0], dayKeys[dayKeys.length - 1]);
    if (span > 0 && span < MAX_FILLED_DAYS) {
      byDay = [];
      for (let i = 0; i <= span; i += 1) {
        const day = addDays(dayKeys[0], i);
        byDay.push({ day, minor: days.get(day) ?? 0 });
      }
    }
  }

  // Sans retour prévu : durée inconnue, donc pas de « par jour » (0).
  const tripDays = trip.oneWay ? 0 : tripDurationDays(trip.startDate, trip.endDate);
  return {
    totalMinor,
    expenseCount: items.length,
    perPersonMinor: divideMinor(totalMinor, people.size),
    perDayMinor: tripDays > 0 ? divideMinor(totalMinor, tripDays) : 0,
    tripDays,
    byCategory,
    byDay,
    biggest,
  };
}
