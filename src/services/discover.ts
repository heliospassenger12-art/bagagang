/**
 * « Découvrir » : centres d'intérêt, envies, et ajout d'un lieu au programme. Toutes les écritures.
 *
 * Règles (décrites par discover.test.ts) :
 * - chacun n'écrit QUE sa propre ligne de goûts (`TripInterests.ownerId` = la personne qui agit) ;
 * - une ligne naît PRIVÉE ; seul son propriétaire la partage ou la repasse en privé ;
 * - son budget reste dans sa fiche privée : partager ses envies ne le montre jamais (`shareMyBudget` est un geste à part) ;
 * - ajouter un lieu au programme crée un événement du planning par le service du planning
 *   (mêmes contrôles : participant du voyage, privé par défaut, point GPS valide).
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { budgetShared, isEmptyBudget, myBudgetOf, normalizeBudget } from '@/domain/budget';
import { interestsOf, normalizeThemes } from '@/domain/interests';
import { profileOf, profileThemes } from '@/domain/profile';
import { isValidLatitude, isValidLongitude, roundCoordinate } from '@/domain/itinerary';
import { PRIVATE, normalizeShare, type ShareSettings } from '@/domain/permissions';
import { normalizeRadiusKm, type Place } from '@/domain/places';
import type { ID, ISODateTime, InterestTheme, PlanEvent, TripBudget, TripInterests, WishIdea, WishPlace } from '@/domain/types';
import { tripDurationDays } from '@/domain/dates';
import { mustsLeft, swipeKey } from '@/domain/swipe';
import { MAX_IDEAS, makeIdea, parseIdeas } from '@/domain/wishes';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';
import { createPlanEvent } from './planning';
import { keepTripBudget } from './tripBudgets';

/** Nombre maximal d'envies par personne (une liste courte reste lisible). */
export const MAX_WISHES = 30;
/** Nombre maximal de « Pourquoi pas » gardés par personne et par voyage. */
export const MAX_MAYBES = 60;

/**
 * Ligne de goûts de la personne qui agit, créée (privée, avec les goûts de sa fiche) si elle
 * n'existe pas encore.
 */
function ensureOwnRow(tripId: ID, actorId: ID): TripInterests {
  requireTripMember(tripId, actorId);
  const existing = interestsOf(db.list('tripInterests'), tripId, actorId);
  if (existing) return existing;
  // Point de départ : les goûts de la fiche personnelle (privée) de la personne, s'il y en a.
  const row: TripInterests = {
    ...newEntity(),
    tripId,
    themes: profileThemes(profileOf(db.list('profiles'), actorId)),
    wishes: [],
    ownerId: actorId,
    ...PRIVATE,
  };
  return db.insert('tripInterests', row);
}

function save(row: TripInterests, patch: Partial<TripInterests>): TripInterests {
  const updated = db.update('tripInterests', row.id, patch);
  if (!updated) throw new ServiceError('not-found', `tripInterests/${row.id}`);
  return updated;
}

/** Remplace les thèmes de la personne qui agit (pour ce voyage). */
export async function setMyThemes(tripId: ID, themes: readonly InterestTheme[], actorId: ID): Promise<TripInterests> {
  const row = ensureOwnRow(tripId, actorId);
  return save(row, { themes: normalizeThemes(themes) });
}

/**
 * Règle (ou efface, avec deux bornes vides) le budget de la personne qui agit pour ce voyage, dans la devise du voyage. Il reste dans sa
 * fiche privée ; si elle le montre déjà au gang, le gang voit le nouveau. `invalid` si le minimum dépasse le maximum ou si un montant est absurde.
 */
export async function setMyBudget(tripId: ID, budget: TripBudget, actorId: ID): Promise<void> {
  const trip = requireTripMember(tripId, actorId);
  const clean = normalizeBudget(budget, trip.baseCurrency);
  if (!clean) throw new ServiceError('invalid', 'budget');
  const mine = isEmptyBudget(clean) ? null : clean;
  keepTripBudget(tripId, mine, actorId);
  const row = interestsOf(db.list('tripInterests'), tripId, actorId);
  // Une ligne privée d'avant le 31/12 portait le budget : elle n'en garde pas de copie.
  if (row?.budget) save(row, { budget: budgetShared(row) ? mine : null });
}

/** Le budget quitte la ligne que le gang lit (ou lira) : il ne reste que dans la fiche de son auteur. */
function withoutBudget(row: TripInterests): Pick<TripInterests, 'budget'> {
  if (!isEmptyBudget(row.budget)) keepTripBudget(row.tripId, row.budget ?? null, row.ownerId);
  return row.budget ? { budget: null } : {};
}

/** Montre SON budget au gang, ou le reprend. `invalid` : ses envies sont privées, ou il n'y a pas de budget à montrer. */
export async function shareMyBudget(tripId: ID, shown: boolean, actorId: ID): Promise<void> {
  requireTripMember(tripId, actorId);
  const row = interestsOf(db.list('tripInterests'), tripId, actorId);
  if (!shown) {
    if (row?.budget) save(row, withoutBudget(row));
    return;
  }
  const mine = myBudgetOf(row, profileOf(db.list('profiles'), actorId), tripId);
  if (!row || row.visibility === 'private' || !mine) throw new ServiceError('invalid', 'no budget to show');
  save(row, { budget: mine });
}

/**
 * Avant le 31/12, partager ses envies montrait aussi son budget, sans le dire. Ces budgets-là retournent dans la fiche privée ; « Montrer au
 * gang » reste possible. On les reconnaît sans se tromper : un budget montré par CHOIX est toujours aussi dans la fiche. À appeler une fois
 * la synchro passée ; si le trousseau est fermé, ma fiche n'est pas lisible ici, et l'on ne sait rien.
 */
export function takeBackOldBudgets(): void {
  const me = session.get().currentUserId;
  if (!me || syncState.get().keyringLocked) return;
  const kept = profileOf(db.list('profiles'), me)?.tripBudgets ?? {};
  for (const row of db.list('tripInterests', (one) => one.ownerId === me && budgetShared(one) && !Object.hasOwn(kept, one.tripId))) {
    save(row, withoutBudget(row));
  }
}

/** Ajoute ou retire un thème. */
export async function toggleMyTheme(tripId: ID, theme: InterestTheme, actorId: ID): Promise<TripInterests> {
  const row = ensureOwnRow(tripId, actorId);
  const next = row.themes.includes(theme) ? row.themes.filter((item) => item !== theme) : [...row.themes, theme];
  return save(row, { themes: normalizeThemes(next) });
}

/** Un lieu à mettre dans une liste d'envies. Son genre suit quand on le connaît. */
export type WishedPlace = Pick<Place, 'id' | 'name' | 'latitude' | 'longitude'> & Partial<Pick<Place, 'kind'>>;

function wishFrom(place: WishedPlace): WishPlace {
  if (!place.id || !place.name.trim()) throw new ServiceError('invalid', 'place');
  if (!isValidLatitude(place.latitude) || !isValidLongitude(place.longitude)) {
    throw new ServiceError('invalid', 'latitude/longitude');
  }
  return {
    placeId: place.id,
    name: place.name.trim(),
    latitude: roundCoordinate(place.latitude),
    longitude: roundCoordinate(place.longitude),
    addedAt: new Date().toISOString(),
    ...(place.kind ? { kind: place.kind } : null),
  };
}

/** Incontournables encore disponibles pour cette personne dans ce voyage (un par jour de voyage). */
function mustsLeftFor(row: TripInterests, exceptPlaceId?: string): number {
  const trip = db.get('trips', row.tripId);
  if (!trip) throw new ServiceError('not-found', `trips/${row.tripId}`);
  return mustsLeft(row.wishes.filter((wish) => wish.placeId !== exceptPlaceId), tripDurationDays(trip.startDate, trip.endDate));
}

/**
 * Ajoute un lieu à ses envies. `must: true` en fait un INCONTOURNABLE : un par jour de voyage au plus
 * (`invalid` « no must left » au-delà). Un lieu déjà dans ses envies change simplement de niveau ; un lieu
 * rangé dans « Pourquoi pas » en sort.
 */
export async function addWish(
  tripId: ID,
  place: WishedPlace,
  actorId: ID,
  options: { must?: boolean } = {},
): Promise<TripInterests> {
  const wish = wishFrom(place);
  const must = options.must === true;
  const row = ensureOwnRow(tripId, actorId);
  if (must && mustsLeftFor(row, place.id) <= 0) throw new ServiceError('invalid', 'no must left');
  const maybes = (row.maybes ?? []).filter((item) => item.placeId !== place.id);
  const existing = row.wishes.find((item) => item.placeId === place.id);
  if (existing) {
    if (!!existing.must === must && maybes.length === (row.maybes ?? []).length) return row;
    const { must: _old, ...plain } = existing;
    return save(row, { maybes, wishes: row.wishes.map((item) => (item.placeId === place.id ? (must ? { ...plain, must: true } : plain) : item)) });
  }
  if (row.wishes.length >= MAX_WISHES) throw new ServiceError('invalid', 'too many wishes');
  return save(row, { maybes, wishes: [...row.wishes, must ? { ...wish, must: true } : wish] });
}

/** Fait d'un lieu de SES envies un incontournable, ou l'inverse. `invalid` « no must left » si la limite est atteinte. */
export async function setWishMust(tripId: ID, placeId: string, must: boolean, actorId: ID): Promise<TripInterests> {
  const row = ensureOwnRow(tripId, actorId);
  const wish = row.wishes.find((item) => item.placeId === placeId);
  if (!wish) throw new ServiceError('not-found', `wish/${placeId}`);
  return addWish(tripId, { ...wish, id: wish.placeId }, actorId, { must });
}

/** Retire un lieu de ses envies. */
export async function removeWish(tripId: ID, placeId: string, actorId: ID): Promise<TripInterests> {
  const row = ensureOwnRow(tripId, actorId);
  return save(row, { wishes: row.wishes.filter((wish) => wish.placeId !== placeId) });
}

/**
 * « Pourquoi pas » : je ne l'aurais pas choisi, mais je veux bien le faire pour le groupe. Ce n'est pas une
 * envie : le lieu sort de mes envies s'il y était. Même partage que mes goûts.
 */
export async function addMaybe(
  tripId: ID,
  place: WishedPlace,
  actorId: ID,
): Promise<TripInterests> {
  const maybe = wishFrom(place);
  const row = ensureOwnRow(tripId, actorId);
  const current = row.maybes ?? [];
  const wishes = row.wishes.filter((wish) => wish.placeId !== place.id);
  if (current.some((item) => item.placeId === place.id)) {
    return wishes.length === row.wishes.length ? row : save(row, { wishes });
  }
  // Au-delà de la limite, les plus anciens « pourquoi pas » laissent la place.
  return save(row, { wishes, maybes: [...current, maybe].slice(-MAX_MAYBES) });
}

/** Retire un lieu de ses « Pourquoi pas ». */
export async function removeMaybe(tripId: ID, placeId: string, actorId: ID): Promise<TripInterests> {
  const row = ensureOwnRow(tripId, actorId);
  return save(row, { maybes: (row.maybes ?? []).filter((item) => item.placeId !== placeId) });
}

/**
 * Ajoute des envies écrites en vrac (une par ligne) à SA liste. Les doublons (même envie déjà dans sa
 * liste) sont ignorés. Renvoie le nombre d'envies ajoutées. `invalid` si le texte est vide ou si la
 * liste dépasse `MAX_IDEAS`.
 */
export async function addIdeas(tripId: ID, text: string, actorId: ID): Promise<number> {
  const titles = parseIdeas(text);
  if (titles.length === 0) throw new ServiceError('invalid', 'ideas');
  const row = ensureOwnRow(tripId, actorId);
  const current = row.ideas ?? [];
  const known = new Set(current.map((idea) => idea.key));
  const now = new Date().toISOString();
  const added = titles.map((title) => makeIdea(title, now)).filter((idea) => !known.has(idea.key));
  if (current.length + added.length > MAX_IDEAS) throw new ServiceError('invalid', 'too many ideas');
  if (added.length > 0) save(row, { ideas: [...current, ...added] });
  return added.length;
}

/** « Moi aussi » : copie dans SA liste l'envie d'un autre (même clé), sans effet si elle y est déjà. */
export async function joinIdea(tripId: ID, idea: Pick<WishIdea, 'title' | 'outdoor'>, actorId: ID): Promise<void> {
  const row = ensureOwnRow(tripId, actorId);
  const current = row.ideas ?? [];
  const copy = { ...makeIdea(idea.title, new Date().toISOString()), outdoor: idea.outdoor };
  if (!copy.key || current.some((item) => item.key === copy.key)) return;
  if (current.length >= MAX_IDEAS) throw new ServiceError('invalid', 'too many ideas');
  save(row, { ideas: [...current, copy] });
}

/** Retire une envie de SA liste (les autres gardent la leur). */
export async function removeIdea(tripId: ID, key: string, actorId: ID): Promise<void> {
  const row = ensureOwnRow(tripId, actorId);
  save(row, { ideas: (row.ideas ?? []).filter((idea) => idea.key !== key) });
}

/** Corrige « dehors / à l'abri » d'une envie de SA liste. */
export async function setIdeaOutdoor(tripId: ID, key: string, outdoor: boolean | null, actorId: ID): Promise<void> {
  const row = ensureOwnRow(tripId, actorId);
  const ideas = row.ideas ?? [];
  if (!ideas.some((idea) => idea.key === key)) throw new ServiceError('not-found', `idea/${key}`);
  save(row, { ideas: ideas.map((idea) => (idea.key === key ? { ...idea, outdoor } : idea)) });
}

/**
 * Partage (ou repasse en privé) SES goûts et envies, jamais son budget. Seul le propriétaire de la ligne peut le faire :
 * la ligne visée est toujours celle de la personne qui agit.
 */
export async function setMyInterestsShare(tripId: ID, share: ShareSettings, actorId: ID): Promise<TripInterests> {
  const trip = requireTripMember(tripId, actorId);
  const row = ensureOwnRow(tripId, actorId);
  const next = normalizeShare(share, actorId, trip);
  return save(row, { ...next, ...(row.visibility === 'private' || next.visibility === 'private' ? withoutBudget(row) : null) });
}

/** Change le partage d'une ligne précise : refusé si elle n'est pas à la personne qui agit. */
export async function setInterestsShare(rowId: ID, share: ShareSettings, actorId: ID): Promise<TripInterests> {
  const row = db.get('tripInterests', rowId);
  if (!row) throw new ServiceError('not-found', `tripInterests/${rowId}`);
  if (row.ownerId !== actorId) throw new ServiceError('forbidden', 'owner only');
  return setMyInterestsShare(row.tripId, share, actorId);
}

export interface AddToProgramInput {
  startsAt: ISODateTime;
  /** Durée en minutes (15 min à 12 h). */
  durationMin: number;
  /** Privé par défaut. */
  share?: ShareSettings;
}

/**
 * Ajoute un lieu au programme : crée un événement « activité » avec son point GPS, à l'heure choisie,
 * dans le fuseau du voyage. Privé par défaut ; il apparaît ensuite dans le planning et l'itinéraire.
 */
export async function addPlaceToProgram(
  tripId: ID,
  place: Pick<Place, 'name' | 'latitude' | 'longitude' | 'address' | 'description'>,
  input: AddToProgramInput,
  actorId: ID,
): Promise<PlanEvent> {
  const trip = requireTripMember(tripId, actorId);
  const start = Date.parse(input.startsAt);
  if (Number.isNaN(start)) throw new ServiceError('invalid', 'startsAt');
  const duration = Math.round(input.durationMin);
  if (!Number.isFinite(duration) || duration < 15 || duration > 12 * 60) throw new ServiceError('invalid', 'durationMin');
  return createPlanEvent(
    tripId,
    {
      type: 'activity',
      title: place.name,
      startsAt: new Date(start).toISOString(),
      startTimezone: trip.timezone,
      endsAt: new Date(start + duration * 60_000).toISOString(),
      endTimezone: trip.timezone,
      location: place.address ? `${place.name}, ${place.address}` : place.name,
      notes: place.description,
      latitude: place.latitude,
      longitude: place.longitude,
      share: input.share ?? PRIVATE,
    },
    actorId,
  );
}

/** Nombre maximal de lieux passés gardés par voyage et par personne (les plus anciens s'effacent). */
const MAX_SKIPPED = 300;

/** « Ça vous tente ? » : passer un lieu. Gardé sur ce téléphone seulement (jamais envoyé au groupe). */
export async function skipPlace(tripId: ID, placeId: string, actorId: ID): Promise<void> {
  if (!placeId) throw new ServiceError('invalid', 'place');
  requireTripMember(tripId, actorId);
  const key = swipeKey(tripId, actorId);
  const all = session.get().skippedPlacesByKey ?? {};
  const mine = (all[key] ?? []).filter((id) => id !== placeId);
  session.set({ skippedPlacesByKey: { ...all, [key]: [...mine, placeId].slice(-MAX_SKIPPED) } });
}

/** Annule un « Passer » (bouton « Revenir »), ou tous ceux du voyage sans `placeId` (« Revoir les idées passées »). */
export async function unskipPlace(tripId: ID, actorId: ID, placeId?: string): Promise<void> {
  const key = swipeKey(tripId, actorId);
  const all = session.get().skippedPlacesByKey ?? {};
  session.set({ skippedPlacesByKey: { ...all, [key]: placeId ? (all[key] ?? []).filter((id) => id !== placeId) : [] } });
}

/** Rayon par défaut des suggestions (Réglages), en km. Préférence de ce téléphone. */
export async function setDiscoverRadius(km: number): Promise<number> {
  const value = normalizeRadiusKm(km);
  session.set({ discoverRadiusKm: value });
  return value;
}

/**
 * Goûts d'exemple du voyage de démonstration (écrits directement, comme le reste de la démo) :
 * Léa adore visiter (et veut absolument voir le Colisée), Malik veut manger typique, tous deux
 * partagés avec le groupe ; Chloé garde ses envies privées. Le propriétaire du téléphone n'a rien
 * choisi : à lui de jouer.
 */
export function seedDemoInterests(
  tripId: ID,
  people: { lea: ID; malik: ID; chloe: ID },
): void {
  const wish = (placeId: string, name: string, latitude: number, longitude: number): WishPlace => ({
    placeId,
    name,
    latitude,
    longitude,
    addedAt: new Date().toISOString(),
  });
  const rows: Omit<TripInterests, 'id' | 'createdAt' | 'updatedAt'>[] = [
    {
      tripId,
      ownerId: people.lea,
      visibility: 'group',
      sharedWith: [],
      themes: ['monuments', 'museums', 'history', 'viewpoints', 'photo'],
      wishes: [
        wish('rome-colosseum', 'Colisée', 41.8902, 12.4922),
        wish('rome-pantheon', 'Panthéon', 41.8986, 12.4769),
      ],
    },
    {
      tripId,
      ownerId: people.malik,
      visibility: 'group',
      sharedWith: [],
      themes: ['localFood', 'streetFood', 'markets', 'monuments'],
      wishes: [
        wish('rome-roscioli', 'Roscioli Salumeria con cucina', 41.8941, 12.473),
        wish('rome-testaccio-market', 'Marché de Testaccio', 41.8768, 12.4761),
      ],
    },
    {
      tripId,
      ownerId: people.chloe,
      visibility: 'private',
      sharedWith: [],
      themes: ['art', 'shopping', 'cafes'],
      wishes: [wish('rome-borghese-gallery', 'Galerie Borghèse', 41.9142, 12.4921)],
    },
  ];
  for (const row of rows) {
    if (interestsOf(db.list('tripInterests'), tripId, row.ownerId)) continue;
    db.insert('tripInterests', { ...newEntity(), ...row });
  }
}
