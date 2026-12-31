/**
 * Accès en fauteuil roulant (PMR). Logique PURE, testée dans access.test.ts.
 *
 * On ne montre que ce qui est ÉCRIT : l'étiquette `wheelchair` d'OpenStreetMap, et en France la base publique Acceslibre. Rien
 * n'est déduit du genre d'un lieu : ni « ce musée est sûrement accessible », ni « cette activité n'est pas pour vous ». Absent :
 * on ne sait pas, et l'écran conseille de demander au lieu.
 */
import type { Place, RankedPlace } from './places';

/** Accessible ; en partie (une petite marche, une rampe à demander, une partie du lieu) ; non accessible. */
export const ACCESS_LEVELS = ['yes', 'limited', 'no'] as const;
export type Access = (typeof ACCESS_LEVELS)[number];

export const isAccess = (value: unknown): value is Access => typeof value === 'string' && (ACCESS_LEVELS as readonly string[]).includes(value);

type Tags = Readonly<Record<string, string | undefined>>;
type PlaceAccess = Pick<Place, 'wheelchair' | 'adaptedToilets'>;

/** Ce qu'OpenStreetMap écrit d'un lieu. */
export function accessOf(tags: Tags): PlaceAccess {
  const written = tags.wheelchair === 'designated' ? 'yes' : tags.wheelchair;
  return {
    ...(isAccess(written) ? { wheelchair: written } : {}),
    ...(['yes', 'designated'].includes(tags['toilets:wheelchair'] ?? '') ? { adaptedToilets: true } : {}),
  };
}

/** En une lettre dans les listes prêtes, avec les autres faits d'un lieu (`tripCatalog.ts`) : des CAPITALES, les minuscules sont prises. */
const CODES: Readonly<Record<Access, string>> = { yes: 'A', limited: 'P', no: 'N' };
const TOILETS = 'T';

export const encodeAccess = ({ wheelchair, adaptedToilets }: PlaceAccess): string => `${wheelchair ? CODES[wheelchair] : ''}${adaptedToilets ? TOILETS : ''}`;

export function decodeAccess(facts: string): PlaceAccess {
  const wheelchair = ACCESS_LEVELS.find((level) => facts.includes(CODES[level]));
  return { ...(wheelchair ? { wheelchair } : {}), ...(facts.includes(TOILETS) ? { adaptedToilets: true } : {}) };
}

/** Quelqu'un du gang est à mobilité réduite : les lieux accessibles d'abord, ceux qui se disent inaccessibles en dernier ; l'ordre ne bouge pas à l'intérieur. */
export function accessibleFirst<T>(list: readonly T[], placeOf: (one: T) => Pick<Place, 'wheelchair'>): T[] {
  const rank = (one: T) => (placeOf(one).wheelchair === 'yes' ? 0 : placeOf(one).wheelchair === 'no' ? 2 : 1);
  return [0, 1, 2].flatMap((wanted) => list.filter((one) => rank(one) === wanted));
}

export const rankedByAccess = (list: readonly RankedPlace[]): RankedPlace[] => accessibleFirst(list, ({ place }) => place);

/** On ne PROPOSE pas ce qui se dit inaccessible ; il reste dans les listes, avec sa mention. */
export const canPropose = (place: Pick<Place, 'wheelchair'>): boolean => place.wheelchair !== 'no';

/** La mention d'un lieu : ce qui est écrit, ou « à vérifier ». */
export type AccessNote = Access | 'unknown';
export const accessNote = (place: Pick<Place, 'wheelchair'>): AccessNote => place.wheelchair ?? 'unknown';
