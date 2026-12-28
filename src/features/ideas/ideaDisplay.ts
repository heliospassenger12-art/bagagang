import type { ImageSourcePropType } from 'react-native';

import type { Idea } from '@/domain/ideas';
import { decodeCommonsPhoto, thumbUrl } from '@/domain/placePhotos';
import type { Place } from '@/domain/places';
import { isTopKind, type Continent } from '@/domain/tops';
import type { Sight } from '@/domain/sights';
import { kindLabel } from '@/features/discover/discoverDisplay';
import { WILD_KINDS } from '@/features/tops/topKinds';
import { t } from '@/i18n';

import { countryLabel } from './ideaPaths';

export const placeKind = (place: Place): string => kindLabel(place.kind, place.topKind, place.name);

/** « Agra · Inde » ; dans la page d'un pays, la ville seule. */
export function ideaWhere({ town, country }: Pick<Idea, 'town' | 'country'>, inCountry = false): string {
  const land = countryLabel(country);
  if (inCountry) return town;
  // « Vatican · État de la Cité du Vatican » : une fois suffit.
  return town && !land.includes(town) ? `${town} · ${land}` : land;
}

/** Photo en petit (250) ou pour une carte (500). */
export function photoSource(photo: Sight['photo'] | null, width: 250 | 500 = 500): ImageSourcePropType | null {
  const found = photo ? decodeCommonsPhoto(photo) : null;
  return found ? { uri: thumbUrl(found, width) } : null;
}

const WILD = new Set<string>(['tree', 'rock', 'nature', 'mine', 'ghosttown']);
/** Ce que l'app ne sait pas de ce genre de lieu. */
export function placeWarning({ topKind }: Place): string {
  const wild = topKind !== undefined && (WILD.has(topKind) || (isTopKind(topKind) && WILD_KINDS.has(topKind)));
  return t(wild ? 'tops.infoWild' : 'tops.infoVisit');
}

export const zoneLabel = (zone: Continent | null): string => (zone ? t(`tops.continents.${zone}`) : t('ideas.world'));

/** `around` : la page montre aussi les restos et loisirs du coin (toute la France). */
export const ideaInfo = (around = false): string[] => [t('ideas.info'), t('ideas.infoOdd'), ...(around ? [t('ideas.infoAround')] : []), t('ideas.infoCheck'), t('ideas.infoAdvice'), t('ideas.infoPhotos')];
