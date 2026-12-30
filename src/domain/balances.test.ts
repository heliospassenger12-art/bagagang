import {
  buildSettlement,
  computeBalances,
  expenseToBase,
  mineFirst,
  personalBudget,
  simplifyDebts,
  summarize,
  type Transfer,
} from './balances';
import { splitEqually } from './splits';
import { makeExpense } from './testing';
import type { Expense, ID } from './types';

const MEMBERS = ['me', 'lea', 'malik'];

/** Applique des virements à des soldes : après règlement, tout le monde doit être à 0. */
function applyTransfers(balances: Record<ID, number>, transfers: Transfer[]): Record<ID, number> {
  const result = { ...balances };
  for (const transfer of transfers) {
    result[transfer.from] = (result[transfer.from] ?? 0) + transfer.amountMinor;
    result[transfer.to] = (result[transfer.to] ?? 0) - transfer.amountMinor;
  }
  return result;
}

/**
 * Nombre minimal de virements, calculé par une autre méthode (recherche
 * exhaustive) pour vérifier `simplifyDebts` de façon indépendante.
 */
function minTransfersBruteForce(amounts: number[]): number {
  const debts = amounts.filter((amount) => amount !== 0);
  const search = (start: number): number => {
    let index = start;
    while (index < debts.length && debts[index] === 0) index += 1;
    if (index === debts.length) return 0;
    let best = Number.POSITIVE_INFINITY;
    for (let other = index + 1; other < debts.length; other += 1) {
      if (debts[other] * debts[index] < 0) {
        debts[other] += debts[index];
        best = Math.min(best, 1 + search(index + 1));
        debts[other] -= debts[index];
      }
    }
    return best;
  };
  return search(0);
}

/** Générateur pseudo-aléatoire reproductible (mêmes tirages à chaque exécution). */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('computeBalances', () => {
  it('crédite celui qui paie et débite chaque part', () => {
    // J'ai payé 90 € pour nous trois.
    const expenses = [makeExpense('me', 9000, { me: 3000, lea: 3000, malik: 3000 })];
    expect(computeBalances(expenses, MEMBERS, 'EUR')).toEqual({ me: 6000, lea: -3000, malik: -3000 });
  });

  it('donne 0 à tout le monde sans dépense', () => {
    expect(computeBalances([], MEMBERS, 'EUR')).toEqual({ me: 0, lea: 0, malik: 0 });
  });

  it('a toujours une somme nulle', () => {
    const expenses = [
      makeExpense('me', 1000, { me: 334, lea: 333, malik: 333 }),
      makeExpense('lea', 4599, { me: 2300, malik: 2299 }),
      makeExpense('malik', 777, { lea: 777 }),
    ];
    const balances = computeBalances(expenses, MEMBERS, 'EUR');
    expect(Object.values(balances).reduce((a, b) => a + b, 0)).toBe(0);
  });

  it('ignore les dépenses privées et celles partagées à quelques personnes seulement', () => {
    const expenses = [
      makeExpense('me', 9000, { me: 3000, lea: 3000, malik: 3000 }),
      makeExpense('me', 5000, { me: 5000 }, { visibility: 'private' }),
      makeExpense('lea', 4000, { lea: 2000, me: 2000 }, { visibility: 'custom', sharedWith: ['me'] }),
    ];
    expect(computeBalances(expenses, MEMBERS, 'EUR')).toEqual({ me: 6000, lea: -3000, malik: -3000 });
  });

  it('tient compte des remboursements', () => {
    const expense = makeExpense('me', 9000, { me: 3000, lea: 3000, malik: 3000 });
    const refund = makeExpense('lea', 3000, { me: 3000 }, { kind: 'settlement' });
    expect(computeBalances([expense, refund], MEMBERS, 'EUR')).toEqual({ me: 3000, lea: 0, malik: -3000 });
  });

  it('compte aussi un payeur qui ne participe pas à la dépense', () => {
    const expenses = [makeExpense('me', 6000, { lea: 3000, malik: 3000 })];
    expect(computeBalances(expenses, MEMBERS, 'EUR')).toEqual({ me: 6000, lea: -3000, malik: -3000 });
  });

  it('garde une personne qui a quitté le voyage mais figure dans une dépense', () => {
    const expenses = [makeExpense('me', 2000, { me: 1000, ancien: 1000 })];
    expect(computeBalances(expenses, ['me'], 'EUR')).toEqual({ me: 1000, ancien: -1000 });
  });

  it('convertit les dépenses en devise étrangère avec le taux figé de la dépense', () => {
    // 100,00 $ payés par Léa, partagés à deux, taux 0,90 → 90,00 €
    const expenses = [makeExpense('lea', 10000, { me: 5000, lea: 5000 }, { currency: 'USD', rateToBase: 0.9 })];
    expect(computeBalances(expenses, MEMBERS, 'EUR')).toEqual({ me: -4500, lea: 4500, malik: 0 });
  });
});

describe('expenseToBase', () => {
  it('ne change rien dans la devise du voyage, même si le taux enregistré est faux', () => {
    const expense = makeExpense('me', 1000, { me: 500, lea: 500 }, { rateToBase: 3 });
    expect(expenseToBase(expense, 'EUR')).toEqual({
      totalBaseMinor: 1000,
      sharesBase: [
        { userId: 'me', amountMinor: 500 },
        { userId: 'lea', amountMinor: 500 },
      ],
    });
  });

  it('répartit les centimes d’arrondi pour que la somme des parts reste exacte', () => {
    // 10,00 $ en trois parts, taux 0,9133 → 9,13 € à répartir : 3,05 + 3,04 + 3,04
    const expense = makeExpense('me', 1000, { me: 334, lea: 333, malik: 333 }, { currency: 'USD', rateToBase: 0.9133 });
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, 'EUR');
    expect(totalBaseMinor).toBe(913);
    expect(sharesBase.reduce((total, share) => total + share.amountMinor, 0)).toBe(913);
    expect(sharesBase.map((share) => share.amountMinor).sort()).toEqual([304, 304, 305]);
  });

  it('gère une devise sans décimales', () => {
    // 3 000 ¥ payés à trois, taux 0,0061 → 18,30 €
    const expense = makeExpense('me', 3000, { me: 1000, lea: 1000, malik: 1000 }, { currency: 'JPY', rateToBase: 0.0061 });
    const { totalBaseMinor, sharesBase } = expenseToBase(expense, 'EUR');
    expect(totalBaseMinor).toBe(1830);
    expect(sharesBase.map((share) => share.amountMinor)).toEqual([610, 610, 610]);
  });
});

describe('simplifyDebts', () => {
  it('ne propose rien quand tout le monde est à 0', () => {
    expect(simplifyDebts({})).toEqual([]);
    expect(simplifyDebts({ a: 0, b: 0 })).toEqual([]);
  });

  it('règle un cas simple à deux', () => {
    expect(simplifyDebts({ a: 1000, b: -1000 })).toEqual([{ from: 'b', to: 'a', amountMinor: 1000 }]);
  });

  it('supprime les intermédiaires : A doit à B qui doit à C → A paie C', () => {
    // A doit 10 à B, B doit 10 à C : le solde de B est nul.
    expect(simplifyDebts({ a: -1000, b: 0, c: 1000 })).toEqual([{ from: 'a', to: 'c', amountMinor: 1000 }]);
  });

  it('règle un week-end à trois en deux virements', () => {
    const transfers = simplifyDebts({ me: 6000, lea: -3000, malik: -3000 });
    expect(transfers).toEqual([
      { from: 'lea', to: 'me', amountMinor: 3000 },
      { from: 'malik', to: 'me', amountMinor: 3000 },
    ]);
  });

  it('trouve les paires qui s’annulent (2 virements au lieu de 3)', () => {
    // Une méthode naïve « plus gros débiteur → plus gros créancier » ferait 3 virements ici.
    const balances = { a: 500, b: 300, c: -300, d: -500 };
    const transfers = simplifyDebts(balances);
    expect(transfers).toHaveLength(2);
    expect(transfers).toEqual([
      { from: 'd', to: 'a', amountMinor: 500 },
      { from: 'c', to: 'b', amountMinor: 300 },
    ]);
  });

  it('trouve un découpage en sous-groupes que la méthode naïve rate', () => {
    // {a,d,e} et {b,c,f} s'annulent séparément : 4 virements au lieu de 5.
    const balances = { a: 700, b: 600, c: -400, d: -500, e: -200, f: -200 };
    const transfers = simplifyDebts(balances);
    expect(transfers).toHaveLength(4);
    expect(Object.values(applyTransfers(balances, transfers)).every((value) => value === 0)).toBe(true);
  });

  it('remet tout le monde à 0 et ne crée jamais de virement nul ou négatif', () => {
    const balances = { a: 1234, b: -567, c: 890, d: -1500, e: -57 };
    const transfers = simplifyDebts(balances);
    expect(transfers.every((transfer) => transfer.amountMinor > 0 && transfer.from !== transfer.to)).toBe(true);
    expect(Object.values(applyTransfers(balances, transfers)).every((value) => value === 0)).toBe(true);
  });

  it('ne fait payer que des débiteurs à des créanciers', () => {
    const balances = { a: 1234, b: -567, c: 890, d: -1500, e: -57 };
    for (const transfer of simplifyDebts(balances)) {
      expect(balances[transfer.from as keyof typeof balances]).toBeLessThan(0);
      expect(balances[transfer.to as keyof typeof balances]).toBeGreaterThan(0);
    }
  });

  it('donne le même résultat quel que soit l’ordre des participants', () => {
    const first = simplifyDebts({ a: 500, b: 300, c: -300, d: -500 });
    const second = simplifyDebts({ d: -500, c: -300, b: 300, a: 500 });
    expect(second).toEqual(first);
  });

  it('refuse des soldes incohérents', () => {
    expect(() => simplifyDebts({ a: 100, b: -50 })).toThrow();
    expect(() => simplifyDebts({ a: 0.5, b: -0.5 })).toThrow();
  });

  it('trouve le nombre MINIMAL de virements (vérifié par recherche exhaustive sur 300 cas aléatoires)', () => {
    const random = seededRandom(2027);
    for (let round = 0; round < 300; round += 1) {
      const people = 2 + Math.floor(random() * 7); // 2 à 8 personnes
      const amounts: number[] = [];
      for (let i = 0; i < people - 1; i += 1) {
        // Peu de valeurs différentes : beaucoup de sous-groupes qui s'annulent, cas le plus piégeux.
        amounts.push((Math.floor(random() * 9) - 4) * 100);
      }
      amounts.push(-amounts.reduce((a, b) => a + b, 0));
      const balances: Record<ID, number> = {};
      amounts.forEach((amount, index) => {
        balances[`p${index}`] = amount;
      });
      const transfers = simplifyDebts(balances);
      expect(Object.values(applyTransfers(balances, transfers)).every((value) => value === 0)).toBe(true);
      expect(transfers.length).toBe(minTransfersBruteForce(amounts));
    }
  });

  it('reste rapide et exact à 16 personnes', () => {
    const balances: Record<ID, number> = {};
    for (let i = 0; i < 8; i += 1) {
      balances[`c${i}`] = 1000 + i * 111;
      balances[`d${i}`] = -(1000 + i * 111);
    }
    const started = Date.now();
    const transfers = simplifyDebts(balances);
    expect(transfers).toHaveLength(8);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('utilise la méthode approchée au-delà de 16 personnes, sans jamais se tromper sur les montants', () => {
    const balances: Record<ID, number> = {};
    for (let i = 0; i < 12; i += 1) {
      balances[`c${String(i).padStart(2, '0')}`] = 500 + i * 37;
      balances[`d${String(i).padStart(2, '0')}`] = -(500 + i * 37);
    }
    const transfers = simplifyDebts(balances);
    expect(transfers.length).toBeLessThanOrEqual(23);
    expect(Object.values(applyTransfers(balances, transfers)).every((value) => value === 0)).toBe(true);
  });
});

describe('mineFirst', () => {
  it('ce que je dois, puis ce qu’on me doit, puis les virements des autres', () => {
    const transfers: Transfer[] = [
      { from: 'thomas', to: 'camille', amountMinor: 5000 },
      { from: 'ines', to: 'karim', amountMinor: 4000 },
      { from: 'ines', to: 'camille', amountMinor: 3000 },
      { from: 'karim', to: 'camille', amountMinor: 1453 },
      { from: 'karim', to: 'thomas', amountMinor: 200 },
    ];
    expect(mineFirst(transfers, 'karim').map((one) => `${one.from}>${one.to}`)).toEqual([
      'karim>camille',
      'karim>thomas',
      'ines>karim',
      'thomas>camille',
      'ines>camille',
    ]);
    expect(transfers[0].from).toBe('thomas'); // la liste reçue n'est pas modifiée
  });
});

describe('scénario complet : week-end à Rome', () => {
  const expenses: Expense[] = [
    // Léa paie l'appartement : 300 € à trois.
    makeExpense('lea', 30000, { me: 10000, lea: 10000, malik: 10000 }),
    // Je paie le restaurant : 84,50 € à trois (28,17 / 28,17 / 28,16).
    makeExpense('me', 8450, Object.fromEntries(splitEqually(8450, MEMBERS).map((s) => [s.userId, s.amountMinor]))),
    // Malik paie les billets du Colisée pour Léa et lui : 36 €.
    makeExpense('malik', 3600, { lea: 1800, malik: 1800 }),
    // Mon souvenir perso, privé : ne doit rien changer aux comptes.
    makeExpense('me', 1500, { me: 1500 }, { visibility: 'private' }),
  ];

  it('calcule les soldes', () => {
    expect(computeBalances(expenses, MEMBERS, 'EUR')).toEqual({
      me: 8450 - 10000 - 2817,
      lea: 30000 - 10000 - 2817 - 1800,
      malik: 3600 - 10000 - 2816 - 1800,
    });
  });

  it('propose deux virements vers Léa', () => {
    const balances = computeBalances(expenses, MEMBERS, 'EUR');
    expect(simplifyDebts(balances)).toEqual([
      { from: 'malik', to: 'lea', amountMinor: 11016 },
      { from: 'me', to: 'lea', amountMinor: 4367 },
    ]);
  });

  it('résume ce que chacun a payé et ce que le voyage lui coûte', () => {
    const summary = summarize(expenses, MEMBERS, 'EUR');
    expect(summary.totalGroupMinor).toBe(30000 + 8450 + 3600);
    expect(summary.perUser.me).toEqual({ paidMinor: 8450, shareMinor: 12817, netMinor: -4367 });
    expect(summary.perUser.lea).toEqual({ paidMinor: 30000, shareMinor: 14617, netMinor: 15383 });
    const totalShares = MEMBERS.reduce((total, id) => total + summary.perUser[id].shareMinor, 0);
    expect(totalShares).toBe(summary.totalGroupMinor);
  });

  it('calcule mon budget : mes dépenses privées + ma part du commun', () => {
    expect(personalBudget(expenses, 'me', 'EUR')).toEqual({
      privateMinor: 1500,
      shareOfGroupMinor: 12817,
      totalMinor: 14317,
    });
    // La dépense privée d'un autre n'entre jamais dans mon budget.
    expect(personalBudget(expenses, 'lea', 'EUR').privateMinor).toBe(0);
  });

  it('solde tout après enregistrement des remboursements proposés', () => {
    const balances = computeBalances(expenses, MEMBERS, 'EUR');
    const settlements = simplifyDebts(balances).map((transfer, index) =>
      buildSettlement(
        transfer,
        { tripId: 'trip-1', baseCurrency: 'EUR', date: '2027-05-16' },
        { id: `settlement-${index}`, createdAt: '2027-05-16T09:00:00.000Z', updatedAt: '2027-05-16T09:00:00.000Z' },
      ),
    );
    expect(settlements[0]).toMatchObject({ kind: 'settlement', visibility: 'group', paidBy: 'malik', amountMinor: 11016 });
    const after = computeBalances([...expenses, ...settlements], MEMBERS, 'EUR');
    expect(after).toEqual({ me: 0, lea: 0, malik: 0 });
    expect(simplifyDebts(after)).toEqual([]);
    // Les remboursements ne gonflent pas le total dépensé.
    expect(summarize([...expenses, ...settlements], MEMBERS, 'EUR').totalGroupMinor).toBe(42050);
  });
});
