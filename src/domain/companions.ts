/**
 * « On voyage avec… » : un bébé, un enfant, un animal de compagnie. Logique PURE, testée dans
 * companions.test.ts.
 *
 * C'est une simple indication donnée par la personne, gardée SUR SON TÉLÉPHONE (jamais synchronisée :
 * aucune colonne en base). Elle sert à proposer les valises « Bébé », « Enfant », « Animal de compagnie »,
 * à mettre en avant les idées correspondantes dans Explorer et à montrer vétérinaires et animaleries
 * dans « Sur place ».
 *
 * CHOIX DE RÉDACTION (à relire si on les change) : les listes ci-dessous regroupent des GENRES de lieux
 * où l'on va couramment avec un bébé ou un enfant. Ce n'est pas un label : l'app ne sait rien de l'âge
 * conseillé, de l'accès en poussette ni de l'équipement d'un lieu, et ne l'affirme jamais (libellé
 * « Idées avec un bébé », pas « adapté aux bébés »). Les seuls FAITS affichés sont ceux qu'OpenStreetMap
 * écrit : table à langer (`changing_table=yes`) et chiens (`dog=yes|no|leashed`).
 */
import type { DogRule, Place, PlaceKind } from './places';
import type { ID } from './types';

export const COMPANIONS = ['baby', 'child', 'pet'] as const;
export type Companion = (typeof COMPANIONS)[number];

export function isCompanion(value: unknown): value is Companion {
  return typeof value === 'string' && (COMPANIONS as readonly string[]).includes(value);
}

/** Liste nettoyée : valeurs connues, sans doublon, dans l'ordre bébé, enfant, animal. */
export function normalizeCompanions(value: unknown): Companion[] {
  const wanted = new Set(Array.isArray(value) ? value.filter(isCompanion) : []);
  return COMPANIONS.filter((companion) => wanted.has(companion));
}

/** Coche ou décoche un compagnon de voyage. */
export function withCompanion(current: readonly Companion[], companion: Companion, on: boolean): Companion[] {
  return normalizeCompanions(on ? [...current, companion] : current.filter((one) => one !== companion));
}

/** Clé de rangement : par voyage ET par personne (« Je suis… » ne mélange rien). */
export function companionsKey(tripId: ID, userId: ID): string {
  return `${tripId}:${userId}`;
}

/** Avec un bébé : promenades et lieux calmes ou couverts où l'on reste le temps qu'on veut. */
const BABY_KINDS: readonly PlaceKind[] = ['park', 'playground', 'indoorPlay', 'zoo', 'aquarium'];
/** Avec un enfant : les mêmes, plus les sorties où l'on joue (parcs de loisirs, plage, mini-golf, bowling, patinoire, luge). */
const CHILD_KINDS: readonly PlaceKind[] = [...BABY_KINDS, 'themePark', 'waterPark', 'beach', 'miniGolf', 'bowling', 'iceRink', 'sledRun'];
/** Avec un animal : les parcs à chiens. S'y ajoutent les lieux où la carte écrit que les chiens sont acceptés. */
const PET_KINDS: readonly PlaceKind[] = ['dogPark'];

export const COMPANION_KINDS: Readonly<Record<Companion, readonly PlaceKind[]>> = {
  baby: BABY_KINDS,
  child: CHILD_KINDS,
  pet: PET_KINDS,
};

/** Le lieu entre-t-il dans les « Idées avec… » ? Jamais un lieu où la carte écrit que les chiens sont interdits. */
export function matchesCompanion(place: Pick<Place, 'kind' | 'dogs'>, companion: Companion): boolean {
  if (companion !== 'pet') return COMPANION_KINDS[companion].includes(place.kind);
  if (place.dogs === 'no') return false;
  return PET_KINDS.includes(place.kind) || place.dogs === 'yes' || place.dogs === 'leashed';
}

/**
 * Genres qui n'intéressent QUE ceux qui voyagent avec un enfant ou un animal : une grande ville compte des
 * centaines d'aires de jeux, elles ne doivent pas noyer les autres idées. Montrés seulement sous leur filtre.
 */
const COMPANION_ONLY: readonly PlaceKind[] = ['playground', 'dogPark'];

export function isCompanionOnly(kind: PlaceKind): boolean {
  return COMPANION_ONLY.includes(kind);
}

/** Faits écrits dans OpenStreetMap, à afficher tels quels (jamais une déduction). */
export type PlaceFact = 'changingTable' | 'dogsYes' | 'dogsNo' | 'dogsLeashed';

const DOG_FACT: Readonly<Record<DogRule, PlaceFact>> = { yes: 'dogsYes', no: 'dogsNo', leashed: 'dogsLeashed' };

export function placeFacts(place: Pick<Place, 'changingTable' | 'dogs'>): PlaceFact[] {
  const facts: PlaceFact[] = [];
  if (place.changingTable === true) facts.push('changingTable');
  if (place.dogs && Object.prototype.hasOwnProperty.call(DOG_FACT, place.dogs)) facts.push(DOG_FACT[place.dogs]);
  return facts;
}
