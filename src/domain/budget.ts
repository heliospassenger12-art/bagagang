/**
 * Budget du séjour : enveloppe de chacun (min / max pour tout le séjour sur place, par personne) et
 * fourchette commune du groupe, pour ORIENTER les suggestions (lieux, repas, activités, logement).
 *
 * Règles :
 * - le budget est privé et rangé dans la fiche de la personne (`UserProfile.tripBudgets`) : partager ses envies ne le
 *   montre JAMAIS. Le montrer est un geste à part (`shareMyBudget`), qui en pose une copie dans `TripInterests` ;
 *   seuls les budgets montrés comptent pour le groupe (jamais un montant deviné chez un autre) ;
 * - fourchette commune = le plus haut des minimums et le plus bas des maximums (ce qui va à tout le monde) ;
 * - les repères (part logement / repas / activités, niveaux €, €€, €€€) sont des ESTIMATIONS BagaGang,
 *   toujours affichées avec « ≈ » : ce ne sont jamais des prix de lieux.
 */
import { canView } from './permissions';
import { defaultRate, convertMinor, getCurrency } from './money';
import type { Place, PlaceKind, PriceLevel } from './places';
import type { CurrencyCode, ID, Trip, TripBudget, TripInterests, UserProfile } from './types';

/** Plafond d'un montant saisi (10 millions d'unités) : au-delà, c'est une faute de frappe. */
const MAX_MAJOR = 10_000_000;

/** Part du budget par jour, repère : logement 40 %, repas 35 %, activités et sorties 25 %. */
export const BUDGET_SHARES = { lodging: 0.4, food: 0.35, activities: 0.25 } as const;

/** Repas par jour comptés pour le repère d'un repas (petit-déjeuner léger, déjeuner, dîner). */
const MEALS_PER_DAY = 2.5;

/** Seuils en euros (repère) : prix d'UN repas, et activités d'UNE journée, par personne. */
const MEAL_LEVELS_EUR = [12, 30] as const;
const ACTIVITY_LEVELS_EUR = [5, 20, 45] as const;

/** Budget vide (aucune borne). */
export function isEmptyBudget(budget: TripBudget | null | undefined): boolean {
  return !budget || (budget.minMinor === null && budget.maxMinor === null);
}

type BudgetRow = Pick<TripInterests, 'visibility' | 'budget'>;

/** Vrai si le gang voit ce budget : les envies sont partagées ET la personne a choisi de le montrer. */
export function budgetShared(row: BudgetRow | null | undefined): boolean {
  return !!row && row.visibility !== 'private' && !isEmptyBudget(row.budget);
}

/** Mon budget : celui que je montre, sinon celui de ma fiche, sinon celui d'une ligne privée d'avant (31/12). */
export function myBudgetOf(
  row: BudgetRow | null | undefined,
  profile: Pick<UserProfile, 'tripBudgets'> | null | undefined,
  tripId: ID,
): TripBudget | null {
  const kept = profile?.tripBudgets;
  const mine = budgetShared(row) ? row?.budget : ((kept && Object.hasOwn(kept, tripId) ? kept[tripId] : null) ?? row?.budget);
  return mine && !isEmptyBudget(mine) ? mine : null;
}

/** Voyages dont on garde le budget au plus : les plus anciens s'effacent. */
export const MOST_TRIP_BUDGETS = 60;

/** Mes budgets, avec celui de ce voyage remplacé (ou retiré avec `null`), le plus récent en dernier. */
export function withTripBudget(kept: Record<ID, TripBudget> | undefined, tripId: ID, budget: TripBudget | null): Record<ID, TripBudget> {
  const others = Object.entries(kept ?? {}).filter(([id]) => id !== tripId);
  return Object.fromEntries([...others, ...(budget && !isEmptyBudget(budget) ? [[tripId, budget] as const] : [])].slice(-MOST_TRIP_BUDGETS));
}

/** Deux fiches de la même personne réunies : `over` l'emporte voyage par voyage. `undefined` si aucune ne parle de budget. */
export function joinTripBudgets(under: Record<ID, TripBudget> | undefined, over: Record<ID, TripBudget> | undefined): Record<ID, TripBudget> | undefined {
  return under && over ? { ...under, ...over } : (over ?? under);
}

/**
 * Budget nettoyé : entiers positifs, bornes absentes = `null`. `null` si le minimum dépasse le maximum
 * ou si un montant est impossible (l'écran le signale).
 */
export function normalizeBudget(budget: TripBudget, currency: CurrencyCode): TripBudget | null {
  const max = MAX_MAJOR * 10 ** getCurrency(currency).decimals;
  const clean = (value: number | null): number | null | undefined => {
    if (value === null) return null;
    if (!Number.isFinite(value) || value < 0 || value > max) return undefined;
    return Math.round(value);
  };
  const minMinor = clean(budget.minMinor);
  const maxMinor = clean(budget.maxMinor);
  if (minMinor === undefined || maxMinor === undefined) return null;
  if (minMinor !== null && maxMinor !== null && minMinor > maxMinor) return null;
  return { minMinor, maxMinor };
}

export interface GroupBudget {
  /** Personnes qui montrent leur budget (elles seules comptent). */
  contributors: ID[];
  /** Fourchette commune par personne : plus haut minimum, plus bas maximum (`null` si personne n'en donne). */
  commonMinMinor: number | null;
  commonMaxMinor: number | null;
  /** Les budgets ne se recoupent pas (un minimum dépasse le maximum d'un autre). */
  conflict: boolean;
  /** Enveloppe du groupe : somme des minimums et des maximums partagés. */
  totalMinMinor: number | null;
  totalMaxMinor: number | null;
}

/** Budget du groupe vu par `viewerId` : seuls les budgets montrés, et visibles par cette personne, comptent. */
export function groupBudget(
  rows: readonly TripInterests[],
  trip: Pick<Trip, 'id' | 'memberIds'>,
  viewerId: ID,
): GroupBudget {
  const members = new Set(trip.memberIds);
  const shared = rows.filter(
    (row) =>
      row.tripId === trip.id &&
      members.has(row.ownerId) &&
      row.visibility !== 'private' &&
      canView(row, viewerId, trip) &&
      !isEmptyBudget(row.budget),
  );
  const order = new Map(trip.memberIds.map((id, index) => [id, index]));
  shared.sort((a, b) => (order.get(a.ownerId) ?? 0) - (order.get(b.ownerId) ?? 0));
  const mins = shared.map((row) => row.budget?.minMinor).filter((v): v is number => typeof v === 'number');
  const maxs = shared.map((row) => row.budget?.maxMinor).filter((v): v is number => typeof v === 'number');
  const commonMinMinor = mins.length ? Math.max(...mins) : null;
  const commonMaxMinor = maxs.length ? Math.min(...maxs) : null;
  const sum = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) : null);
  return {
    contributors: shared.map((row) => row.ownerId),
    commonMinMinor,
    commonMaxMinor,
    conflict: commonMinMinor !== null && commonMaxMinor !== null && commonMinMinor > commonMaxMinor,
    totalMinMinor: sum(mins),
    totalMaxMinor: sum(maxs),
  };
}

/**
 * Budget ESTIMÉ de toute l'équipe (sur place, hors trajet aller-retour), vu par `viewerId` :
 * - chaque budget connu compte tel quel : ceux que les autres montrent, plus celui de la personne
 *   elle-même (`mine`, même privé : l'estimation ne s'affiche que chez elle) ;
 * - les autres (participants sans budget montré, personnes prévues) comptent pour la MOYENNE
 *   des budgets connus. Une borne « sans limite » rend le total ouvert (« au moins … »).
 * `headcount` : participants + personnes prévues (`tripHeadcount`). `null` sans aucun budget connu.
 */
export interface TeamEstimate {
  people: number;
  /** Personnes dont le budget est connu. */
  known: number;
  perPersonMinMinor: number;
  /** `null` : au moins un budget sans maximum. */
  perPersonMaxMinor: number | null;
  totalMinMinor: number;
  totalMaxMinor: number | null;
}

export function teamEstimate(
  rows: readonly TripInterests[],
  trip: Pick<Trip, 'id' | 'memberIds'>,
  viewerId: ID,
  headcount: number,
  mine: TripBudget | null,
): TeamEstimate | null {
  const members = new Set(trip.memberIds);
  const shown = rows.filter(
    (row) => row.tripId === trip.id && row.ownerId !== viewerId && members.has(row.ownerId) && budgetShared(row) && canView(row, viewerId, trip),
  );
  const known = [...(isEmptyBudget(mine) ? [] : [mine]), ...shown.map((row) => row.budget)];
  if (known.length === 0) return null;
  const people = Math.max(known.length, Math.floor(headcount));
  const mins = known.map((budget) => budget?.minMinor ?? 0);
  const maxs = known.map((budget) => budget?.maxMinor ?? null);
  // Une fourchette « au moins X » sans maximum : on compte X comme repère haut, mais le total reste ouvert.
  const open = maxs.some((value) => value === null);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const others = people - known.length;
  const avgMin = sum(mins) / known.length;
  const totalMinMinor = Math.round(sum(mins) + others * avgMin);
  const totalMaxMinor = open
    ? null
    : Math.round(sum(maxs as number[]) + (others * sum(maxs as number[])) / known.length);
  return {
    people,
    known: known.length,
    perPersonMinMinor: Math.round(totalMinMinor / people),
    perPersonMaxMinor: totalMaxMinor === null ? null : Math.round(totalMaxMinor / people),
    totalMinMinor,
    totalMaxMinor,
  };
}

/**
 * Fourchette qui oriente les suggestions de la personne : son budget, resserré par la fourchette
 * commune du groupe (on propose ce qui va à tout le monde). Les bornes qui se croisent sont ignorées.
 */
export function effectiveBudget(mine: TripBudget | null | undefined, group: GroupBudget | null): TripBudget | null {
  const maxes = [mine?.maxMinor, group && !group.conflict ? group.commonMaxMinor : null].filter(
    (v): v is number => typeof v === 'number',
  );
  const mins = [mine?.minMinor, group && !group.conflict ? group.commonMinMinor : null].filter(
    (v): v is number => typeof v === 'number',
  );
  const maxMinor = maxes.length ? Math.min(...maxes) : null;
  let minMinor = mins.length ? Math.max(...mins) : null;
  if (minMinor !== null && maxMinor !== null && minMinor > maxMinor) minMinor = null;
  return minMinor === null && maxMinor === null ? null : { minMinor, maxMinor };
}

function levelFor(eur: number, thresholds: readonly number[]): number {
  const index = thresholds.findIndex((limit) => eur < limit);
  return index === -1 ? thresholds.length : index;
}

export interface BudgetGuide {
  /** Par personne et par jour. */
  perDayMinor: number;
  /** Repère logement par nuit et par personne. */
  lodgingPerNightMinor: number;
  /** Repère repas : un repas, par personne. */
  mealMinor: number;
  /** Repère activités et sorties : une journée, par personne. */
  activitiesPerDayMinor: number;
  /** Niveau de prix d'un repas qui tient dans ce budget (1 = €, 2 = €€, 3 = €€€). */
  mealLevel: PriceLevel;
  /** Niveau des activités (0 = gratuites seulement … 3 = €€€). */
  activityLevel: PriceLevel;
}

/** Repères pour un montant du séjour (par personne), réparti sur les jours et les nuits du voyage. */
export function budgetGuide(totalMinor: number, currency: CurrencyCode, days: number): BudgetGuide {
  const dayCount = Math.max(1, days);
  const nights = Math.max(1, dayCount - 1);
  const perDayMinor = Math.round(totalMinor / dayCount);
  const lodgingPerNightMinor = Math.round((totalMinor * BUDGET_SHARES.lodging) / nights);
  const dayRest = Math.round((totalMinor * (1 - BUDGET_SHARES.lodging)) / dayCount);
  const foodPerDay = (dayRest * BUDGET_SHARES.food) / (BUDGET_SHARES.food + BUDGET_SHARES.activities);
  const mealMinor = Math.round(foodPerDay / MEALS_PER_DAY);
  const activitiesPerDayMinor = Math.round(dayRest - foodPerDay);
  // Les seuils sont en euros : conversion au taux INDICATIF de l'app.
  const toEur = (minor: number) => convertMinor(minor, currency, 'EUR', defaultRate(currency, 'EUR')) / 100;
  const mealLevel = Math.max(1, levelFor(toEur(mealMinor), MEAL_LEVELS_EUR) + 1) as PriceLevel;
  const activityLevel = levelFor(toEur(activitiesPerDayMinor), ACTIVITY_LEVELS_EUR) as PriceLevel;
  return { perDayMinor, lodgingPerNightMinor, mealMinor, activitiesPerDayMinor, mealLevel, activityLevel };
}

/** Lieu de restauration (repère « repas ») ou autre (repère « activités »). */
export type BudgetCategory = 'food' | 'activity';

export type BudgetFit = 'fits' | 'above' | 'below' | 'unknown';

/**
 * Un prix de lieu (€…€€€) face au budget : `above` s'il dépasse le plafond, `below` s'il est sous le
 * niveau du minimum (on le propose après), `unknown` sans prix. Un lieu GRATUIT va toujours.
 */
export function budgetFit(
  price: PriceLevel | null,
  category: BudgetCategory,
  levels: { max: BudgetGuide | null; min: BudgetGuide | null },
): BudgetFit {
  if (price === null) return 'unknown';
  if (price === 0) return 'fits';
  const pick = (guide: BudgetGuide) => (category === 'food' ? guide.mealLevel : guide.activityLevel);
  if (levels.max && price > pick(levels.max)) return 'above';
  if (levels.min && price < pick(levels.min)) return 'below';
  return 'fits';
}

/** Lieux comptés comme « repas » (restaurants, cafés…) ; les autres sont des activités. */
const FOOD_KINDS: readonly PlaceKind[] = ['restaurant', 'pizzeria', 'streetFood', 'gelateria', 'cafe', 'bar', 'market'];

export function budgetCategory(kind: PlaceKind): BudgetCategory {
  return FOOD_KINDS.includes(kind) ? 'food' : 'activity';
}

/** Repères du minimum et du maximum d'une fourchette (pour `budgetFit`). */
export function budgetLevels(
  budget: TripBudget | null,
  currency: CurrencyCode,
  days: number,
): { max: BudgetGuide | null; min: BudgetGuide | null } {
  return {
    max: budget?.maxMinor != null ? budgetGuide(budget.maxMinor, currency, days) : null,
    min: budget?.minMinor != null ? budgetGuide(budget.minMinor, currency, days) : null,
  };
}

/**
 * Suggestions orientées par le budget, SANS changer l'ordre des goûts : ce qui dépasse le plafond est
 * mis de côté (compté dans `hidden`, ou gardé en fin de liste avec `showAll`), ce qui est sous le
 * minimum passe après le reste.
 */
export function applyBudget<T extends { place: Pick<Place, 'price' | 'kind'> }>(
  ranked: readonly T[],
  levels: { max: BudgetGuide | null; min: BudgetGuide | null },
  showAll: boolean,
): { list: T[]; hidden: number } {
  if (!levels.max && !levels.min) return { list: [...ranked], hidden: 0 };
  const fits: T[] = [];
  const below: T[] = [];
  const above: T[] = [];
  for (const entry of ranked) {
    const fit = budgetFit(entry.place.price, budgetCategory(entry.place.kind), levels);
    (fit === 'above' ? above : fit === 'below' ? below : fits).push(entry);
  }
  return { list: [...fits, ...below, ...(showAll ? above : [])], hidden: showAll ? 0 : above.length };
}

/**
 * Paliers du curseur, en euros (convertis au taux indicatif). TOUTE l'échelle est visible d'emblée (un premier essai
 * s'arrêtait à 1 000 € à l'écran : on croyait que c'était le maximum), donc des pas de plus en plus grands, pour garder
 * de la finesse sur les petits budgets. Au-delà de 30 000 € : « sans limite ».
 */
const SLIDER_TIERS_EUR = [
  { step: 50, upTo: 1_000 },
  { step: 100, upTo: 3_000 },
  { step: 200, upTo: 5_000 },
  { step: 500, upTo: 10_000 },
  { step: 2_000, upTo: 30_000 },
] as const;
/** Montants écrits sous la barre, en euros. */
const SLIDER_MARKS_EUR = [1_000, 3_000] as const;

export interface BudgetScale {
  /**
   * Montant de chaque cran, en centimes de la devise du voyage, du plus petit au plus grand (montants ronds).
   * Cran 0 = « pas de minimum », dernier cran = « sans limite » (sa valeur ne sert pas).
   */
  values: number[];
  /** Nombre de crans (dernier indice de `values`). */
  steps: number;
  /** Crans dont le montant est écrit sous la barre (les deux bouts en plus). */
  marks: number[];
}

/** Montant « rond » le plus proche : 1, 2, 5 × 10ⁿ. */
function roundNice(value: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(value, 1e-9)));
  const unit = value / power;
  return (unit < 1.5 ? 1 : unit < 3.5 ? 2 : unit < 7.5 ? 5 : 10) * power;
}

/**
 * Échelle du curseur de budget, dans la devise du voyage (montants ronds), jusqu'à 30 000 €, puis « sans limite ». Un
 * budget déjà enregistré qui ne tombe pas sur un cran devient un cran.
 */
export function budgetScale(currency: CurrencyCode, budget?: TripBudget | null): BudgetScale {
  const { rateToEUR, decimals } = getCurrency(currency);
  const factor = 10 ** decimals;
  const values: number[] = [0];
  for (const tier of SLIDER_TIERS_EUR) {
    const step = Math.max(1, roundNice(tier.step / rateToEUR));
    const upTo = Math.max(step, Math.round(tier.upTo / rateToEUR / step) * step);
    let major = (Math.floor(values[values.length - 1] / factor / step) + 1) * step;
    for (; major <= upTo; major += step) values.push(Math.round(major * factor));
  }
  for (const stored of [budget?.minMinor, budget?.maxMinor]) {
    if (typeof stored === 'number' && stored > 0 && !values.includes(stored)) values.push(stored);
  }
  values.sort((a, b) => a - b);
  // Dernier cran : « sans limite ».
  values.push(values[values.length - 1] + 1);
  const scale = { values, steps: values.length - 1, marks: [] };
  return { ...scale, marks: SLIDER_MARKS_EUR.map((eur) => nearestStep((eur / rateToEUR) * factor, scale)) };
}

function nearestStep(minor: number, scale: Pick<BudgetScale, 'values'>): number {
  let best = 0;
  scale.values.forEach((value, index) => {
    if (Math.abs(value - minor) < Math.abs(scale.values[best] - minor)) best = index;
  });
  return best;
}

/** Position des deux poignées pour un budget (pas de minimum = cran 0, pas de maximum = dernier cran). */
export function budgetToSlider(budget: TripBudget | null | undefined, scale: BudgetScale): { low: number; high: number } {
  const low = budget?.minMinor != null ? Math.min(scale.steps - 1, nearestStep(budget.minMinor, scale)) : 0;
  const high = budget?.maxMinor != null ? Math.min(scale.steps - 1, nearestStep(budget.maxMinor, scale)) : scale.steps;
  return { low: Math.min(low, high), high };
}

/** Budget lu sur le curseur : cran 0 = pas de minimum, dernier cran = sans limite. */
export function sliderToBudget(low: number, high: number, scale: BudgetScale): TripBudget {
  return {
    minMinor: low <= 0 ? null : scale.values[low],
    maxMinor: high >= scale.steps ? null : scale.values[high],
  };
}
