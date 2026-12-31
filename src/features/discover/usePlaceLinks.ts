import { useEffect, useState } from 'react';

import { ownLinks } from '@/domain/placeLinks';
import type { Place } from '@/domain/places';
import { loadPlaceLinks, type FoundLinks } from '@/services/placeLinks';

type Linked = Pick<Place, 'id'> & Partial<Pick<Place, 'wikidata' | 'website' | 'menu' | 'brand'>>;

/** Le site et le menu d'un lieu. `ready` : on a fini de chercher (avant, on ne propose pas une recherche web qui disparaîtrait). */
export function usePlaceLinks(place: Linked | null): FoundLinks & { ready: boolean } {
  const [found, setFound] = useState<{ id: string; links: FoundLinks } | null>(null);
  const id = place?.id ?? '';
  const { wikidata, website, menu, brand } = place ?? {};
  useEffect(() => {
    if (!id) return;
    let alive = true;
    loadPlaceLinks({ id, wikidata, website, menu, brand })
      .then((links) => alive && setFound({ id, links }))
      .catch(() => alive && setFound({ id, links: { ...ownLinks({ id, website, menu }), brand: null } }));
    return () => {
      alive = false;
    };
  }, [id, wikidata, website, menu, brand]);
  if (!place) return { site: null, menu: null, brand: null, ready: false };
  return found?.id === id ? { ...found.links, ready: true } : { ...ownLinks(place), brand: null, ready: false };
}
