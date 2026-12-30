/**
 * Logique PURE des écrans de dépenses (aucun import React) : le brouillon du
 * formulaire, sa validation en direct et le classement par jour.
 * Tout l'argent reste en entiers (centimes) : on ne fait que lire la saisie
 * avec `parseAmountInput` et déléguer les calculs à `src/domain`.
 */
import { guessExpenseCategory } from '@/domain/expenseCategory';
import { convertMinor, defaultRate, getCurrency, parseAmountInput } from '@/domain/money';
import { addRemainder, buildShares, completeAmounts, type AmountEntry, type SplitError } from '@/domain/splits';
import type {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  ExpenseShare,
  ID,
  ISODate,
  SplitMode,
} from '@/domain/types';
import type { ExpenseInput } from '@/services/expenses';

/** Ordre d'affichage des catégories dans le formulaire. */
export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'food',
  'groceries',
  'lodging',
  'transport',
  'activities',
  'shopping',
  'other',
];

/** Nombre maximal de parts par personne (mode « Parts »). */
export const MAX_WEIGHT = 20;

/** Ce que l'utilisateur est en train de saisir (textes bruts des champs). */
export interface ExpenseDraft {
  title: string;
  amountText: string;
  currency: CurrencyCode;
  /** Taux saisi : 1 unité de `currency` = ? unités de la devise du voyage. */
  rateText: string;
  paidBy: ID;
  date: ISODate;
  /** Catégorie choisie ; `null` : rien de choisi, elle est devinée d'après le titre. */
  category: ExpenseCategory | null;
  isPrivate: boolean;
  splitMode: SplitMode;
  /** Participants cochés dans la répartition. */
  included: ID[];
  /** Mode « Parts » : nombre de parts par participant (1 si absent). */
  weights: Record<ID, number>;
  /** Mode « Montants » : texte saisi par participant. */
  amountTexts: Record<ID, string>;
  /** Mode « Montants » : les cases vides se partagent ce qui reste, à parts égales. */
  spreadRest?: boolean;
  note: string;
}

/** Taux → texte de champ à la française (« 0,92 »), sans notation scientifique. */
export function rateToInput(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return '1';
  let text = String(rate);
  if (text.includes('e')) text = rate.toFixed(10).replace(/0+$/, '').replace(/\.$/, '');
  return text.replace('.', ',');
}

/** Lit un taux saisi (« 0,92 » ou « 0.92 »). `null` si vide, nul ou illisible. */
export function parseRateInput(text: string): number | null {
  const cleaned = text.trim().replace(/[\s  ]/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** 1250 centimes → « 12,50 » (texte d'un champ de saisie, sans symbole). Calcul sur des entiers. */
export function minorToInput(minor: number, currency: CurrencyCode): string {
  const { decimals } = getCurrency(currency);
  const safe = Math.max(0, Math.round(minor));
  if (decimals === 0) return String(safe);
  const factor = 10 ** decimals;
  return `${Math.floor(safe / factor)},${String(safe % factor).padStart(decimals, '0')}`;
}

/** Brouillon d'une nouvelle dépense : commune, payée par moi, partagée entre tout le monde. */
export function newDraft(params: {
  baseCurrency: CurrencyCode;
  memberIds: readonly ID[];
  meId: ID;
  today: ISODate;
  isPrivate?: boolean;
  category?: ExpenseCategory;
}): ExpenseDraft {
  return {
    title: '',
    amountText: '',
    currency: params.baseCurrency,
    rateText: '1',
    paidBy: params.meId,
    date: params.today,
    category: params.category ?? null,
    isPrivate: !!params.isPrivate,
    splitMode: 'equal',
    included: [...params.memberIds],
    weights: {},
    amountTexts: {},
    note: '',
  };
}

/** Brouillon pré-rempli avec une dépense enregistrée (écran de modification). */
export function draftFromExpense(
  expense: Expense,
  baseCurrency: CurrencyCode,
  memberIds: readonly ID[],
): ExpenseDraft {
  const isPrivate = expense.visibility !== 'group';
  // Une dépense perso n'a pas de répartition : si on la rend commune, tout le monde est coché par défaut.
  const concerned = new Set(
    expense.shares.filter((share) => expense.splitMode !== 'shares' || share.weight > 0).map((share) => share.userId),
  );
  const weights: Record<ID, number> = {};
  const amountTexts: Record<ID, string> = {};
  if (!isPrivate) {
    for (const share of expense.shares) {
      if (expense.splitMode === 'shares' && share.weight > 0) weights[share.userId] = share.weight;
      if (expense.splitMode === 'amounts') amountTexts[share.userId] = minorToInput(share.amountMinor, expense.currency);
    }
  }
  return {
    title: expense.title,
    amountText: minorToInput(expense.amountMinor, expense.currency),
    currency: expense.currency,
    rateText: rateToInput(expense.currency === baseCurrency ? 1 : expense.rateToBase),
    paidBy: expense.paidBy,
    date: expense.date,
    category: expense.category,
    isPrivate,
    splitMode: isPrivate ? 'equal' : expense.splitMode,
    included: isPrivate ? [...memberIds] : memberIds.filter((id) => concerned.has(id)),
    weights,
    amountTexts,
    note: expense.note,
  };
}

/** Champs à remettre à zéro quand on change de devise : le taux indicatif de la nouvelle devise. */
export function currencyPatch(currency: CurrencyCode, baseCurrency: CurrencyCode): Partial<ExpenseDraft> {
  return { currency, rateText: rateToInput(defaultRate(currency, baseCurrency)) };
}

/** Mode « Montants » : ce que chacun a saisi (`null` = case vide), et les saisies illisibles. */
function amountEntries(draft: ExpenseDraft, participantIds: readonly ID[]): { entries: AmountEntry[]; invalidIds: ID[] } {
  const invalidIds: ID[] = [];
  const entries = participantIds.map((userId) => {
    const text = draft.amountTexts[userId] ?? '';
    const amountMinor = text.trim() === '' ? null : parseAmountInput(text, draft.currency);
    if (amountMinor === null && text.trim() !== '') invalidIds.push(userId);
    return { userId, amountMinor };
  });
  return { entries, invalidIds };
}

/**
 * « Répartir le reste également » : entre les cases vides s'il y en a, sinon le reste s'ajoute à chacun
 * (la bouteille commune, une fois les plats notés).
 */
export function spreadRemainder(draft: ExpenseDraft, memberIds: readonly ID[]): Partial<ExpenseDraft> {
  const participantIds = memberIds.filter((id) => draft.included.includes(id));
  const { entries } = amountEntries(draft, participantIds);
  if (entries.some((entry) => entry.amountMinor === null)) return { spreadRest: true };
  const typed = Object.fromEntries(entries.map((entry) => [entry.userId, entry.amountMinor ?? 0]));
  const amounts = addRemainder(parseAmountInput(draft.amountText, draft.currency) ?? 0, typed);
  const texts = Object.fromEntries(participantIds.map((id) => [id, minorToInput(amounts[id], draft.currency)]));
  return { amountTexts: { ...draft.amountTexts, ...texts } };
}

export type DraftSplitError = SplitError | 'invalid-member-amount';

/** Résultat de la validation en direct du brouillon. */
export interface DraftEvaluation {
  /** Montant total valide (> 0), sinon `null`. */
  amountMinor: number | null;
  amountError: 'required' | 'invalid' | null;
  titleMissing: boolean;
  /** `true` si la devise de la dépense n'est pas celle du voyage. */
  foreign: boolean;
  /** Taux valide, sinon `null` (toujours 1 dans la devise du voyage). */
  rate: number | null;
  /** Montant converti dans la devise du voyage (aperçu « ≈ 92,00 € »). */
  baseMinor: number | null;
  /** Participants cochés, dans l'ordre du voyage. */
  participantIds: ID[];
  /** Part calculée de chacun (vide tant que la répartition est impossible). */
  shareByUser: Record<ID, number>;
  /** Mode « Montants » : ceux dont la case, laissée vide, a reçu ce qui restait (voir `shareByUser`). */
  filledIds: ID[];
  splitError: DraftSplitError | null;
  /** Mode « Montants » : reste à répartir (négatif = trop réparti). `null` si incalculable. */
  remainingMinor: number | null;
  /** Mode « Montants » : participants dont la saisie est illisible. */
  invalidAmountIds: ID[];
  /** Catégorie choisie, sinon devinée d'après le titre ; `null` : rien ne la dit (elle sera « Autre »). */
  category: ExpenseCategory | null;
  /** Données prêtes pour le service, ou `null` s'il reste une erreur. */
  input: ExpenseInput | null;
}

/** Valide le brouillon et calcule tout ce que le formulaire affiche en direct. */
export function evaluateDraft(
  draft: ExpenseDraft,
  baseCurrency: CurrencyCode,
  memberIds: readonly ID[],
): DraftEvaluation {
  const parsed = parseAmountInput(draft.amountText, draft.currency);
  const amountMinor = parsed !== null && parsed > 0 ? parsed : null;
  const amountError = draft.amountText.trim() === '' ? 'required' : amountMinor === null ? 'invalid' : null;
  const titleMissing = draft.title.trim() === '';
  const foreign = draft.currency !== baseCurrency;
  const rate = foreign ? parseRateInput(draft.rateText) : 1;
  const baseMinor =
    amountMinor !== null && rate !== null ? convertMinor(amountMinor, draft.currency, baseCurrency, rate) : null;

  let participantIds: ID[] = [];
  let shares: ExpenseShare[] = [];
  let splitError: DraftSplitError | null = null;
  let remainingMinor: number | null = null;
  let filledIds: ID[] = [];
  let invalidAmountIds: ID[] = [];

  if (!draft.isPrivate) {
    participantIds = memberIds.filter((id) => draft.included.includes(id));
    let amounts: Record<ID, number> = {};
    if (draft.splitMode === 'amounts') {
      const typed = amountEntries(draft, participantIds);
      const completed = completeAmounts(amountMinor ?? 0, typed.entries, draft.spreadRest);
      invalidAmountIds = typed.invalidIds;
      // Une saisie illisible ou un total manquant : rien n'est calculé à partir de là.
      if (invalidAmountIds.length === 0) ({ amounts, filledIds } = completed);
    }
    if (participantIds.length === 0) {
      splitError = 'no-participants';
    } else if (invalidAmountIds.length > 0) {
      splitError = 'invalid-member-amount';
    } else if (amountMinor === null) {
      splitError = 'invalid-amount';
    } else {
      const result = buildShares(draft.splitMode, amountMinor, {
        userIds: participantIds,
        weights: draft.weights,
        amounts,
      });
      if (result.ok) {
        shares = result.shares;
        if (draft.splitMode === 'amounts') remainingMinor = 0;
      } else {
        splitError = result.error;
        remainingMinor = result.differenceMinor ?? null;
      }
    }
  }

  const shareByUser: Record<ID, number> = {};
  shares.forEach((share) => {
    shareByUser[share.userId] = share.amountMinor;
  });

  const category = draft.category ?? guessExpenseCategory(draft.title);
  const valid = !titleMissing && amountMinor !== null && rate !== null && (draft.isPrivate || splitError === null);
  const input: ExpenseInput | null =
    valid && amountMinor !== null && rate !== null
      ? {
          title: draft.title.trim(),
          amountMinor,
          currency: draft.currency,
          rateToBase: foreign ? rate : undefined,
          paidBy: draft.paidBy,
          splitMode: draft.isPrivate ? 'equal' : draft.splitMode,
          shares,
          category: category ?? 'other',
          date: draft.date,
          note: draft.note.trim(),
          isPrivate: draft.isPrivate,
        }
      : null;

  return {
    amountMinor,
    amountError,
    titleMissing,
    foreign,
    rate,
    baseMinor,
    participantIds,
    shareByUser,
    filledIds,
    splitError,
    remainingMinor,
    invalidAmountIds,
    category,
    input,
  };
}

/** Reprend une dépense enregistrée telle quelle, en la rendant commune (envoi d'une dépense perso dans le chat). */
export function inputFromExpense(expense: Expense, isPrivate: boolean): ExpenseInput {
  return {
    title: expense.title,
    amountMinor: expense.amountMinor,
    currency: expense.currency,
    rateToBase: expense.rateToBase,
    paidBy: expense.paidBy,
    splitMode: expense.splitMode,
    shares: expense.shares.map((share) => ({ ...share })),
    category: expense.category,
    date: expense.date,
    note: expense.note,
    isPrivate,
  };
}

/** Range les dépenses par jour, du plus récent au plus ancien (et la dernière saisie en premier dans un jour). */
export function groupExpensesByDay(expenses: readonly Expense[]): { day: ISODate; items: Expense[] }[] {
  const sorted = [...expenses].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
    return a.id < b.id ? -1 : 1;
  });
  const groups: { day: ISODate; items: Expense[] }[] = [];
  for (const expense of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.day === expense.date) last.items.push(expense);
    else groups.push({ day: expense.date, items: [expense] });
  }
  return groups;
}

/** Celui qui REÇOIT un remboursement (celui qui paie est `paidBy`). */
export function settlementReceiver(settlement: Pick<Expense, 'shares' | 'paidBy'>): ID {
  return settlement.shares[0]?.userId ?? settlement.paidBy;
}

/** Sens d'un solde : on me doit, je dois, ou rien. */
export function balanceKind(netMinor: number): 'owed' | 'owes' | 'even' {
  return netMinor > 0 ? 'owed' : netMinor < 0 ? 'owes' : 'even';
}

/** Largeur (0 à 100 %) de la barre d'un solde par rapport au plus gros solde du groupe. */
export function balanceBarPercent(netMinor: number, balances: readonly number[]): number {
  const max = balances.reduce((highest, value) => Math.max(highest, Math.abs(value)), 0);
  if (max === 0 || netMinor === 0) return 0;
  // Minimum 4 % : un petit solde reste visible.
  return Math.max(4, Math.round((Math.abs(netMinor) * 100) / max));
}
