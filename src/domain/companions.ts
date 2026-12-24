/**
 * « Qui vient ? » : combien d'adultes, d'enfants (bébé, enfant, adolescent) et d'animaux. Logique PURE, testée dans
 * companions.test.ts.
 *
 * C'est une simple indication donnée par la personne, gardée SUR SON TÉLÉPHONE (jamais synchronisée :
 * aucune colonne en base). Elle sert à compter le gang, à proposer la valise de chacun avec les bonnes quantités, à mettre en avant les idées correspondantes dans Explorer et à montrer vétérinaires et animaleries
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

/** Enfants : trois tranches, chacune avec son âge MAXIMUM écrit à l'écran (`KID_MAX_AGE`). */
export const KIDS = ['baby', 'child', 'teen'] as const;
export type Kid = (typeof KIDS)[number];
/** Repères de rédaction, pour choisir la bonne valise ; aucune règle de transporteur ne s'y rattache. */
export const KID_MAX_AGE: Readonly<Record<Kid, number>> = { baby: 2, child: 11, teen: 17 };

/** Animaux : cinq courants, et « autre » (son nom s'écrit ; sa valise est vide). */
export const PETS = ['dog', 'cat', 'rabbit', 'rodent', 'bird', 'other'] as const;
export type Pet = (typeof PETS)[number];

export const COMPANIONS = ['adult', ...KIDS, ...PETS] as const;
export type Companion = (typeof COMPANIONS)[number];

/** Au plus neuf de chaque : au-delà, ce n'est plus une valise. Les adultes, eux, peuvent partir en grand groupe. */
export const MAX_COMPANIONS = 9;
export const MAX_ADULTS = 50;
export const MAX_PET_NAME = 24;

export function maxOf(companion: Companion): number {
  return companion === 'adult' ? MAX_ADULTS : MAX_COMPANIONS;
}

/**
 * Combien de chacun ; 0 = pas concerné. `adult` compte la personne elle-même ; 0 = pas encore dit (voir `partyOf`).
 * `otherName` : l'animal « autre », tel qu'écrit. `unknownPet` : « Animal » coché dans une ancienne version, qui ne
 * demandait pas lequel : on ne devine pas, choisir un animal l'efface.
 */
export type CompanionCounts = Record<Companion, number> & { unknownPet?: true; otherName?: string };

export const NO_COMPANIONS: CompanionCounts = { adult: 0, baby: 0, child: 0, teen: 0, dog: 0, cat: 0, rabbit: 0, rodent: 0, bird: 0, other: 0 };

export function isCompanion(value: unknown): value is Companion {
  return typeof value === 'string' && (COMPANIONS as readonly string[]).includes(value);
}

const isPet = (companion: Companion): companion is Pet => (PETS as readonly string[]).includes(companion);
const petCount = (counts: CompanionCounts) => PETS.reduce((sum, pet) => sum + counts[pet], 0);
const kidCount = (counts: CompanionCounts) => KIDS.reduce((sum, kid) => sum + counts[kid], 0);

function cleanCount(companion: Companion, value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(maxOf(companion), Math.floor(value))) : 0;
}

export function cleanPetName(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, MAX_PET_NAME) : '';
}

/** Remet au propre ce qui est rangé sur le téléphone ; l'ancienne liste de cases cochées (« bébé », « enfant ») devient « 1 ». */
export function normalizeCompanions(value: unknown): CompanionCounts {
  const counts: CompanionCounts = { ...NO_COMPANIONS };
  if (Array.isArray(value)) {
    for (const one of value) if (isCompanion(one)) counts[one] = 1;
    if (value.includes('pet')) counts.unknownPet = true;
  } else if (value && typeof value === 'object') {
    const stored = value as Record<string, unknown>;
    for (const one of COMPANIONS) counts[one] = cleanCount(one, stored[one]);
    if (stored.unknownPet === true) counts.unknownPet = true;
    const name = cleanPetName(stored.otherName);
    if (name && counts.other > 0) counts.otherName = name;
  }
  if (petCount(counts) > 0) delete counts.unknownPet;
  return counts;
}

/** Règle un nombre. Toucher à un animal répond à la question de l'ancien « animal » ; plus d'« autre » : son nom s'efface. */
export function withCompanionCount(current: CompanionCounts, companion: Companion, count: number): CompanionCounts {
  const next: CompanionCounts = { ...current, [companion]: cleanCount(companion, count) };
  if (isPet(companion)) delete next.unknownPet;
  if (next.other === 0) delete next.otherName;
  return next;
}

export function hasPet(counts: CompanionCounts): boolean {
  return petCount(counts) > 0 || counts.unknownPet === true;
}

/** Quelque chose à garder ? (sinon la clé disparaît du téléphone). */
export function hasCompanions(counts: CompanionCounts): boolean {
  return counts.adult + kidCount(counts) > 0 || hasPet(counts);
}

export interface Party {
  adults: number;
  /** Bébés, enfants, adolescents. */
  kids: number;
  /** Tout le monde, soi compris (jamais les animaux). */
  total: number;
  /** Ceux qui pèsent dans le budget : tout le monde sauf les bébés. */
  spenders: number;
  /** En dessous, on contredirait les personnes déjà dans le voyage. */
  minAdults: number;
}

/**
 * Combien on est. `known` : participants et personnes prévues, déjà nommés (`tripHeadcount`). Le nombre dit et les
 * personnes connues parlent des MÊMES gens : on prend le plus grand, on n'additionne jamais les deux. Un adolescent
 * peut avoir rejoint avec son compte : il n'est pas compté deux fois.
 */
export function partyOf(counts: CompanionCounts, known: number): Party {
  const kids = kidCount(counts);
  const minAdults = Math.max(1, known - kids);
  const adults = Math.max(minAdults, counts.adult || known);
  const total = adults + kids;
  return { adults, kids, total, spenders: Math.max(known, total - counts.baby), minAdults };
}

/** Fin de la préparation : reste-t-il des adultes à inviter ? (`joined` : ceux qui sont déjà dans le voyage). */
export function hasGuestsToInvite(party: Party, joined: number): boolean {
  return party.total > 1 && joined < party.adults;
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

/** Un animal, mais pas de chien : les parcs à chiens n'ont rien à faire là. */
export function withoutDog(counts: CompanionCounts): boolean {
  return petCount(counts) > 0 && counts.dog === 0;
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
export function matchesCompanion(place: Pick<Place, 'kind' | 'dogs'>, companion: CompanionFilter, options: { withoutDog?: boolean } = {}): boolean {
  if (companion !== 'pet') return COMPANION_KINDS[companion].includes(place.kind);
  if (place.dogs === 'no' || (options.withoutDog && place.kind === 'dogPark')) return false;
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
