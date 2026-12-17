import {
  applyBudget,
  budgetCategory,
  budgetFit,
  budgetGuide,
  budgetLevels,
  budgetScale,
  budgetToSlider,
  budgetWindow,
  effectiveBudget,
  groupBudget,
  isEmptyBudget,
  normalizeBudget,
  sliderToBudget,
  teamEstimate,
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
  it('monte de 10 en 10 jusqu’à 1 000 €, de 50 en 50 jusqu’à 5 000 €, de 100 en 100 jusqu’à 30 000 €', () => {
    const scale = budgetScale('EUR');
    const v = scale.values.map((minor) => minor / 100);
    expect(v.slice(0, 4)).toEqual([0, 10, 20, 30]);
    expect(v[scale.defaultWindow]).toBe(1000);
    expect(v.slice(scale.defaultWindow, scale.defaultWindow + 3)).toEqual([1000, 1050, 1100]);
    const at5000 = v.indexOf(5000);
    expect(v.slice(at5000, at5000 + 3)).toEqual([5000, 5100, 5200]);
    expect(v[scale.steps - 1]).toBe(30000);
    // Dernier cran : « sans limite ».
    expect(sliderToBudget(0, scale.steps, scale)).toEqual({ minMinor: null, maxMinor: null });
  });

  it('suit la devise du voyage avec des montants ronds', () => {
    const yen = budgetScale('JPY');
    expect(yen.values[1]).toBe(2000);
    expect(yen.values.slice(0, -1).every((v) => v % 1000 === 0)).toBe(true);
    const usd = budgetScale('USD');
    expect(usd.values[1]).toBe(1000);
  });

  it('montre 1 000 € au départ, plus haut si la fourchette réglée le demande', () => {
    const scale = budgetScale('EUR');
    expect(budgetWindow(scale, { low: 0, high: 10 })).toBe(scale.defaultWindow);
    const high = scale.values.indexOf(2_500_000);
    expect(budgetWindow(scale, { low: 0, high })).toBe(high);
    expect(budgetWindow(scale, { low: 5, high: scale.steps })).toBe(scale.steps);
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
      expect(scale.values[scale.defaultWindow]).toBe(100000);
    }
  });

  it('budget estimé de l’équipe : budgets connus + moyenne pour les autres et les personnes prévues', () => {
    const rows = [
      row('a', { minMinor: 40000, maxMinor: 60000 }),
      row('b', { minMinor: 60000, maxMinor: 100000 }),
      row('c', { minMinor: 0, maxMinor: 10000 }, 'private'), // privé d'un autre : jamais lu
    ];
    // 3 participants + 9 personnes prévues = 12 ; moyenne 500 – 800 € pour les 10 sans budget connu.
    const team = teamEstimate(rows, trip, 'a', 12)!;
    expect(team).toEqual({
      people: 12,
      known: 2,
      totalMinMinor: 600000,
      totalMaxMinor: 960000,
      perPersonMinMinor: 50000,
      perPersonMaxMinor: 80000,
    });
    // Son propre budget compte même s'il est privé (l'estimation ne s'affiche que chez soi).
    expect(teamEstimate([row('c', { minMinor: 30000, maxMinor: 30000 }, 'private')], trip, 'c', 4)?.totalMaxMinor).toBe(120000);
    // … mais pas chez les autres.
    expect(teamEstimate([row('c', { minMinor: 30000, maxMinor: 30000 }, 'private')], trip, 'a', 4)).toBeNull();
    // Un budget « sans limite » rend le total ouvert.
    expect(teamEstimate([row('a', { minMinor: 50000, maxMinor: null })], trip, 'a', 3)).toMatchObject({ totalMinMinor: 150000, totalMaxMinor: null });
  });
});
