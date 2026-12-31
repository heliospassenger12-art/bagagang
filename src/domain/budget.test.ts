import {
  applyBudget,
  budgetCategory,
  budgetFit,
  budgetGuide,
  budgetLevels,
  budgetScale,
  budgetShared,
  budgetToSlider,
  effectiveBudget,
  groupBudget,
  isEmptyBudget,
  joinTripBudgets,
  MOST_TRIP_BUDGETS,
  myBudgetOf,
  normalizeBudget,
  sliderToBudget,
  teamEstimate,
  withTripBudget,
} from './budget';
import type { TripBudget, TripInterests } from './types';

const AT = '2027-01-01T00:00:00.000Z';
const trip = { id: 't1', memberIds: ['a', 'b', 'c'] };

function row(ownerId: string, budget: TripBudget | null, visibility: 'private' | 'group' = 'group'): TripInterests {
  return {
    id: `i-${ownerId}`, createdAt: AT, updatedAt: AT, tripId: 't1', themes: [], wishes: [],
    budget, ownerId, visibility, sharedWith: [],
  };
}

describe('budget du séjour', () => {
  it('nettoie la saisie et refuse un minimum plus grand que le maximum', () => {
    expect(normalizeBudget({ minMinor: 30000.4, maxMinor: null }, 'EUR')).toEqual({ minMinor: 30000, maxMinor: null });
    expect(normalizeBudget({ minMinor: 50000, maxMinor: 40000 }, 'EUR')).toBeNull();
    expect(normalizeBudget({ minMinor: -1, maxMinor: null }, 'EUR')).toBeNull();
    expect(isEmptyBudget({ minMinor: null, maxMinor: null })).toBe(true);
    expect(isEmptyBudget(undefined)).toBe(true);
  });

  it('groupe : seuls les budgets partagés comptent ; fourchette commune et enveloppe', () => {
    const rows = [
      row('a', { minMinor: 30000, maxMinor: 80000 }),
      row('b', { minMinor: 40000, maxMinor: 60000 }),
      row('c', { minMinor: 0, maxMinor: 10000 }, 'private'),
    ];
    const group = groupBudget(rows, trip, 'a');
    expect(group.contributors).toEqual(['a', 'b']);
    expect(group.commonMinMinor).toBe(40000);
    expect(group.commonMaxMinor).toBe(60000);
    expect(group.totalMaxMinor).toBe(140000);
    expect(group.conflict).toBe(false);
    // Le budget privé de C ne se devine nulle part, même vu par C.
    expect(groupBudget(rows, trip, 'c').commonMaxMinor).toBe(60000);
  });

  it('budgets qui ne se recoupent pas : signalé, et la fourchette commune n’oriente plus', () => {
    const group = groupBudget([row('a', { minMinor: 90000, maxMinor: null }), row('b', { minMinor: null, maxMinor: 50000 })], trip, 'a');
    expect(group.conflict).toBe(true);
    expect(effectiveBudget({ minMinor: null, maxMinor: 120000 }, group)).toEqual({ minMinor: null, maxMinor: 120000 });
  });

  it('ma fourchette est resserrée par celle du groupe', () => {
    const group = groupBudget([row('a', { minMinor: 20000, maxMinor: 80000 }), row('b', { minMinor: null, maxMinor: 50000 })], trip, 'a');
    expect(effectiveBudget({ minMinor: 20000, maxMinor: 80000 }, group)).toEqual({ minMinor: 20000, maxMinor: 50000 });
    expect(effectiveBudget(null, null)).toBeNull();
  });

  it('repères : petit budget = repas €, activités gratuites ; gros budget = €€€', () => {
    const small = budgetGuide(20000, 'EUR', 5); // 200 € pour 5 jours
    expect(small.perDayMinor).toBe(4000);
    expect(small.lodgingPerNightMinor).toBe(2000);
    expect(small.mealLevel).toBe(1);
    expect(small.activityLevel).toBe(1);
    const big = budgetGuide(300000, 'EUR', 5);
    expect(big.mealLevel).toBe(3);
    expect(big.activityLevel).toBe(3);
    // Une autre devise passe par le taux indicatif (le yen n'a pas de décimales).
    expect(budgetGuide(3000000, 'JPY', 5).mealLevel).toBeGreaterThanOrEqual(1);
  });

  it('un lieu face au budget : gratuit toujours, trop cher écarté, prix inconnu gardé', () => {
    const levels = { max: budgetGuide(20000, 'EUR', 5), min: null };
    expect(budgetFit(0, 'activity', levels)).toBe('fits');
    expect(budgetFit(3, 'food', levels)).toBe('above');
    expect(budgetFit(1, 'food', levels)).toBe('fits');
    expect(budgetFit(null, 'food', levels)).toBe('unknown');
    expect(budgetFit(1, 'food', { max: null, min: budgetGuide(300000, 'EUR', 5) })).toBe('below');
  });
});

describe('suggestions orientées par le budget', () => {
  const entry = (id: string, price: 0 | 1 | 2 | 3 | null, kind: 'restaurant' | 'museum' = 'museum') => ({ id, place: { price, kind } });
  const list = [entry('cher', 3), entry('gratuit', 0), entry('resto', 1, 'restaurant'), entry('inconnu', null)];

  it('sans budget : rien ne change', () => {
    expect(applyBudget(list, { max: null, min: null }, false).list.map((e) => e.id)).toEqual(['cher', 'gratuit', 'resto', 'inconnu']);
  });

  it('petit budget : le trop cher est mis de côté (et compté), l’ordre du reste est gardé', () => {
    const levels = budgetLevels({ minMinor: null, maxMinor: 20000 }, 'EUR', 5);
    const result = applyBudget(list, levels, false);
    expect(result.list.map((e) => e.id)).toEqual(['gratuit', 'resto', 'inconnu']);
    expect(result.hidden).toBe(1);
    expect(applyBudget(list, levels, true).list.map((e) => e.id)).toEqual(['gratuit', 'resto', 'inconnu', 'cher']);
  });

  it('restaurants et cafés comptent comme repas', () => {
    expect(budgetCategory('restaurant')).toBe('food');
    expect(budgetCategory('museum')).toBe('activity');
  });
});

describe('curseur de budget', () => {
  it('montre toute l’échelle, jusqu’à 30 000 € puis « sans limite », avec des pas qui grandissent', () => {
    const scale = budgetScale('EUR');
    const v = scale.values.map((minor) => minor / 100);
    expect(v.slice(0, 4)).toEqual([0, 50, 100, 150]);
    for (const [from, next] of [[1000, 1100], [3000, 3200], [5000, 5500], [10000, 12000]]) expect(v[v.indexOf(from) + 1]).toBe(next);
    expect(v[scale.steps - 1]).toBe(30000);
    // Assez peu de crans pour viser au doigt sur un petit écran.
    expect(scale.steps).toBeLessThanOrEqual(80);
    expect(scale.marks.map((step) => v[step])).toEqual([1000, 3000]);
    // Dernier cran : « sans limite ».
    expect(sliderToBudget(0, scale.steps, scale)).toEqual({ minMinor: null, maxMinor: null });
  });

  it('suit la devise du voyage avec des montants ronds', () => {
    const yen = budgetScale('JPY');
    expect(yen.values[1]).toBe(10000);
    expect(yen.values.slice(0, -1).every((v) => v % 1000 === 0)).toBe(true);
    const usd = budgetScale('USD');
    expect(usd.values[1]).toBe(5000);
  });

  it('garde un budget enregistré, même hors des crans ou au-dessus du curseur', () => {
    for (const budget of [
      { minMinor: 12345, maxMinor: null },
      { minMinor: null, maxMinor: 5_000_000 },
      { minMinor: 10000, maxMinor: 3_000_000 },
    ]) {
      const scale = budgetScale('EUR', budget);
      const { low, high } = budgetToSlider(budget, scale);
      expect(sliderToBudget(low, high, scale)).toEqual(budget);
    }
  });

  it('budget estimé de l’équipe : budgets connus + moyenne pour les autres et les personnes prévues', () => {
    const mine = { minMinor: 40000, maxMinor: 60000 };
    const rows = [
      row('a', mine),
      row('b', { minMinor: 60000, maxMinor: 100000 }),
      row('c', { minMinor: 0, maxMinor: 10000 }, 'private'), // privé d'un autre : jamais lu
    ];
    // 3 participants + 9 personnes prévues = 12 ; moyenne 500 – 800 € pour les 10 sans budget connu.
    const team = teamEstimate(rows, trip, 'a', 12, mine)!;
    expect(team).toEqual({
      people: 12,
      known: 2,
      totalMinMinor: 600000,
      totalMaxMinor: 960000,
      perPersonMinMinor: 50000,
      perPersonMaxMinor: 80000,
    });
    // Son propre budget compte même s'il est privé (l'estimation ne s'affiche que chez soi).
    expect(teamEstimate([], trip, 'c', 4, { minMinor: 30000, maxMinor: 30000 })?.totalMaxMinor).toBe(120000);
    // … mais pas chez les autres.
    expect(teamEstimate([row('c', { minMinor: 30000, maxMinor: 30000 }, 'private')], trip, 'a', 4, null)).toBeNull();
    // Un budget « sans limite » rend le total ouvert.
    expect(teamEstimate([], trip, 'a', 3, { minMinor: 50000, maxMinor: null })).toMatchObject({ totalMinMinor: 150000, totalMaxMinor: null });
  });
});

describe('mon budget', () => {
  const kept = { minMinor: null, maxMinor: 30000 };
  const shown = { minMinor: null, maxMinor: 50000 };

  it('celui que je montre au gang, sinon celui de ma fiche, sinon celui d’une ligne privée d’avant', () => {
    const profile = { tripBudgets: { [trip.id]: kept, ailleurs: shown } };
    expect(myBudgetOf(row('a', shown), profile, trip.id)).toEqual(shown);
    expect(myBudgetOf(row('a', null), profile, trip.id)).toEqual(kept);
    expect(myBudgetOf(undefined, profile, trip.id)).toEqual(kept);
    expect(myBudgetOf(row('a', shown, 'private'), undefined, trip.id)).toEqual(shown);
    expect(myBudgetOf(row('a', shown, 'private'), profile, trip.id)).toEqual(kept);
    expect(myBudgetOf(undefined, undefined, trip.id)).toBeNull();
    // Un nom hérité de l'objet n'est pas un voyage.
    expect(myBudgetOf(undefined, profile, 'constructor')).toBeNull();
  });

  it('le gang ne le voit que si les envies sont partagées ET le budget montré', () => {
    expect(budgetShared(row('a', shown))).toBe(true);
    expect(budgetShared(row('a', shown, 'private'))).toBe(false);
    expect(budgetShared(row('a', null))).toBe(false);
    expect(budgetShared(undefined)).toBe(false);
  });

  it('un seul par voyage, les plus anciens s’effacent ; vide, la liste reste (l’effacement doit suivre sur mes autres appareils)', () => {
    let budgets: Record<string, TripBudget> = {};
    for (let index = 0; index <= MOST_TRIP_BUDGETS; index += 1) budgets = withTripBudget(budgets, `v${index}`, kept);
    expect(Object.keys(budgets)).toHaveLength(MOST_TRIP_BUDGETS);
    expect(budgets).not.toHaveProperty('v0');
    expect(withTripBudget({ v1: kept }, 'v1', shown)).toEqual({ v1: shown });
    expect(withTripBudget({ v1: kept }, 'v1', null)).toEqual({});
    expect(withTripBudget(undefined, 'v1', { minMinor: null, maxMinor: null })).toEqual({});
  });

  it('deux fiches de la même personne : voyage par voyage, la seconde l’emporte', () => {
    expect(joinTripBudgets({ a: kept, b: kept }, { b: shown })).toEqual({ a: kept, b: shown });
    expect(joinTripBudgets({ a: kept }, undefined)).toEqual({ a: kept });
    expect(joinTripBudgets(undefined, undefined)).toBeUndefined();
  });
});
