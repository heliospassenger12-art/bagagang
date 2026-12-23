/**
 * « On voyage avec… » : combien de bébés, d'enfants, de chiens, de chats. Logique PURE, testée dans
 * companions.test.ts.
 *
 * C'est une simple indication donnée par la personne, gardée SUR SON TÉLÉPHONE (jamais synchronisée :
 * aucune colonne en base). Elle sert à proposer les valises « Bébé », « Enfant », « Chien », « Chat »
 * avec les bonnes quantités, à mettre en avant les idées correspondantes dans Explorer et à montrer vétérinaires et animaleries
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

/** Ce qu'on compte. Chien et chat seulement (choix du propriétaire) : leurs listes ne se ressemblent pas. */
export const COMPANIONS = ['baby', 'child', 'dog', 'cat'] as const;
export type Companion = (typeof COMPANIONS)[number];

/** Au plus neuf de chaque : au-delà, ce n'est plus une valise. */
export const MAX_COMPANIONS = 9;

/**
 * Combien de chacun ; 0 = pas concerné. `unknownPet` : « Animal » coché dans une ancienne version, qui ne demandait
 * pas lequel. On ne devine pas : l'écran demande « chien ou chat ? », et la réponse l'efface.
 */
export type CompanionCounts = Record<Companion, number> & { unknownPet?: true };

export const NO_COMPANIONS: CompanionCounts = { baby: 0, child: 0, dog: 0, cat: 0 };

export function isCompanion(value: unknown): value is Companion {
  return typeof value === 'string' && (COMPANIONS as readonly string[]).includes(value);
}

function cleanCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(MAX_COMPANIONS, Math.floor(value))) : 0;
}

/** Remet au propre ce qui est rangé sur le téléphone ; l'ancienne liste de cases cochées (« bébé », « enfant ») devient « 1 ». */
export function normalizeCompanions(value: unknown): CompanionCounts {
  const counts: CompanionCounts = { ...NO_COMPANIONS };
  if (Array.isArray(value)) {
    for (const one of value) if (isCompanion(one)) counts[one] = 1;
    if (value.includes('pet')) counts.unknownPet = true;
  } else if (value && typeof value === 'object') {
    const stored = value as Record<string, unknown>;
    for (const one of COMPANIONS) counts[one] = cleanCount(stored[one]);
    if (stored.unknownPet === true) counts.unknownPet = true;
  }
  if (counts.dog + counts.cat > 0) delete counts.unknownPet;
  return counts;
}

/** Règle un nombre. Toucher à « chien » ou « chat » répond à la question de l'ancien « animal ». */
export function withCompanionCount(current: CompanionCounts, companion: Companion, count: number): CompanionCounts {
  const next: CompanionCounts = { ...current, [companion]: cleanCount(count) };
  if (companion === 'dog' || companion === 'cat') delete next.unknownPet;
  return next;
}

export function hasPet(counts: CompanionCounts): boolean {
  return counts.dog + counts.cat > 0 || counts.unknownPet === true;
}

export function hasCompanions(counts: CompanionCounts): boolean {
  return counts.baby + counts.child > 0 || hasPet(counts);
}

/** Filtres d'Explorer « Avec un bébé / un enfant / un animal ». */
export const COMPANION_FILTERS = ['baby', 'child', 'pet'] as const;
export type CompanionFilter = (typeof COMPANION_FILTERS)[number];

export function isCompanionFilter(value: unknown): value is CompanionFilter {
  return typeof value === 'string' && (COMPANION_FILTERS as readonly string[]).includes(value);
}

export function companionFilters(counts: CompanionCounts): CompanionFilter[] {
  return COMPANION_FILTERS.filter((filter) => (filter === 'pet' ? hasPet(counts) : counts[filter] > 0));
}

/** Voyage avec un chat et sans chien : les parcs à chiens n'ont rien à faire là. */
export function onlyCats(counts: CompanionCounts): boolean {
  return counts.cat > 0 && counts.dog === 0;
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

export const COMPANION_KINDS: Readonly<Record<CompanionFilter, readonly PlaceKind[]>> = {
  baby: BABY_KINDS,
  child: CHILD_KINDS,
  pet: PET_KINDS,
};

/** Le lieu entre-t-il dans les « Idées avec… » ? Jamais un lieu où la carte écrit que les chiens sont interdits. */
export function matchesCompanion(place: Pick<Place, 'kind' | 'dogs'>, companion: CompanionFilter, options: { onlyCats?: boolean } = {}): boolean {
  if (companion !== 'pet') return COMPANION_KINDS[companion].includes(place.kind);
  if (place.dogs === 'no' || (options.onlyCats && place.kind === 'dogPark')) return false;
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
