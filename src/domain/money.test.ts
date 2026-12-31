import {
  CURRENCIES,
  CURRENCY_CODES,
  NBSP,
  convertMinor,
  defaultRate,
  formatAbout,
  formatMoney,
  fromMinor,
  getCurrency,
  parseAmountInput,
  roundHalfAwayFromZero,
  roundRate,
  toMinor,
} from './money';

describe('devises', () => {
  it('propose l’euro en premier et ne contient aucun doublon', () => {
    expect(CURRENCY_CODES[0]).toBe('EUR');
    expect(new Set(CURRENCY_CODES).size).toBe(CURRENCY_CODES.length);
    expect(CURRENCY_CODES).toHaveLength(Object.keys(CURRENCIES).length);
  });

  it('a un taux indicatif positif pour chaque devise', () => {
    for (const code of CURRENCY_CODES) {
      expect(getCurrency(code).rateToEUR).toBeGreaterThan(0);
    }
  });

  it('renvoie une devise par défaut pour un code inconnu', () => {
    expect(getCurrency('XXX')).toMatchObject({ code: 'XXX', symbol: 'XXX', decimals: 2 });
  });
});

describe('arrondi', () => {
  it('arrondit 0,5 en s’éloignant de zéro', () => {
    expect(roundHalfAwayFromZero(2.5)).toBe(3);
    expect(roundHalfAwayFromZero(-2.5)).toBe(-3);
    expect(roundHalfAwayFromZero(2.4)).toBe(2);
    expect(roundHalfAwayFromZero(-2.4)).toBe(-2);
  });

  it('gomme les erreurs binaires (1,005 × 100)', () => {
    expect(roundHalfAwayFromZero(1.005 * 100)).toBe(101);
  });
});

describe('toMinor / fromMinor', () => {
  it('convertit selon le nombre de décimales de la devise', () => {
    expect(toMinor(12.5, 'EUR')).toBe(1250);
    expect(toMinor(1200, 'JPY')).toBe(1200);
    expect(toMinor(1.234, 'TND')).toBe(1234);
    expect(fromMinor(1250, 'EUR')).toBe(12.5);
    expect(fromMinor(1200, 'JPY')).toBe(1200);
  });

  it('ne perd pas de centime sur les cas classiques de virgule flottante', () => {
    expect(toMinor(0.1 + 0.2, 'EUR')).toBe(30);
    expect(toMinor(19.99, 'EUR')).toBe(1999);
    expect(toMinor(1.15, 'EUR')).toBe(115);
  });
});

describe('parseAmountInput', () => {
  it('accepte la virgule et le point', () => {
    expect(parseAmountInput('12,50', 'EUR')).toBe(1250);
    expect(parseAmountInput('12.5', 'EUR')).toBe(1250);
    expect(parseAmountInput('12', 'EUR')).toBe(1200);
    expect(parseAmountInput('12,', 'EUR')).toBe(1200);
    expect(parseAmountInput('0,05', 'EUR')).toBe(5);
  });

  it('ignore les espaces et les séparateurs de milliers', () => {
    expect(parseAmountInput(' 1 234,56 ', 'EUR')).toBe(123456);
    expect(parseAmountInput(`1${NBSP}234,56`, 'EUR')).toBe(123456);
    expect(parseAmountInput('1.234,56', 'EUR')).toBe(123456);
    expect(parseAmountInput('1,234.56', 'EUR')).toBe(123456);
  });

  it('refuse ce qui n’est pas un montant', () => {
    expect(parseAmountInput('', 'EUR')).toBeNull();
    expect(parseAmountInput('   ', 'EUR')).toBeNull();
    expect(parseAmountInput('abc', 'EUR')).toBeNull();
    expect(parseAmountInput('-5', 'EUR')).toBeNull();
    expect(parseAmountInput('12,3,4', 'EUR')).toBeNull();
    expect(parseAmountInput(',5', 'EUR')).toBeNull();
  });

  it('refuse trop de décimales pour la devise', () => {
    expect(parseAmountInput('12,345', 'EUR')).toBeNull();
    expect(parseAmountInput('12,345', 'TND')).toBe(12345);
    expect(parseAmountInput('1200', 'JPY')).toBe(1200);
    expect(parseAmountInput('1200,5', 'JPY')).toBeNull();
  });
});

it('arrondit un ordre de grandeur à l’unité, jamais « ≈ 633,33 € »', () => {
  expect(formatAbout(63333, 'EUR')).toBe(`633${NBSP}€`);
  expect(formatAbout(38050, 'EUR')).toBe(`381${NBSP}€`);
  expect(formatAbout(12345, 'JPY')).toBe(`12${NBSP}345${NBSP}¥`);
});

describe('formatMoney', () => {
  it('écrit les montants à la française', () => {
    expect(formatMoney(123450, 'EUR')).toBe(`1${NBSP}234,50${NBSP}€`);
    expect(formatMoney(5, 'EUR')).toBe(`0,05${NBSP}€`);
    expect(formatMoney(0, 'EUR')).toBe(`0,00${NBSP}€`);
    expect(formatMoney(1234567, 'JPY')).toBe(`1${NBSP}234${NBSP}567${NBSP}¥`);
    expect(formatMoney(1234, 'TND')).toBe(`1,234${NBSP}DT`);
  });

  it('gère le signe', () => {
    expect(formatMoney(-1200, 'EUR')).toBe(`-12,00${NBSP}€`);
    expect(formatMoney(1200, 'EUR', { signed: true })).toBe(`+12,00${NBSP}€`);
    expect(formatMoney(-1200, 'EUR', { signed: true })).toBe(`-12,00${NBSP}€`);
    expect(formatMoney(0, 'EUR', { signed: true })).toBe(`0,00${NBSP}€`);
  });

  it('retire les décimales nulles en mode compact', () => {
    expect(formatMoney(1200, 'EUR', { compact: true })).toBe(`12${NBSP}€`);
    expect(formatMoney(1250, 'EUR', { compact: true })).toBe(`12,50${NBSP}€`);
  });
});

describe('conversion', () => {
  it('ne change rien dans la même devise', () => {
    expect(convertMinor(1234, 'EUR', 'EUR', 0.5)).toBe(1234);
    expect(defaultRate('EUR', 'EUR')).toBe(1);
  });

  it('convertit avec un taux', () => {
    // 100,00 $ à 0,92 → 92,00 €
    expect(convertMinor(10000, 'USD', 'EUR', 0.92)).toBe(9200);
  });

  it('gère les devises sans décimales', () => {
    // 1 000 ¥ à 0,0061 → 6,10 €
    expect(convertMinor(1000, 'JPY', 'EUR', 0.0061)).toBe(610);
    // 10,00 € à 163,93 → 1 639 ¥
    expect(convertMinor(1000, 'EUR', 'JPY', 163.93)).toBe(1639);
  });

  it('propose un taux indicatif cohérent dans les deux sens', () => {
    const usdToEur = defaultRate('USD', 'EUR');
    const eurToUsd = defaultRate('EUR', 'USD');
    expect(usdToEur).toBeCloseTo(0.92, 5);
    expect(usdToEur * eurToUsd).toBeCloseTo(1, 4);
  });

  it('limite un taux à 6 chiffres significatifs et refuse les valeurs absurdes', () => {
    expect(roundRate(1.23456789)).toBe(1.23457);
    expect(roundRate(0)).toBe(1);
    expect(roundRate(-3)).toBe(1);
    expect(roundRate(Number.NaN)).toBe(1);
  });
});
