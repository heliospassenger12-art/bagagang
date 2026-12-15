/**
 * Fiche personnelle : logique PURE (aucun import React ni Expo), testée dans profile.test.ts.
 *
 * La fiche réunit ce que la personne remplit UNE fois pour tous ses voyages :
 * - sur `User` (vu des seuls compagnons de voyage, comme le numéro) : nom de famille, e-mail ;
 * - sur `UserProfile` (PRIVÉ : lu par la personne seule) : devise habituelle, goûts par défaut.
 *
 * Les goûts de la fiche servent de point de départ dans chaque voyage : tant que la personne n'a
 * rien réglé pour ce voyage, ce sont eux qui comptent (et ils restent privés). Dès qu'elle touche
 * à ses goûts du voyage, une ligne `TripInterests` propre au voyage est créée à partir de la fiche,
 * et la fiche n'est plus lue pour ce voyage.
 */
import { normalizeThemes } from './interests';
import { CURRENCY_CODES } from './money';
import { PRIVATE } from './permissions';
import { checkPhone, formatPhone, type PhoneProblem } from './phone';
import type { CurrencyCode, ID, ISODateTime, InterestTheme, TripInterests, User, UserProfile } from './types';

/** Longueur maximale d'un nom de famille (même limite que la colonne SQL). */
export const MAX_LAST_NAME_LENGTH = 40;
/** Longueur maximale d'une adresse e-mail (norme : 254 caractères). */
export const MAX_EMAIL_LENGTH = 254;

/** Nom de famille nettoyé (espaces en trop retirés) ; `null` s'il est vide. */
export function cleanLastName(input: string | null | undefined): string | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.replace(/\s+/g, ' ').trim().slice(0, MAX_LAST_NAME_LENGTH).trim();
  return cleaned === '' ? null : cleaned;
}

/** Forme simple et volontairement tolérante : quelque chose@quelque chose.extension, sans espace. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type EmailCheck = { ok: true; email: string } | { ok: false; problem: 'empty' | 'format' | 'too-long' };

/**
 * Vérifie une adresse saisie et donne sa forme à enregistrer (sans espaces, en minuscules : deux
 * écritures d'une même adresse ne font pas deux personnes). On ne vérifie PAS qu'elle existe :
 * ce sera le rôle du code envoyé par e-mail quand les comptes arriveront.
 */
export function checkEmail(input: string): EmailCheck {
  const email = (typeof input === 'string' ? input : '').replace(/\s+/g, '').toLowerCase();
  if (email === '') return { ok: false, problem: 'empty' };
  if (email.length > MAX_EMAIL_LENGTH) return { ok: false, problem: 'too-long' };
  if (!EMAIL.test(email)) return { ok: false, problem: 'format' };
  return { ok: true, email };
}

/** « Camille Martin », ou le prénom seul s'il n'y a pas de nom de famille. */
export function fullNameOf(user: Pick<User, 'name' | 'lastName'>): string {
  const last = cleanLastName(user.lastName);
  return last ? `${user.name} ${last}` : user.name;
}

/** Devise reconnue par l'app (code ISO en majuscules), sinon `null`. */
export function knownCurrency(code: string | null | undefined): CurrencyCode | null {
  if (typeof code !== 'string') return null;
  const upper = code.trim().toUpperCase();
  return CURRENCY_CODES.includes(upper) ? upper : null;
}

/**
 * Devise proposée pour un nouveau voyage : celle de la fiche, sinon celle du téléphone si l'app la
 * connaît, sinon l'euro.
 */
export function defaultTripCurrency(
  profile: Pick<UserProfile, 'homeCurrency'> | null | undefined,
  deviceCurrency?: string | null,
): CurrencyCode {
  return knownCurrency(profile?.homeCurrency) ?? knownCurrency(deviceCurrency) ?? 'EUR';
}

/** La fiche (privée) de cette personne, ou `undefined`. */
export function profileOf(profiles: readonly UserProfile[], userId: ID): UserProfile | undefined {
  return profiles.find((profile) => profile.userId === userId);
}

/** Goûts de la fiche, nettoyés (thèmes inconnus retirés, sans doublon). */
export function profileThemes(profile: Pick<UserProfile, 'themes'> | null | undefined): InterestTheme[] {
  return normalizeThemes(profile?.themes ?? []);
}

/**
 * Lignes de goûts d'un voyage, complétées par la fiche de `userId` quand il n'a encore rien réglé
 * pour ce voyage : une ligne PRIVÉE provisoire (jamais enregistrée), qui ne sert qu'à SES suggestions
 * et ne compte jamais dans l'accord du groupe.
 */
export function withProfileThemes(
  rows: readonly TripInterests[],
  tripId: ID,
  userId: ID,
  profile: Pick<UserProfile, 'themes'> | null | undefined,
  now: ISODateTime,
): TripInterests[] {
  const themes = profileThemes(profile);
  if (themes.length === 0) return [...rows];
  if (rows.some((row) => row.tripId === tripId && row.ownerId === userId)) return [...rows];
  const provisional: TripInterests = {
    id: `profile:${tripId}:${userId}`,
    createdAt: now,
    updatedAt: now,
    tripId,
    themes,
    wishes: [],
    ownerId: userId,
    ...PRIVATE,
  };
  return [...rows, provisional];
}

/** Vrai pour la ligne provisoire de `withProfileThemes` (goûts repris de la fiche, pas encore réglés pour ce voyage). */
export function isFromProfile(row: Pick<TripInterests, 'id'> | null | undefined): boolean {
  return !!row && row.id.startsWith('profile:');
}

/** Ce qu'on saisit sur la fiche (accueil ou « Mon profil »). Chaînes vides = champ laissé vide. */
export interface ProfileInput {
  name: string;
  lastName: string;
  homeCurrency: CurrencyCode | null;
  phone: string;
  email: string;
}

export interface ProfileErrors {
  name?: 'empty';
  phone?: PhoneProblem;
  email?: 'format' | 'too-long';
  homeCurrency?: 'unknown';
}

/** Erreurs de la fiche, champ par champ (objet vide = tout est bon). Seul le prénom est obligatoire. */
export function validateProfile(input: ProfileInput): ProfileErrors {
  const errors: ProfileErrors = {};
  if (input.name.trim() === '') errors.name = 'empty';
  if (input.phone.trim() !== '') {
    const phone = checkPhone(input.phone);
    if (!phone.ok) errors.phone = phone.problem;
  }
  if (input.email.trim() !== '') {
    const email = checkEmail(input.email);
    if (!email.ok && email.problem !== 'empty') errors.email = email.problem;
  }
  if (input.homeCurrency !== null && !knownCurrency(input.homeCurrency)) errors.homeCurrency = 'unknown';
  return errors;
}

/** Valeurs de départ du formulaire de la fiche, à partir de ce qui est déjà enregistré. */
export function profileInputOf(
  user: Pick<User, 'name' | 'lastName' | 'phone' | 'email'>,
  profile: Pick<UserProfile, 'homeCurrency'> | null | undefined,
  fallbackCurrency: string | null = null,
): ProfileInput {
  return {
    name: user.name,
    lastName: user.lastName ?? '',
    homeCurrency: knownCurrency(profile?.homeCurrency) ?? knownCurrency(fallbackCurrency),
    // Affiché lisiblement (« +33 6 12 34 56 78 ») : il est renormalisé à l'enregistrement.
    phone: user.phone ? formatPhone(user.phone) : '',
    email: user.email ?? '',
  };
}

/** Vrai si un champ rangé dans « Plus d'options » est déjà rempli (le bloc s'ouvre alors d'office). */
export function hasProfileExtras(input: ProfileInput): boolean {
  return input.phone.trim() !== '' || input.email.trim() !== '' || input.homeCurrency !== null;
}

/** Vrai si une erreur concerne un champ rangé dans « Plus d'options ». */
export function extrasHaveErrors(errors: ProfileErrors): boolean {
  return !!(errors.phone || errors.email || errors.homeCurrency);
}
