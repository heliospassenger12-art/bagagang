import type { Href } from 'expo-router';
import { useMemo } from 'react';

import { countryNamed } from '@/data/destinations';
import { INSPIRATION } from '@/data/inspirationThemes';
import type { Idea } from '@/domain/ideas';
import { tripDestinationFor } from '@/domain/inspiration';
import { isGoodSurprise, worldOf, type Landing, type World } from '@/domain/landing';
import { decodeCommonsPhoto } from '@/domain/placePhotos';
import { useCountryIdeas, useZoneIdeas } from '@/services/ideas';

import { ideaWhere, placeKind } from './ideaDisplay';
import { cityPath, newTripPath } from './ideaPaths';

/** Où l'avion a le droit d'aller. */
export const REACHES = ['FR', 'EU', 'world'] as const;
export type Reach = (typeof REACHES)[number];

/** Une destination surprise, et ce qu'on peut en faire. */
export interface Surprise extends Landing {
  /** Code du pays, pour son drapeau ; vide : inconnu. */
  country: string;
  trip: Href;
  /** Un lieu a sa fiche ; une destination a sa page « Que faire à… ». */
  more: Idea | Href | null;
}

const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** Les cent destinations de « Où partir ? » : dans l'app, donc là même sans réseau. */
const CHOSEN: readonly Surprise[] = INSPIRATION.flatMap((theme) =>
  theme.destinations.flatMap((one): Surprise[] => {
    if (!one.photo) return [];
    const country = countryNamed(one.country) ?? '';
    return [
      {
        id: one.id,
        name: one.name,
        land: one.country,
        line: one.pitch,
        photo: one.photo,
        world: theme.key as World,
        country,
        trip: `/trip/new?destination=${encodeURIComponent(tripDestinationFor([one]))}` as Href,
        more: one.point && country ? cityPath({ name: one.name, country, region: '', point: one.point }) : null,
      },
    ];
  }),
);

function surprisesOf(ideas: readonly Idea[]): Surprise[] {
  return ideas.flatMap((idea): Surprise[] => {
    const photo = decodeCommonsPhoto(idea.photo);
    if (!photo || !isGoodSurprise(idea.place, idea.country, photo.author)) return [];
    const { place, country, town } = idea;
    return [{ id: place.id, name: place.name, land: ideaWhere(idea), line: place.odd ? `${capital(place.odd)}.` : placeKind(place), photo, world: worldOf(place), country, trip: newTripPath(town, country), more: idea }];
  });
}

/**
 * Tout ce que l'avion peut trouver. L'Europe : les destinations choisies une à une, avec leur phrase (un lieu « connu » peut être un
 * col d'autoroute). La France et le monde : les lieux les plus connus. Page du monde pas arrivée : il vole au-dessus de l'Europe.
 */
export function useLandings(reach: Reach): readonly Surprise[] {
  const world = useZoneIdeas(null).data;
  const france = useCountryIdeas('FR').data;
  return useMemo(() => {
    if (reach === 'EU') return CHOSEN;
    const page = reach === 'FR' ? france : world;
    const found = page ? surprisesOf([...page.sights, ...page.odd]) : [];
    if (reach === 'FR') return [...CHOSEN.filter(({ country }) => country === 'FR'), ...found];
    return found.length > 0 ? found : CHOSEN;
  }, [reach, world, france]);
}
