import { useMemo } from 'react';

import { FAMILY_OF_KIND, type PlaceFamily } from '@/domain/globe';
import type { Place } from '@/domain/places';
import { EarthCard } from '@/features/earth/EarthCard';
import { placePin } from '@/features/earth/placePin';
import { t } from '@/i18n';

/** Un parc ou une plage se voient de plus haut qu'un monument. */
const ZOOM: Partial<Record<PlaceFamily, number>> = { nature: 13.6, water: 14.6, fun: 15.2 };
const STREET_ZOOM = 16;

/**
 * Où se trouve le lieu : la Terre en 3D, penchée juste au-dessus de lui. Elle se charge en descendant dans la page.
 * Sans 3D, rien : l'adresse et « Itinéraire » disent déjà où c'est.
 */
export function PlaceMap({ place }: { place: Place }) {
  const { latitude, longitude, kind } = place;
  const pins = useMemo(() => [placePin(place, 1)], [place]);
  const initial = useMemo(() => ({ lon: longitude, lat: latitude, zoom: ZOOM[FAMILY_OF_KIND[kind]] ?? STREET_ZOOM, pitch: 56 }), [latitude, longitude, kind]);
  return <EarthCard lazy shared height={210} initial={initial} pins={pins} fallback={null} accessibilityLabel={t('discover.place.mapA11y', { name: place.name })} testID="place-map" />;
}
