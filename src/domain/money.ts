/**
 * Argent : devises, saisie, affichage et conversion.
 *
 * RÈGLE D'OR : un montant est toujours un ENTIER en unité mineure (centimes
 * pour l'euro, yen entier pour le yen). On n'additionne jamais des nombres à
 * virgule : 0,1 + 0,2 ne fait pas 0,3 en informatique.
 */
import type { CurrencyCode } from './types';

export interface Currency {
  code: CurrencyCode;
  symbol: string;
  /** Nom français. */
  name: string;
  /** Nombre de décimales (2 pour l'euro, 0 pour le yen, 3 pour le dinar tunisien). */
  decimals: number;
  /**
   * Taux INDICATIF : 1 unité de cette devise = `rateToEUR` euros.
   * Sert seulement à pré-remplir le taux d'une dépense ; l'utilisateur peut
   * le corriger sur chaque dépense (taux réel de sa banque).
   */
  rateToEUR: number;
}

/** Espace insécable : évite qu'un montant soit coupé en fin de ligne. */
export const NBSP = '\u00A0';

export const CURRENCIES: Record<string, Currency> = {
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2, rateToEUR: 1 },
  USD: { code: 'USD', symbol: '$', name: 'Dollar américain', decimals: 2, rateToEUR: 0.92 },
  GBP: { code: 'GBP', symbol: '£', name: 'Livre sterling', decimals: 2, rateToEUR: 1.17 },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Franc suisse', decimals: 2, rateToEUR: 1.05 },
  AED: { code: 'AED', symbol: 'AED', name: 'Dirham des Émirats', decimals: 2, rateToEUR: 0.25 },
  AUD: { code: 'AUD', symbol: '$AU', name: 'Dollar australien', decimals: 2, rateToEUR: 0.6 },
  BRL: { code: 'BRL', symbol: 'R$', name: 'Réal brésilien', decimals: 2, rateToEUR: 0.17 },
  CAD: { code: 'CAD', symbol: '$CA', name: 'Dollar canadien', decimals: 2, rateToEUR: 0.67 },
  CZK: { code: 'CZK', symbol: 'Kč', name: 'Couronne tchèque', decimals: 2, rateToEUR: 0.04 },
  DKK: { code: 'DKK', symbol: 'DKK', name: 'Couronne danoise', decimals: 2, rateToEUR: 0.134 },
  HUF: { code: 'HUF', symbol: 'Ft', name: 'Forint hongrois', decimals: 2, rateToEUR: 0.0025 },
  IDR: { code: 'IDR', symbol: 'Rp', name: 'Roupie indonésienne', decimals: 0, rateToEUR: 0.000057 },
  ISK: { code: 'ISK', symbol: 'ISK', name: 'Couronne islandaise', decimals: 0, rateToEUR: 0.0067 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Yen japonais', decimals: 0, rateToEUR: 0.0061 },
  MAD: { code: 'MAD', symbol: 'DH', name: 'Dirham marocain', decimals: 2, rateToEUR: 0.092 },
  MXN: { code: 'MXN', symbol: '$MX', name: 'Peso mexicain', decimals: 2, rateToEUR: 0.05 },
  NOK: { code: 'NOK', symbol: 'NOK', name: 'Couronne norvégienne', decimals: 2, rateToEUR: 0.086 },
  PLN: { code: 'PLN', symbol: 'zł', name: 'Zloty polonais', decimals: 2, rateToEUR: 0.23 },
  SEK: { code: 'SEK', symbol: 'SEK', name: 'Couronne suédoise', decimals: 2, rateToEUR: 0.088 },
  THB: { code: 'THB', symbol: '฿', name: 'Baht thaïlandais', decimals: 2, rateToEUR: 0.026 },
  TND: { code: 'TND', symbol: 'DT', name: 'Dinar tunisien', decimals: 3, rateToEUR: 0.3 },
  TRY: { code: 'TRY', symbol: '₺', name: 'Livre turque', decimals: 2, rateToEUR: 0.026 },
  VND: { code: 'VND', symbol: '₫', name: 'Dong vietnamien', decimals: 0, rateToEUR: 0.000037 },
};

const COMMON_FIRST: CurrencyCode[] = ['EUR', 'USD', 'GBP', 'CHF'];

/** Codes à proposer dans les listes : l'euro et les plus courantes d'abord, puis l'ordre alphabétique. */
export const CURRENCY_CODES: CurrencyCode[] = [
  ...COMMON_FIRST,
  ...Object.keys(CURRENCIES)
    .filter((code) => !COMMON_FIRST.includes(code))
    .sort(),
];

/** Devise connue, ou une devise « par défaut » (2 décimales, le code comme symbole) si le code est inconnu. */
export function getCurrency(code: CurrencyCode): Currency {
  return CURRENCIES[code] ?? { code, symbol: code, name: code, decimals: 2, rateToEUR: 1 };
}

function factorOf(currency: CurrencyCode): number {
  return 10 ** getCurrency(currency).decimals;
}

/** Arrondi « commercial » : 0,5 s'éloigne de zéro (2,5 → 3 et −2,5 → −3). */
export function roundHalfAwayFromZero(value: number): number {
  if (!Number.isFinite(value)) return 0;
  // toPrecision(15) gomme les erreurs d'arrondi binaires (100,49999999999999 → 100,5).
  const cleaned = Number(Math.abs(value).toPrecision(15));
  const rounded = Math.round(cleaned);
  return value < 0 ? -rounded : rounded;
}

/** 12,5 € → 1250 centimes. */
export function toMinor(amount: number, currency: CurrencyCode): number {
  return roundHalfAwayFromZero(amount * factorOf(currency));
}

/** 1250 centimes → 12,5 €. À n'utiliser que pour l'affichage ou la saisie. */
export function fromMinor(minor: number, currency: CurrencyCode): number {
  return minor / factorOf(currency);
}

/**
 * Lit un montant tapé par l'utilisateur (« 12,50 », « 12.5 », « 1 234,56 »)
 * et le renvoie en unité mineure. Renvoie `null` si la saisie est vide,
 * négative, non numérique ou a trop de décimales pour la devise.
 */
export function parseAmountInput(text: string, currency: CurrencyCode): number | null {
  const { decimals } = getCurrency(currency);
  let cleaned = text.trim().replace(/[\s\u00A0\u202F]/g, '');
  if (cleaned === '') return null;
  // « 1.234,56 » ou « 1,234.56 » : le dernier séparateur est la virgule décimale.
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    const decimalSeparator = lastComma > lastDot ? ',' : '.';
    const thousandsSeparator = decimalSeparator === ',' ? '.' : ',';
    cleaned = cleaned.split(thousandsSeparator).join('');
    if (decimalSeparator === ',') cleaned = cleaned.replace(',', '.');
  } else {
    cleaned = cleaned.replace(',', '.');
  }
  const match = /^(\d+)(?:\.(\d*))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1];
  const fraction = match[2] ?? '';
  if (fraction.length > decimals) return null;
  const minor = Number(whole) * 10 ** decimals + Number(fraction.padEnd(decimals, '0') || '0');
  return Number.isSafeInteger(minor) ? minor : null;
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/**
 * Affiche un montant à la française : « 1 234,50 € », « -12,00 € ».
 * - `signed` : ajoute « + » devant un montant positif (soldes).
 * - `compact` : retire les décimales quand elles valent zéro (« 12 € »).
 * Écrit à la main pour ne pas dépendre des données de devises du téléphone.
 */
export function formatMoney(
  minor: number,
  currency: CurrencyCode,
  options: { signed?: boolean; compact?: boolean } = {},
): string {
  const { decimals, symbol } = getCurrency(currency);
  const safe = Number.isFinite(minor) ? Math.round(minor) : 0;
  const absolute = Math.abs(safe);
  const factor = 10 ** decimals;
  const whole = Math.floor(absolute / factor);
  const fraction = absolute % factor;
  let text = groupThousands(String(whole));
  if (decimals > 0 && !(options.compact && fraction === 0)) {
    text += `,${String(fraction).padStart(decimals, '0')}`;
  }
  const sign = safe < 0 ? '-' : options.signed && safe > 0 ? '+' : '';
  return `${sign}${text}${NBSP}${symbol}`;
}

/** Un ordre de grandeur, à l'unité près : « 633 € », à écrire après « ≈ ». */
export function formatAbout(minor: number, currency: CurrencyCode): string {
  const factor = 10 ** getCurrency(currency).decimals;
  return formatMoney(Math.round(minor / factor) * factor, currency, { compact: true });
}

/** Garde 6 chiffres significatifs : assez précis, lisible dans un champ de saisie. */
export function roundRate(rate: number): number {
  if (!Number.isFinite(rate) || rate <= 0) return 1;
  return Number(rate.toPrecision(6));
}

/** Taux indicatif : 1 unité de `from` = ? unités de `to` (en passant par l'euro). */
export function defaultRate(from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return 1;
  return roundRate(getCurrency(from).rateToEUR / getCurrency(to).rateToEUR);
}

/**
 * Convertit un montant en unité mineure d'une devise vers une autre.
 * `rate` = nombre d'unités de la devise cible pour 1 unité de la devise source.
 * Gère les devises qui n'ont pas le même nombre de décimales.
 */
export function convertMinor(
  amountMinor: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  rate: number,
): number {
  if (fromCurrency === toCurrency) return amountMinor;
  const major = amountMinor / factorOf(fromCurrency);
  return roundHalfAwayFromZero(major * rate * factorOf(toCurrency));
}
