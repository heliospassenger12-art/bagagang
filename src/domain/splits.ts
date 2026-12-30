/**
 * Répartition d'une dépense entre participants.
 * Toutes les fonctions garantissent que la somme des parts est EXACTEMENT
 * égale au montant : les centimes restants sont distribués un par un.
 */
import type { ExpenseShare, ID, SplitMode } from './types';

function unique(ids: readonly ID[]): ID[] {
  return Array.from(new Set(ids));
}

/** Parts égales. 100 centimes entre 3 → 34 / 33 / 33 (les premiers reçoivent le reste). */
export function splitEqually(amountMinor: number, userIds: readonly ID[]): ExpenseShare[] {
  const ids = unique(userIds);
  if (ids.length === 0) return [];
  const base = Math.floor(amountMinor / ids.length);
  const remainder = amountMinor - base * ids.length;
  return ids.map((userId, index) => ({
    userId,
    amountMinor: base + (index < remainder ? 1 : 0),
    weight: 1,
  }));
}

/**
 * Parts pondérées (« 2 parts pour Léa, 1 pour Malik »), méthode du plus fort
 * reste : chacun reçoit sa part arrondie à l'unité inférieure, puis les
 * centimes restants vont à ceux qui étaient le plus près de l'unité suivante.
 */
export function splitByWeights(
  amountMinor: number,
  weights: readonly { userId: ID; weight: number }[],
): ExpenseShare[] {
  const totalWeight = weights.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
  if (weights.length === 0 || totalWeight <= 0) return [];
  const rows = weights.map((entry, index) => {
    const weight = Math.max(0, entry.weight);
    const exact = (amountMinor * weight) / totalWeight;
    const floor = Math.floor(exact + 1e-9);
    return { userId: entry.userId, weight, floor, fraction: exact - floor, index };
  });
  let remainder = amountMinor - rows.reduce((sum, row) => sum + row.floor, 0);
  const byFraction = rows
    .filter((row) => row.weight > 0)
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; remainder > 0 && byFraction.length > 0; i += 1, remainder -= 1) {
    byFraction[i % byFraction.length].floor += 1;
  }
  return rows.map((row) => ({ userId: row.userId, amountMinor: row.floor, weight: row.weight }));
}

/**
 * Montants saisis à la main. `differenceMinor` = ce qu'il reste à répartir
 * (positif) ou ce qui dépasse (négatif) ; la répartition est valide à 0.
 */
export function splitByAmounts(
  amountMinor: number,
  amounts: readonly { userId: ID; amountMinor: number }[],
): { shares: ExpenseShare[]; differenceMinor: number } {
  const shares = amounts.map((entry) => ({ userId: entry.userId, amountMinor: entry.amountMinor, weight: 1 }));
  const sum = shares.reduce((total, share) => total + share.amountMinor, 0);
  return { shares, differenceMinor: amountMinor - sum };
}

/** Une case du partage « en montants » : `null` = rien de saisi (0 est une vraie réponse). */
export interface AmountEntry {
  userId: ID;
  amountMinor: number | null;
}

export interface CompletedAmounts {
  /** Montant de chacun, cases calculées comprises ; une case encore vide vaut 0. */
  amounts: Record<ID, number>;
  /** Personnes dont le montant vient du calcul, pas de la saisie. */
  filledIds: ID[];
  /** Ce qu'il reste à répartir (positif) ou ce qui dépasse (négatif). */
  remainingMinor: number;
}

/**
 * Partage « en montants » : la DERNIÈRE case vide reçoit toute seule ce qui reste, personne n'a de
 * soustraction à faire. Avec `spread`, toutes les cases vides se partagent le reste à parts égales.
 * Des montants qui dépassent déjà le total ne sont jamais compensés : l'écart est rendu tel quel.
 */
export function completeAmounts(
  amountMinor: number,
  entries: readonly AmountEntry[],
  spread = false,
): CompletedAmounts {
  const amounts: Record<ID, number> = {};
  entries.forEach((entry) => {
    amounts[entry.userId] = entry.amountMinor ?? 0;
  });
  const remainingMinor = amountMinor - entries.reduce((sum, entry) => sum + (entry.amountMinor ?? 0), 0);
  const empty = entries.filter((entry) => entry.amountMinor === null).map((entry) => entry.userId);
  if (amountMinor <= 0 || remainingMinor < 0 || empty.length === 0 || (empty.length > 1 && !spread)) {
    return { amounts, filledIds: [], remainingMinor };
  }
  splitEqually(remainingMinor, empty).forEach((share) => {
    amounts[share.userId] = share.amountMinor;
  });
  return { amounts, filledIds: empty, remainingMinor: 0 };
}

/** Plus aucune case vide : ce qui reste s'ajoute à parts égales aux montants (la bouteille partagée). */
export function addRemainder(amountMinor: number, amounts: Readonly<Record<ID, number>>): Record<ID, number> {
  const ids = Object.keys(amounts);
  const rest = amountMinor - ids.reduce((sum, id) => sum + amounts[id], 0);
  if (rest <= 0) return { ...amounts };
  return Object.fromEntries(splitEqually(rest, ids).map((share) => [share.userId, amounts[share.userId] + share.amountMinor]));
}

export type SplitError = 'no-participants' | 'invalid-amount' | 'sum-mismatch' | 'invalid-weights';

export interface SplitInput {
  /** Participants concernés par la dépense, dans l'ordre d'affichage. */
  userIds: readonly ID[];
  /** Mode « parts » : poids par participant (1 par défaut). */
  weights?: Record<ID, number>;
  /** Mode « montants » : montant par participant, en unité mineure (0 par défaut). */
  amounts?: Record<ID, number>;
}

export type SplitResult =
  | { ok: true; shares: ExpenseShare[] }
  | { ok: false; error: SplitError; differenceMinor?: number };

/** Construit les parts selon le mode choisi, ou explique pourquoi c'est impossible. */
export function buildShares(mode: SplitMode, amountMinor: number, input: SplitInput): SplitResult {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return { ok: false, error: 'invalid-amount' };
  const ids = unique(input.userIds);
  if (ids.length === 0) return { ok: false, error: 'no-participants' };

  if (mode === 'equal') return { ok: true, shares: splitEqually(amountMinor, ids) };

  if (mode === 'shares') {
    const weights = ids.map((userId) => ({ userId, weight: input.weights?.[userId] ?? 1 }));
    const valid = weights.every((entry) => Number.isFinite(entry.weight) && entry.weight >= 0);
    const total = weights.reduce((sum, entry) => sum + entry.weight, 0);
    if (!valid || total <= 0) return { ok: false, error: 'invalid-weights' };
    return { ok: true, shares: splitByWeights(amountMinor, weights) };
  }

  const amounts = ids.map((userId) => ({ userId, amountMinor: input.amounts?.[userId] ?? 0 }));
  if (!amounts.every((entry) => Number.isSafeInteger(entry.amountMinor) && entry.amountMinor >= 0)) {
    return { ok: false, error: 'invalid-amount' };
  }
  const { shares, differenceMinor } = splitByAmounts(amountMinor, amounts);
  if (differenceMinor !== 0) return { ok: false, error: 'sum-mismatch', differenceMinor };
  return { ok: true, shares };
}

/** Vérifie qu'une dépense est cohérente : parts entières, positives, sans doublon, somme = montant. */
export function validateExpenseShares(expense: { amountMinor: number; shares: readonly ExpenseShare[] }): boolean {
  const { amountMinor, shares } = expense;
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || shares.length === 0) return false;
  if (new Set(shares.map((share) => share.userId)).size !== shares.length) return false;
  if (!shares.every((share) => Number.isSafeInteger(share.amountMinor) && share.amountMinor >= 0)) return false;
  return shares.reduce((sum, share) => sum + share.amountMinor, 0) === amountMinor;
}
