/**
 * Ce qu'un lien d'invitation annonce AVANT toute connexion : qui invite, pour quel voyage, quand (essai du 30/12 : « Rejoindre : on ne me dit pas
 * qui m'invite »). C'est écrit dans la fin du lien, après le « # », à côté de la clé : un navigateur ne l'envoie à personne, pas même au
 * serveur de BagaGang. Ce n'est qu'une annonce (n'importe qui peut fabriquer un lien) : une fois connecté, le vrai voyage la remplace.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { base64ToBytes, bytesToBase64, utf8Decode, utf8Encode } from './bytes';
import { isValidISODate } from './dates';
import { formatTripDates } from './oneWay';
import { placeBeside } from './roadTrip';
import type { ISODate, Trip } from './types';

export interface InviteCard {
  /** Prénom de la personne qui a envoyé le lien ; vide si elle ne l'a pas donné. */
  from: string;
  trip: string;
  /** Destination, telle qu'elle est écrite dans le voyage (étapes d'un road trip comprises). */
  place: string;
  start: ISODate;
  /** `null` : pas de retour prévu. */
  end: ISODate | null;
}

const MAX_FROM = 30;
const MAX_TRIP = 60;
const MAX_PLACE = 160;
/** Au-delà, ce n'est pas nous qui l'avons écrit (un caractère prend 4 octets au plus, et 3 octets font 4 lettres). */
const MAX_LENGTH = Math.ceil(((MAX_FROM + MAX_TRIP + MAX_PLACE) * 4 + 24) / 3) * 4;

/** Une seule ligne courte, sans caractère invisible (retour à la ligne, texte retourné…) : ce texte vient d'une adresse. */
function oneLine(text: string, max: number): string {
  const shown = text.replace(/[\p{C}\p{Zl}\p{Zp}\s]+/gu, ' ').trim();
  return Array.from(shown).slice(0, max).join('').trim();
}

/**
 * Ce texte s'affiche sur la vraie page de BagaGang, juste au-dessus du champ de l'e-mail, et n'importe qui peut fabriquer un lien : il ne doit ni
 * parler en notre nom (« BagaGang vous invite ! »), ni envoyer vers une autre adresse. Vide dans ces cas.
 */
function honest(text: string): string {
  const letters = text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
  return letters.includes('bagagang') || /:\/\/|www\.|@/i.test(text) ? '' : text;
}

/** L'annonce du voyage, prête à entrer dans un lien (lettres, chiffres, « - » et « _ » seulement). */
export function writeInviteCard(from: string, trip: Pick<Trip, 'name' | 'destination' | 'startDate' | 'endDate' | 'oneWay'>): string {
  const lines = [oneLine(from, MAX_FROM), oneLine(trip.name, MAX_TRIP), oneLine(trip.destination, MAX_PLACE), trip.startDate, trip.oneWay ? '' : trip.endDate];
  return bytesToBase64(utf8Encode(lines.join('\n')))
    .replace(/=+$/, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

/** L'annonce lue dans un lien (`#i=…` sur le site, `?i=…` dans l'app). `null` : absente, abîmée ou fabriquée de travers. */
export function readInviteCard(link: string): InviteCard | null {
  const text = /[#?&]i=([A-Za-z0-9_-]+)/.exec(link)?.[1];
  if (!text || text.length > MAX_LENGTH) return null;
  const bytes = base64ToBytes(text.replace(/-/g, '+').replace(/_/g, '/'));
  if (!bytes) return null;
  const [from = '', trip = '', place = '', start = '', end = ''] = utf8Decode(bytes).split('\n');
  const where = honest(oneLine(place, MAX_PLACE));
  // Un voyage vraiment nommé « BagaGang à Lyon » s'annonce par son lieu : « Lyon ».
  const name = honest(oneLine(trip, MAX_TRIP)) || where;
  if (!name || !isValidISODate(start)) return null;
  return { from: honest(oneLine(from, MAX_FROM)), trip: name, place: where, start, end: isValidISODate(end) && end >= start ? end : null };
}

/** « Lisbonne · 15–17 janv. 2027 » : où et quand (sans le lieu si le nom du voyage le dit déjà). */
export function inviteDetails({ trip, place, start, end }: InviteCard): string {
  return [placeBeside(trip, place), formatTripDates({ startDate: start, endDate: end ?? start, oneWay: end === null })].filter(Boolean).join(' · ');
}
