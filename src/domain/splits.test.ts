import { buildShares, splitByAmounts, splitByWeights, splitEqually, validateExpenseShares } from './splits';

const sum = (shares: { amountMinor: number }[]) => shares.reduce((total, share) => total + share.amountMinor, 0);

describe('splitEqually', () => {
  it('partage sans reste', () => {
    expect(splitEqually(900, ['a', 'b', 'c']).map((s) => s.amountMinor)).toEqual([300, 300, 300]);
  });

  it('distribue les centimes restants aux premiers', () => {
    expect(splitEqually(100, ['a', 'b', 'c']).map((s) => s.amountMinor)).toEqual([34, 33, 33]);
    expect(splitEqually(200, ['a', 'b', 'c']).map((s) => s.amountMinor)).toEqual([67, 67, 66]);
  });

  it('garde toujours la somme exacte', () => {
    for (let amount = 1; amount <= 500; amount += 7) {
      for (let people = 1; people <= 7; people += 1) {
        const ids = Array.from({ length: people }, (_, index) => `u${index}`);
        expect(sum(splitEqually(amount, ids))).toBe(amount);
      }
    }
  });

  it('ignore les doublons et accepte une liste vide', () => {
    expect(splitEqually(100, ['a', 'a', 'b'])).toHaveLength(2);
    expect(splitEqually(100, [])).toEqual([]);
  });

  it('donne 0 à certains quand il y a moins de centimes que de personnes', () => {
    expect(splitEqually(2, ['a', 'b', 'c']).map((s) => s.amountMinor)).toEqual([1, 1, 0]);
  });
});

describe('splitByWeights', () => {
  it('respecte les poids', () => {
    const shares = splitByWeights(900, [
      { userId: 'a', weight: 2 },
      { userId: 'b', weight: 1 },
    ]);
    expect(shares).toEqual([
      { userId: 'a', amountMinor: 600, weight: 2 },
      { userId: 'b', amountMinor: 300, weight: 1 },
    ]);
  });

  it('attribue le centime restant au plus fort reste', () => {
    // 100 en 2/1 → 66,67 / 33,33 → 67 / 33
    const shares = splitByWeights(100, [
      { userId: 'a', weight: 2 },
      { userId: 'b', weight: 1 },
    ]);
    expect(shares.map((s) => s.amountMinor)).toEqual([67, 33]);
  });

  it('donne 0 à un poids nul, sans lui attribuer de reste', () => {
    const shares = splitByWeights(100, [
      { userId: 'a', weight: 0 },
      { userId: 'b', weight: 1 },
      { userId: 'c', weight: 1 },
      { userId: 'd', weight: 1 },
    ]);
    expect(shares[0].amountMinor).toBe(0);
    expect(sum(shares)).toBe(100);
  });

  it('garde toujours la somme exacte, même avec des poids à virgule', () => {
    const weights = [
      { userId: 'a', weight: 1.5 },
      { userId: 'b', weight: 0.5 },
      { userId: 'c', weight: 3 },
      { userId: 'd', weight: 1 },
    ];
    for (let amount = 1; amount <= 2000; amount += 13) {
      expect(sum(splitByWeights(amount, weights))).toBe(amount);
    }
  });

  it('renvoie une liste vide si tous les poids sont nuls', () => {
    expect(splitByWeights(100, [{ userId: 'a', weight: 0 }])).toEqual([]);
    expect(splitByWeights(100, [])).toEqual([]);
  });
});

describe('splitByAmounts', () => {
  it('indique ce qu’il reste à répartir', () => {
    const exact = splitByAmounts(1000, [
      { userId: 'a', amountMinor: 700 },
      { userId: 'b', amountMinor: 300 },
    ]);
    expect(exact.differenceMinor).toBe(0);
    expect(splitByAmounts(1000, [{ userId: 'a', amountMinor: 700 }]).differenceMinor).toBe(300);
    expect(splitByAmounts(1000, [{ userId: 'a', amountMinor: 1200 }]).differenceMinor).toBe(-200);
  });
});

describe('buildShares', () => {
  it('construit un partage égal', () => {
    const result = buildShares('equal', 1000, { userIds: ['a', 'b', 'c'] });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.shares.map((s) => s.amountMinor)).toEqual([334, 333, 333]);
  });

  it('construit un partage en parts, 1 part par défaut', () => {
    const result = buildShares('shares', 1200, { userIds: ['a', 'b'], weights: { a: 3 } });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.shares.map((s) => s.amountMinor)).toEqual([900, 300]);
  });

  it('valide un partage en montants exacts', () => {
    const result = buildShares('amounts', 1000, { userIds: ['a', 'b'], amounts: { a: 250, b: 750 } });
    expect(result).toEqual({
      ok: true,
      shares: [
        { userId: 'a', amountMinor: 250, weight: 1 },
        { userId: 'b', amountMinor: 750, weight: 1 },
      ],
    });
  });

  it('signale un écart en mode montants', () => {
    expect(buildShares('amounts', 1000, { userIds: ['a', 'b'], amounts: { a: 250 } })).toEqual({
      ok: false,
      error: 'sum-mismatch',
      differenceMinor: 750,
    });
  });

  it('refuse les saisies impossibles', () => {
    expect(buildShares('equal', 0, { userIds: ['a'] })).toEqual({ ok: false, error: 'invalid-amount' });
    expect(buildShares('equal', -5, { userIds: ['a'] })).toEqual({ ok: false, error: 'invalid-amount' });
    expect(buildShares('equal', 10.5, { userIds: ['a'] })).toEqual({ ok: false, error: 'invalid-amount' });
    expect(buildShares('equal', 1000, { userIds: [] })).toEqual({ ok: false, error: 'no-participants' });
    expect(buildShares('shares', 1000, { userIds: ['a', 'b'], weights: { a: 0, b: 0 } })).toEqual({
      ok: false,
      error: 'invalid-weights',
    });
    expect(buildShares('shares', 1000, { userIds: ['a'], weights: { a: -1 } })).toEqual({
      ok: false,
      error: 'invalid-weights',
    });
    expect(buildShares('amounts', 1000, { userIds: ['a'], amounts: { a: -1000 } })).toEqual({
      ok: false,
      error: 'invalid-amount',
    });
  });
});

describe('validateExpenseShares', () => {
  it('accepte une dépense cohérente', () => {
    expect(validateExpenseShares({ amountMinor: 100, shares: splitEqually(100, ['a', 'b', 'c']) })).toBe(true);
  });

  it('refuse une somme fausse, un doublon, une part négative ou une liste vide', () => {
    expect(validateExpenseShares({ amountMinor: 100, shares: splitEqually(90, ['a', 'b']) })).toBe(false);
    expect(
      validateExpenseShares({
        amountMinor: 100,
        shares: [
          { userId: 'a', amountMinor: 50, weight: 1 },
          { userId: 'a', amountMinor: 50, weight: 1 },
        ],
      }),
    ).toBe(false);
    expect(
      validateExpenseShares({
        amountMinor: 100,
        shares: [
          { userId: 'a', amountMinor: 150, weight: 1 },
          { userId: 'b', amountMinor: -50, weight: 1 },
        ],
      }),
    ).toBe(false);
    expect(validateExpenseShares({ amountMinor: 100, shares: [] })).toBe(false);
  });
});
