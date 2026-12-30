import {
  divideMinor,
  memberStats,
  myCost,
  myPosition,
  percentages,
  personExpenses,
  tripCost,
} from './expenseStats';
import { makeExpense } from './testing';
import type { Expense } from './types';

const MEMBERS = ['me', 'lea', 'malik'];
const TRIP = { memberIds: MEMBERS, startDate: '2027-05-12', endDate: '2027-05-15' };

function settlement(from: string, to: string, amountMinor: number, date = '2027-05-13'): Expense {
  return makeExpense(from, amountMinor, { [to]: amountMinor }, { kind: 'settlement', date });
}

/** Une dépense perso de Léa : elle ne doit influencer AUCUN chiffre vu par quelqu'un d'autre. */
const leaPrivate = makeExpense('lea', 99900, { lea: 99900 }, { visibility: 'private', category: 'shopping' });

describe('myPosition', () => {
  const expenses = [
    makeExpense('me', 9000, { me: 3000, lea: 3000, malik: 3000 }),
    makeExpense('lea', 6000, { me: 2000, lea: 2000, malik: 2000 }),
    settlement('malik', 'me', 1000),
  ];

  it('calcule payé, part, remboursements et solde', () => {
    const position = myPosition(expenses, 'me', MEMBERS, 'EUR');
    expect(position.paidMinor).toBe(9000);
    expect(position.shareMinor).toBe(5000);
    expect(position.settlementsPaidMinor).toBe(0);
    expect(position.settlementsReceivedMinor).toBe(1000);
    // 9000 - 5000 - 1000 reçus
    expect(position.netMinor).toBe(3000);
  });

  it('quitte veut dire quitte : aucun compte à deux ne vient contredire un solde nul', () => {
    // Léa me doit 10 €, je dois 10 € à Malik : le virement conseillé est entre Léa et Malik.
    const round = [makeExpense('me', 1000, { lea: 1000 }), makeExpense('malik', 1000, { me: 1000 })];
    const position = myPosition(round, 'me', MEMBERS, 'EUR');
    expect(position.netMinor).toBe(0);
    expect(position.transfers).toEqual([]);
    expect(position).not.toHaveProperty('withEach');
  });

  it('ne garde que les virements conseillés qui me concernent', () => {
    const others = [makeExpense('lea', 6000, { lea: 3000, malik: 3000 })];
    expect(myPosition(others, 'me', MEMBERS, 'EUR').transfers).toEqual([]);
    const position = myPosition(expenses, 'me', MEMBERS, 'EUR');
    expect(position.transfers.every((tr) => tr.from === 'me' || tr.to === 'me')).toBe(true);
    expect(position.transfers.reduce((sum, tr) => sum + (tr.to === 'me' ? tr.amountMinor : -tr.amountMinor), 0)).toBe(
      3000,
    );
  });

  it('ignore la dépense perso d’un autre (confidentialité)', () => {
    expect(myPosition([...expenses, leaPrivate], 'me', MEMBERS, 'EUR')).toEqual(
      myPosition(expenses, 'me', MEMBERS, 'EUR'),
    );
  });

  it('convertit les devises étrangères dans la devise du voyage', () => {
    const usd = makeExpense('me', 10000, { me: 5000, lea: 5000 }, { currency: 'USD', rateToBase: 0.9 });
    const position = myPosition([usd], 'me', MEMBERS, 'EUR');
    expect(position.paidMinor).toBe(9000);
    expect(position.shareMinor).toBe(4500);
    expect(position.transfers).toEqual([{ from: 'lea', to: 'me', amountMinor: 4500 }]);
  });

  it('demande aussi leur dû à une personne partie et à un ami sans l’app', () => {
    const gone = makeExpense('me', 2000, { me: 1000, ghost: 1000 });
    expect(myPosition([gone], 'me', MEMBERS, 'EUR').transfers).toEqual([{ from: 'ghost', to: 'me', amountMinor: 1000 }]);
  });
});

describe('myCost', () => {
  it('additionne ma part et MES seules dépenses perso', () => {
    const mine = makeExpense('me', 2500, { me: 2500 }, { visibility: 'private' });
    const cost = myCost(
      [makeExpense('lea', 6000, { me: 2000, lea: 2000, malik: 2000 }), mine, leaPrivate, settlement('me', 'lea', 500)],
      'me',
      'EUR',
    );
    expect(cost).toEqual({ shareMinor: 2000, privateMinor: 2500, privateCount: 1, totalMinor: 4500 });
  });
});

describe('memberStats', () => {
  it('donne payé, part, remboursements, solde et nombre de dépenses de chacun', () => {
    const stats = memberStats(
      [
        makeExpense('me', 9000, { me: 3000, lea: 3000, malik: 3000 }),
        makeExpense('lea', 6000, { me: 2000, lea: 2000, malik: 2000 }),
        settlement('malik', 'me', 1000),
        leaPrivate,
      ],
      MEMBERS,
      'EUR',
    );
    expect(stats).toEqual([
      { userId: 'me', paidMinor: 9000, shareMinor: 5000, settlementsPaidMinor: 0, settlementsReceivedMinor: 1000, netMinor: 3000, paidCount: 1 },
      { userId: 'lea', paidMinor: 6000, shareMinor: 5000, settlementsPaidMinor: 0, settlementsReceivedMinor: 0, netMinor: 1000, paidCount: 1 },
      { userId: 'malik', paidMinor: 0, shareMinor: 5000, settlementsPaidMinor: 1000, settlementsReceivedMinor: 0, netMinor: -4000, paidCount: 0 },
    ]);
    expect(stats.reduce((sum, row) => sum + row.netMinor, 0)).toBe(0);
    // Le calcul affiché tombe toujours sur le solde affiché.
    stats.forEach((row) => {
      expect(row.paidMinor - row.shareMinor + row.settlementsPaidMinor - row.settlementsReceivedMinor).toBe(row.netMinor);
    });
  });

  it('ajoute à la fin un ami sans l’app cité par une dépense, même quitte', () => {
    const stats = memberStats(
      [makeExpense('me', 2000, { me: 1000, 'guest-paul': 1000 }), settlement('guest-paul', 'me', 1000)],
      MEMBERS,
      'EUR',
    );
    expect(stats.map((row) => row.userId)).toEqual([...MEMBERS, 'guest-paul']);
    expect(stats[3]).toMatchObject({ shareMinor: 1000, settlementsPaidMinor: 1000, netMinor: 0 });
  });
});

describe('personExpenses', () => {
  it('liste les dépenses communes payées par la personne ou dont elle a une part', () => {
    const a = makeExpense('lea', 6000, { me: 3000, lea: 3000 }, { date: '2027-05-12' });
    const b = makeExpense('me', 4000, { me: 2000, malik: 2000 }, { date: '2027-05-14' });
    const lines = personExpenses([a, b, leaPrivate, settlement('lea', 'me', 100)], 'lea', 'EUR');
    expect(lines).toEqual([{ expense: a, paidMinor: 6000, shareMinor: 3000 }]);
    expect(personExpenses([a, b], 'me', 'EUR').map((line) => line.expense)).toEqual([b, a]);
  });
});

describe('tripCost', () => {
  it('« par personne » compte aussi un ami sans l’app qui a une part', () => {
    const shared = makeExpense('me', 8000, { me: 2000, lea: 2000, malik: 2000, 'guest-paul': 2000 });
    expect(tripCost([shared], TRIP, 'EUR').perPersonMinor).toBe(2000);
  });

  it('récapitule le coût total, par personne, par jour et par catégorie', () => {
    const cost = tripCost(
      [
        makeExpense('me', 30000, { me: 10000, lea: 10000, malik: 10000 }, { category: 'lodging', date: '2027-05-12' }),
        makeExpense('lea', 6000, { me: 2000, lea: 2000, malik: 2000 }, { category: 'food', date: '2027-05-14' }),
        makeExpense('lea', 3000, { me: 1000, lea: 1000, malik: 1000 }, { category: 'food', date: '2027-05-14' }),
        settlement('malik', 'me', 1000),
        leaPrivate,
      ],
      TRIP,
      'EUR',
    );
    expect(cost.totalMinor).toBe(39000);
    expect(cost.expenseCount).toBe(3);
    expect(cost.perPersonMinor).toBe(13000);
    expect(cost.tripDays).toBe(4);
    expect(cost.perDayMinor).toBe(9750);
    expect(cost.byCategory).toEqual([
      { category: 'lodging', minor: 30000, percent: 77 },
      { category: 'food', minor: 9000, percent: 23 },
    ]);
    // Jours sans dépense intercalés quand l'écart est court.
    expect(cost.byDay).toEqual([
      { day: '2027-05-12', minor: 30000 },
      { day: '2027-05-13', minor: 0 },
      { day: '2027-05-14', minor: 9000 },
    ]);
    expect(cost.biggest?.minor).toBe(30000);
  });

  it('ne montre que les jours avec dépense quand ils sont très espacés', () => {
    const cost = tripCost(
      [
        makeExpense('me', 100, { me: 100 }, { date: '2027-04-01' }),
        makeExpense('me', 200, { me: 200 }, { date: '2027-05-12' }),
      ],
      TRIP,
      'EUR',
    );
    expect(cost.byDay.map((row) => row.day)).toEqual(['2027-04-01', '2027-05-12']);
  });

  it('reste à zéro sans dépense commune, même avec une dépense perso', () => {
    const cost = tripCost([leaPrivate], TRIP, 'EUR');
    expect(cost).toMatchObject({ totalMinor: 0, expenseCount: 0, perPersonMinor: 0, byCategory: [], byDay: [] });
    expect(cost.biggest).toBeNull();
  });
});

describe('outils', () => {
  it('percentages fait toujours 100', () => {
    expect(percentages([1, 1, 1])).toEqual([34, 33, 33]);
    expect(percentages([0, 0])).toEqual([0, 0]);
    expect(percentages([5, 0, 5]).reduce((a, b) => a + b, 0)).toBe(100);
  });
  it('divideMinor arrondit et refuse un diviseur nul', () => {
    expect(divideMinor(1000, 3)).toBe(333);
    expect(divideMinor(1000, 0)).toBe(0);
  });
});
