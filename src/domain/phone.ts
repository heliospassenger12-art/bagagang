/**
 * Numéros de téléphone : logique PURE (aucun import React ni Expo), testée dans phone.test.ts.
 *
 * Un numéro est enregistré sous une forme unique et sans espace : un « + » facultatif puis 6 à 15
 * chiffres (même règle que la colonne `users.phone` de supabase/schema.sql). On conseille le format
 * international (`+33612345678`) : c'est le seul qui marche de partout, et le seul accepté par WhatsApp.
 *
 * Ce fichier sait : nettoyer et valider un numéro saisi, l'afficher lisiblement, fabriquer les liens
 * qui ouvrent le Téléphone, FaceTime, WhatsApp ou Messages, et dire qui a le droit de voir un numéro.
 */
import type { ID, Trip } from './types';

/** Un numéro compte entre 6 et 15 chiffres (norme internationale E.164 : 15 au plus). */
export const PHONE_MIN_DIGITS = 6;
export const PHONE_MAX_DIGITS = 15;

/** Forme enregistrée : « + » facultatif puis 6 à 15 chiffres. */
const STORED_PHONE = /^\+?[0-9]{6,15}$/;

export type PhoneProblem = 'empty' | 'too-short' | 'too-long';

export type PhoneCheck =
  | {
      ok: true;
      /** Forme à enregistrer, ex. `+33612345678`. */
      phone: string;
      /** Vrai si le numéro porte un indicatif de pays (il commence par « + »). */
      international: boolean;
      /** Vrai si un numéro français écrit « 06… » a été converti en « +33… ». */
      assumedFrench: boolean;
    }
  | { ok: false; problem: PhoneProblem };

/**
 * Ne garde que les chiffres et un éventuel « + » en tête.
 * - « 00 33… » (préfixe international tapé depuis l'Europe) devient « +33… » ;
 * - « +33 (0)6… » perd son « (0) », qui ne se compose pas depuis l'étranger.
 */
export function cleanPhoneInput(input: string): string {
  if (typeof input !== 'string') return '';
  let text = input.trim();
  const plus = text.startsWith('+') || text.startsWith('00');
  if (plus) text = text.replace(/\(\s*0\s*\)/g, '');
  let digits = text.replace(/\D/g, '');
  if (!text.startsWith('+') && digits.startsWith('00')) digits = digits.slice(2);
  // « +33 06… » : le zéro de trop après l'indicatif français est une erreur courante.
  if (plus && /^330[1-9]\d{8}$/.test(digits)) digits = `33${digits.slice(3)}`;
  return plus ? `+${digits}` : digits;
}

/**
 * Vérifie un numéro saisi et le met sous sa forme enregistrée.
 * Un numéro français à dix chiffres commençant par 0 (« 06 12 34 56 78 ») devient « +33612345678 ».
 * Tout autre numéro sans « + » est gardé tel quel : c'est à l'écran de conseiller l'indicatif.
 */
export function checkPhone(input: string): PhoneCheck {
  const cleaned = cleanPhoneInput(input);
  const digits = cleaned.replace('+', '');
  if (digits.length === 0) return { ok: false, problem: 'empty' };
  if (digits.length < PHONE_MIN_DIGITS) return { ok: false, problem: 'too-short' };
  if (digits.length > PHONE_MAX_DIGITS) return { ok: false, problem: 'too-long' };
  if (!cleaned.startsWith('+') && /^0[1-9]\d{8}$/.test(digits)) {
    return { ok: true, phone: `+33${digits.slice(1)}`, international: true, assumedFrench: true };
  }
  return { ok: true, phone: cleaned, international: cleaned.startsWith('+'), assumedFrench: false };
}

/** Forme enregistrée du numéro, ou `null` s'il n'est pas valable. */
export function normalizePhone(input: string): string | null {
  const check = checkPhone(input);
  return check.ok ? check.phone : null;
}

/** Vrai si la valeur est DÉJÀ sous sa forme enregistrée (relue depuis la base). */
export function isStoredPhone(value: unknown): value is string {
  return typeof value === 'string' && STORED_PHONE.test(value);
}

/** Vrai si le numéro porte un indicatif de pays. */
export function isInternationalPhone(phone: string): boolean {
  return isStoredPhone(phone) && phone.startsWith('+');
}

// ---------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------

/** Indicatifs à un ou deux chiffres ; tous les autres en ont trois. Sert seulement à l'affichage. */
const ONE_DIGIT_CODES = new Set(['1', '7']);
const TWO_DIGIT_CODES = new Set([
  '20', '27', '30', '31', '32', '33', '34', '36', '39', '40', '41', '43', '44', '45', '46', '47', '48', '49',
  '51', '52', '53', '54', '55', '56', '57', '58', '60', '61', '62', '63', '64', '65', '66',
  '81', '82', '84', '86', '90', '91', '92', '93', '94', '95', '98',
]);

/** Espace insécable : le numéro ne se coupe jamais en fin de ligne. */
const NBSP = ' ';

function countryCodeLength(digits: string): number {
  if (ONE_DIGIT_CODES.has(digits.slice(0, 1))) return 1;
  if (TWO_DIGIT_CODES.has(digits.slice(0, 2))) return 2;
  return 3;
}

/** Découpe par paquets de `size` chiffres ; un chiffre isolé à la fin rejoint le paquet précédent. */
function groupDigits(digits: string, size: number): string[] {
  const groups: string[] = [];
  for (let index = 0; index < digits.length; index += size) groups.push(digits.slice(index, index + size));
  if (groups.length > 1 && groups[groups.length - 1].length === 1) {
    const last = groups.pop() ?? '';
    groups[groups.length - 1] += last;
  }
  return groups;
}

/**
 * Numéro lisible : « +33 6 12 34 56 78 », « +1 415 555 2671 », « +39 333 123 4567 ».
 * Une valeur qui n'est pas un numéro enregistré est rendue telle quelle (jamais d'erreur).
 */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  if (!isStoredPhone(phone)) return phone;
  if (!phone.startsWith('+')) return groupDigits(phone, 3).join(NBSP);
  const digits = phone.slice(1);
  // France : l'indicatif, le premier chiffre seul, puis par deux, comme on le dicte.
  if (/^33[1-9]\d{8}$/.test(digits)) {
    return ['+33', digits.slice(2, 3), ...groupDigits(digits.slice(3), 2)].join(NBSP);
  }
  // Amérique du Nord : 3 – 3 – 4.
  if (/^1\d{10}$/.test(digits)) {
    return ['+1', digits.slice(1, 4), digits.slice(4, 7), digits.slice(7)].join(NBSP);
  }
  const codeLength = Math.min(countryCodeLength(digits), digits.length);
  return [`+${digits.slice(0, codeLength)}`, ...groupDigits(digits.slice(codeLength), 3)].join(NBSP);
}

/**
 * Le ou les numéros d'un LIEU, tels que la carte les donne (« +33478383015;+33 4 78… »), écrits comme on les compose : « 04 78 38 30 15 » en
 * France, avec l'indicatif ailleurs. Un second numéro coupé en fin de ligne n'est pas montré ; ce qui n'est pas un numéro reste tel quel.
 */
export function placePhones(raw: string): string {
  const parts = raw.split(/[;,/]/).map((part) => part.trim()).filter(Boolean);
  const kept = parts.length > 1 && raw.length >= 30 ? parts.slice(0, -1) : parts;
  const shown = kept.flatMap((part) => {
    const phone = /[A-Za-z]/.test(part) ? null : normalizePhone(part);
    if (!phone) return [];
    return [/^\+33[1-9]\d{8}$/.test(phone) ? groupDigits(`0${phone.slice(3)}`, 2).join(NBSP) : formatPhone(phone)];
  });
  return shown.length > 0 ? [...new Set(shown)].join(' · ') : raw;
}

// ---------------------------------------------------------------------------
// Liens (ouverts par src/services/calls.ts)
// ---------------------------------------------------------------------------

/** Appel téléphonique classique. `null` si le numéro n'est pas valable. */
export function telUrl(phone: string): string | null {
  return isStoredPhone(phone) ? `tel:${phone}` : null;
}

/** Appel vidéo FaceTime (iPhone, iPad, Mac). */
export function faceTimeVideoUrl(phone: string): string | null {
  return isStoredPhone(phone) ? `facetime://${phone}` : null;
}

/** Appel audio FaceTime. */
export function faceTimeAudioUrl(phone: string): string | null {
  return isStoredPhone(phone) ? `facetime-audio://${phone}` : null;
}

/**
 * Conversation WhatsApp de la personne (on y lance ensuite un appel audio ou vidéo).
 * WhatsApp exige le numéro international SANS le « + » : `null` si le numéro n'a pas d'indicatif.
 */
export function whatsAppUrl(phone: string): string | null {
  return isInternationalPhone(phone) ? `https://wa.me/${phone.slice(1)}` : null;
}

/** Nouveau message (SMS ou iMessage) à ce numéro. */
export function smsUrl(phone: string): string | null {
  return isStoredPhone(phone) ? `sms:${phone}` : null;
}

// ---------------------------------------------------------------------------
// Confidentialité
// ---------------------------------------------------------------------------

/**
 * Un numéro n'est visible que de son titulaire et des personnes qui partagent AU MOINS un voyage
 * avec lui. Même règle que la future règle de lecture côté serveur.
 */
export function canSeePhone(
  ownerId: ID,
  viewerId: ID | null | undefined,
  trips: readonly Pick<Trip, 'memberIds'>[],
): boolean {
  if (!viewerId) return false;
  if (ownerId === viewerId) return true;
  return trips.some((trip) => trip.memberIds.includes(ownerId) && trip.memberIds.includes(viewerId));
}
