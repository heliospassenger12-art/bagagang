/** Les familles d'Explorer à l'écran : leur nom, leur image, leur icône et leur adresse. */
import type { ImageSourcePropType } from 'react-native';

import { KIND_ART } from '@/data/kindArt';
import { FAMILIES, inFamily, type ExploreKey } from '@/domain/families';
import type { Place } from '@/domain/places';
import type { ID } from '@/domain/types';
import { t, type TKey } from '@/i18n';
import type { IconName, Tone } from '@/ui';

import { kindLabel } from './discoverDisplay';

/** `art` : clé et numéro d'un dessin de `KIND_ART` (dessins d'ambiance, jamais présentés comme un lieu). */
export const FAMILY_LOOKS: Readonly<Record<ExploreKey, { icon: IconName; tone: Tone; art: readonly [string, number] }>> = {
  see: { icon: 'star', tone: 'accent', art: ['monument', 0] },
  eat: { icon: 'restaurant', tone: 'warning', art: ['restaurant', 2] },
  nature: { icon: 'leaf', tone: 'success', art: ['park', 0] },
  fun: { icon: 'balloon', tone: 'primary', art: ['themePark', 0] },
  out: { icon: 'wine', tone: 'accent', art: ['bar', 0] },
  relax: { icon: 'flower', tone: 'success', art: ['spa', 0] },
  shop: { icon: 'bag-handle', tone: 'primary', art: ['shopping', 0] },
  events: { icon: 'musical-notes', tone: 'warning', art: ['opera', 0] },
  snow: { icon: 'snow', tone: 'primary', art: ['skiSchool', 0] },
  gang: { icon: 'people', tone: 'accent', art: ['experience', 0] },
  all: { icon: 'apps', tone: 'primary', art: ['viewpoint', 0] },
  access: { icon: 'accessibility', tone: 'primary', art: ['accessibleTrip', 0] },
  baby: { icon: 'footsteps', tone: 'primary', art: ['indoorPlay', 0] },
  child: { icon: 'rocket', tone: 'success', art: ['playground', 0] },
  pet: { icon: 'paw', tone: 'accent', art: ['dogPark', 0] },
};

export const familyLabel = (key: ExploreKey): string => t(`discover.families.${key}` as TKey);

/** Un dessin d'ambiance de `KIND_ART`. */
export const drawing = (kind: string, index = 0): ImageSourcePropType | null => (KIND_ART[kind]?.[index] ?? KIND_ART[kind]?.[0])?.full ?? null;

export const familyArt = (key: ExploreKey): ImageSourcePropType | null => drawing(...FAMILY_LOOKS[key].art);

/** Une famille ouverte en liste ; `around` : autour de ce lieu-là. */
export function familyPath(tripId: ID, key: ExploreKey, around?: string): string {
  return `/trip/${tripId}/discover/family?f=${key}${around ? `&around=${encodeURIComponent(around)}` : ''}`;
}

/** La même liste, ouverte tout de suite sur la carte. `sport` : les stades et les salles ; `guide` : les guides et les agences. */
export const familyMapPath = (tripId: ID, key: ExploreKey, only: 'all' | 'sport' | 'guide' = 'all'): string => `${familyPath(tripId, key)}&map=${only}`;

/** Les mots où la recherche regarde en plus du nom : le genre et les familles. */
export const searchWords = (place: Place): string =>
  [kindLabel(place.kind, place.topKind, place.name), ...FAMILIES.filter((key) => inFamily(key, place)).map(familyLabel)].join(' ');
