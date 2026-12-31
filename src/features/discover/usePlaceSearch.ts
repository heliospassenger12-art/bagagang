import { useMemo } from 'react';

import { DAILY_GROUPS, type RankedPlace } from '@/domain/places';
import { searchPlacesHere, type SearchAnswer } from '@/domain/explorerSearch';
import { dailyPlaces } from '@/domain/tripCatalog';
import { placeTitle } from '@/features/stay/stayDisplay';
import { t } from '@/i18n';

import { searchWords } from './explore';
import type { Explorer } from './useExplorer';

/**
 * Ce que répond la recherche d'Explorer, la même sur la page et sur la carte : les lieux rangés pour le gang, puis les commerces utiles
 * (pharmacie, boulangerie…) quand les mots en parlent. `null` : rien n'est cherché. Tout se passe sur le téléphone.
 */
export function usePlaceSearch({ everywhere, anchor, stayCatalog: { daily }, data: { placeName } }: Explorer, query: string): SearchAnswer | null {
  const places = useMemo<RankedPlace[]>(
    () => [
      ...everywhere,
      ...DAILY_GROUPS.flatMap((group) => dailyPlaces(daily, group, anchor)).map(({ place, distanceMeters }) => ({
        // OpenStreetMap ne nomme pas toujours une boulangerie : son genre lui sert de nom.
        place: { ...place, name: placeTitle(place) },
        distanceMeters,
        score: 0,
        likedBy: [],
        matchedThemes: [],
        wishedBy: [],
        mustBy: [],
        maybeBy: [],
      })),
    ],
    [everywhere, daily, anchor],
  );
  const words = query.trim();
  return useMemo(() => (words.length > 1 ? searchPlacesHere(places, words, searchWords, placeName ?? '') : null), [places, words, placeName]);
}

/** La phrase qui dit d'où vient la réponse, ou ce qu'elle ne sait pas. Une seule, jamais deux. */
export function searchLine({ ignored, note }: SearchAnswer, noDog: boolean): string | null {
  if (ignored) return t('discover.search.ignored', { words: ignored });
  switch (note) {
    case null:
      return null;
    case 'diet':
      return t('discover.diets.note');
    case 'allergy':
      return `${t('discover.diets.allergy')} ${t('discover.diets.note')}`;
    case 'access':
      return t('discover.screen.accessHint');
    case 'baby':
      return t('discover.screen.withBabyHint');
    case 'child':
      return t('discover.screen.withChildHint');
    case 'pet':
      return t(noDog ? 'discover.screen.withoutDogHint' : 'discover.screen.withPetHint');
    default:
      return t(`discover.search.${note}`);
  }
}
