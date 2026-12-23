/**
 * Logique du formulaire de voyage (création et modification), sans interface :
 * valeurs, vérifications et gestion de la liste des participants.
 * Séparée de l'écran pour pouvoir être testée facilement.
 */
import { addDays, deviceTimeZone } from '@/domain/dates';
import { isRoadTrip, routeLabel } from '@/domain/roadTrip';
import { normalizeMobility } from '@/domain/transport';
import type { CoverKey, CurrencyCode, ID, ISODate, TimeZone, Trip, TripMobility, TripType, User } from '@/domain/types';
import { sameName, simulatedTravelersFor } from '@/domain/users';
import type { TKey } from '@/i18n';

/** Un participant dans le formulaire. `userId` vaut `null` tant que la personne n'est pas créée en base. */
export interface ParticipantDraft {
  /** Identifiant stable pour l'affichage (clé React). */
  key: string;
  userId: ID | null;
  name: string;
}

export interface TripFormValues {
  name: string;
  destination: string;
  startDate: ISODate | null;
  endDate: ISODate | null;
  type: TripType;
  coverKey: CoverKey;
  baseCurrency: CurrencyCode;
  timezone: TimeZone;
  participants: ParticipantDraft[];
  /** « Comment vous déplacez-vous ? » (choisi par le créateur du voyage). */
  mobility: TripMobility;
}

export type TripFormField = 'name' | 'destination' | 'startDate' | 'endDate';

/** Erreurs par champ : la valeur est la clé de traduction du message à afficher. */
export type TripFormErrors = Partial<Record<TripFormField, TKey>>;

export const TRIP_TYPES: TripType[] = ['beach', 'boat', 'ski', 'trek', 'city', 'weekend', 'other'];

export { sameName };

/**
 * Valeurs de départ d'un nouveau voyage : l'identité affichée, le propriétaire
 * du téléphone (si l'on regarde l'app « en tant que » quelqu'un d'autre), puis
 * les trois voyageurs simulés (réutilisés s'ils existent déjà en base). La devise proposée est
 * celle de la fiche personnelle (voir `defaultTripCurrency`), l'euro sinon.
 */
export function defaultTripValues(
  me: User,
  knownUsers: readonly User[],
  baseCurrency: CurrencyCode = 'EUR',
  withSimulated = true,
): TripFormValues {
  // Connecté à un compte, le voyage est fait pour être partagé : pas de faux voyageurs (ils bloqueraient l'invitation).
  // Les faux voyageurs ne portent jamais le prénom d'un vrai utilisateur (pas de deux « Léa »).
  const realNames = knownUsers.filter((user) => !user.isSimulated).map((user) => user.name);
  if (!me.isSimulated) realNames.push(me.name);
  // En mode « Je suis Léa », Léa est déjà là : on ne la propose pas une seconde fois.
  const candidates = (withSimulated ? simulatedTravelersFor(realNames) : []).filter((traveler) => !sameName(traveler.name, me.name));
  const simulated = candidates.map((traveler) => {
    const existing = knownUsers.find((user) => user.isSimulated && user.name === traveler.name);
    return { key: existing?.id ?? `new:${traveler.name}`, userId: existing?.id ?? null, name: traveler.name };
  });
  // En mode « Je suis Léa » (identité simulée), le vrai propriétaire du téléphone fait partie du voyage.
  // Jamais quand c'est soi-même : un ami d'un autre voyage (connu par la synchro) n'est pas ajouté en silence.
  const owner = me.isSimulated ? knownUsers.find((user) => !user.isSimulated && user.id !== me.id) : undefined;
  const others = owner ? [{ key: owner.id, userId: owner.id, name: owner.name }, ...simulated] : simulated;
  return {
    name: '',
    destination: '',
    startDate: null,
    endDate: null,
    type: 'city',
    coverKey: 'city',
    baseCurrency,
    timezone: deviceTimeZone(),
    participants: [{ key: me.id, userId: me.id, name: me.name }, ...others.filter((draft) => draft.userId !== me.id)],
    mobility: 'ideas',
  };
}

/** Valeurs de départ pour modifier un voyage existant. */
export function tripToValues(trip: Trip, members: readonly User[]): TripFormValues {
  return {
    name: trip.name,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    type: trip.type,
    coverKey: trip.coverKey,
    baseCurrency: trip.baseCurrency,
    timezone: trip.timezone,
    participants: members.map((user) => ({ key: user.id, userId: user.id, name: user.name })),
    mobility: normalizeMobility(trip.mobility),
  };
}

/**
 * Retour à la question « Où et quand ? » d'un voyage qu'on vient de créer. Ce qui avait été réglé d'office est
 * remis à zéro pour suivre la nouvelle réponse : le nom tiré de la destination, le type « Ski » d'une station.
 */
export function tripToStartValues(trip: Trip, members: readonly User[]): TripFormValues {
  const values = tripToValues(trip, members);
  return {
    ...values,
    name: trip.name === autoTripName(trip.destination) ? '' : trip.name,
    ...(trip.type === 'ski' ? { type: 'city', coverKey: 'city' } : {}),
  };
}

/** Nom donné d'office : celui de la destination (« Lisbonne → Porto »). */
export function autoTripName(destination: string): string {
  return routeLabel(destination).replace(/\s+/g, ' ').trim().slice(0, 60).trim();
}

/** Plusieurs prénoms d'un coup : « Léa, Malik, Zoé ». */
export function splitNames(text: string): string[] {
  return text
    .split(/[,;\n]/)
    .map((name) => name.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** Vérifie le formulaire. Un objet vide signifie « tout est bon ». `road` : un road trip demande deux étapes au moins. */
export function validateTripForm(values: TripFormValues, options: { road?: boolean } = {}): TripFormErrors {
  const errors: TripFormErrors = {};
  if (values.name.trim() === '') errors.name = 'trip.form.errors.name';
  if (options.road && !isRoadTrip(values.destination)) errors.destination = 'trip.form.errors.stops';
  else if (values.destination.trim() === '') errors.destination = 'trip.form.errors.destination';
  if (!values.startDate) errors.startDate = 'trip.form.errors.startDate';
  if (!values.endDate) errors.endDate = 'trip.form.errors.endDate';
  else if (values.startDate && values.endDate < values.startDate) errors.endDate = 'trip.form.errors.endBeforeStart';
  return errors;
}

/**
 * Fin du voyage quand on vient de choisir le début : le LENDEMAIN tant que la personne n'a pas choisi
 * de fin elle-même (`chosen`), ou si sa fin tombe avant le nouveau début. Sinon, sa fin est gardée.
 */
export function endAfterStart(start: ISODate, end: ISODate | null, chosen: boolean): ISODate {
  return chosen && end && end >= start ? end : addDays(start, 1);
}

export function hasErrors(errors: TripFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export type AddParticipantResult =
  | { ok: true; participants: ParticipantDraft[] }
  | { ok: false; reason: 'empty' | 'duplicate' };

/**
 * Ajoute un voyageur saisi par son prénom. Si un voyageur simulé du même nom
 * existe déjà en base (ex. « Léa » retirée puis remise), on le réutilise
 * plutôt que de créer un homonyme.
 */
export function addParticipant(
  participants: readonly ParticipantDraft[],
  rawName: string,
  knownUsers: readonly User[],
): AddParticipantResult {
  const name = rawName.replace(/\s+/g, ' ').trim();
  if (name === '') return { ok: false, reason: 'empty' };
  if (participants.some((draft) => sameName(draft.name, name))) return { ok: false, reason: 'duplicate' };
  const usedIds = new Set(participants.map((draft) => draft.userId));
  // Toute personne déjà connue est réutilisée (y compris le propriétaire du téléphone), jamais dupliquée.
  const existing = knownUsers.find((user) => !usedIds.has(user.id) && sameName(user.name, name));
  const draft: ParticipantDraft = existing
    ? { key: existing.id, userId: existing.id, name: existing.name }
    : { key: `new:${name}`, userId: null, name };
  return { ok: true, participants: [...participants, draft] };
}

/** Retire un participant, sauf s'il est verrouillé (créateur du voyage, soi-même). */
export function removeParticipant(
  participants: readonly ParticipantDraft[],
  key: string,
  lockedUserIds: readonly ID[],
): ParticipantDraft[] {
  return participants.filter(
    (draft) => draft.key !== key || (draft.userId !== null && lockedUserIds.includes(draft.userId)),
  );
}

/** Personnes déjà connues qui ne sont pas (ou plus) dans le voyage : proposées en un geste. */
export function suggestedTravelers(participants: readonly ParticipantDraft[], knownUsers: readonly User[]): User[] {
  const usedIds = new Set(participants.map((draft) => draft.userId));
  return knownUsers
    .filter(
      (user) => !usedIds.has(user.id) && !participants.some((draft) => sameName(draft.name, user.name)),
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
