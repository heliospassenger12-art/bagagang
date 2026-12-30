/**
 * Rembourser quelqu'un avec PayPal ou Wero, sans que BagaGang touche à l'argent.
 *
 * L'app ne fait que PRÉPARER le paiement : elle ouvre PayPal avec le bon montant (lien PayPal.Me),
 * ou donne le numéro et le montant à coller dans Wero. Le payeur confirme toujours lui-même dans
 * PayPal ou dans son appli bancaire (Face ID, code) : c'est la règle européenne (DSP2), et c'est ce
 * qui permet à BagaGang de n'être ni une banque ni un intermédiaire de paiement.
 *
 * Logique PURE : aucun import React ou Expo.
 */

import { getCurrency, parseAmountInput } from './money';
import type { CurrencyCode } from './types';

/** Identifiant PayPal.Me : lettres, chiffres, point, tiret, souligné (30 au plus). */
const HANDLE = /^[A-Za-z0-9._-]{1,30}$/;

export type PaypalCheck = { ok: true; handle: string } | { ok: false };

/**
 * Lit ce que la personne a saisi : « camille », « @camille », « paypal.me/camille »,
 * « https://www.paypal.me/camille/10 » ou « https://www.paypal.com/paypalme/camille ».
 * Renvoie l'identifiant seul (sans montant), ou `ok: false` si ce n'en est pas un.
 */
export function checkPaypalMe(input: string): PaypalCheck {
  let text = input.trim();
  if (text === '') return { ok: false };
  text = text.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  const link = /^(?:paypal\.me|paypal\.com\/paypalme)\/([^/?#\s]+)/i.exec(text);
  let handle = link ? link[1] : text.replace(/^@/, '');
  handle = handle.trim();
  return HANDLE.test(handle) ? { ok: true, handle } : { ok: false };
}

/** `true` si la valeur enregistrée est un identifiant PayPal.Me valable. */
export function isStoredPaypalMe(value: unknown): value is string {
  return typeof value === 'string' && HANDLE.test(value);
}

/** Montant en texte « machine » : 1250 centimes → « 12.50 » ; 1500 yens → « 1500 ». */
export function plainAmount(amountMinor: number, currency: CurrencyCode): string {
  const { decimals } = getCurrency(currency);
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amountMinor));
  if (decimals === 0) return `${sign}${abs}`;
  const factor = 10 ** decimals;
  const major = Math.floor(abs / factor);
  const minor = String(abs % factor).padStart(decimals, '0');
  return `${sign}${major}.${minor}`;
}

/** Montant à coller dans une appli bancaire française : « 12,50 ». */
export function pasteAmount(amountMinor: number, currency: CurrencyCode): string {
  return plainAmount(amountMinor, currency).replace('.', ',');
}

/** Un remboursement tel qu'il est saisi : tout ce qui est dû, une partie, ou un peu plus (compte rond). */
export interface RepaidAmount {
  /** Montant lu, sinon `null`. */
  amountMinor: number | null;
  /** Ce qui reste dû ensuite ; négatif : de trop. */
  restMinor: number;
}

export function readRepaidAmount(text: string, dueMinor: number, currency: CurrencyCode): RepaidAmount {
  const parsed = parseAmountInput(text, currency);
  const amountMinor = parsed !== null && parsed > 0 ? parsed : null;
  return { amountMinor, restMinor: dueMinor - (amountMinor ?? 0) };
}

/**
 * Lien PayPal.Me qui ouvre PayPal sur la bonne personne avec le montant déjà rempli :
 * `https://paypal.me/camille/12.50EUR`. `null` si l'identifiant ou le montant ne vont pas.
 * Aucune donnée personnelle du payeur n'est mise dans le lien.
 */
export function paypalMeUrl(handle: string, amountMinor: number, currency: CurrencyCode): string | null {
  if (!isStoredPaypalMe(handle)) return null;
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return null;
  return `https://paypal.me/${encodeURIComponent(handle)}/${plainAmount(amountMinor, currency)}${currency}`;
}

/** Wero ne fonctionne qu'en euros (France, Belgique, Allemagne, Luxembourg, Pays-Bas). */
export function weroAvailable(currency: CurrencyCode): boolean {
  return currency === 'EUR';
}
