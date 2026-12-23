import { useEffect, useState } from 'react';

import type { PlacePhoto } from '@/domain/placePhotos';
import type { Place } from '@/domain/places';
import { knownPlacePhoto, loadPlacePhoto } from '@/services/placePhotos';

const NO_PLACE: Pick<Place, 'id' | 'source' | 'wikidata' | 'commonsFile'> = { id: '', source: 'catalog' };

/**
 * Photo d'un lieu (Wikimedia Commons), ou `null` tant qu'il n'y en a pas : l'écran garde alors
 * l'icône du type de lieu. Ce que le téléphone sait déjà s'affiche tout de suite.
 */
export function usePlacePhoto(place: Pick<Place, 'id' | 'source' | 'wikidata' | 'commonsFile'> | null): PlacePhoto | null {
  const { id, source, wikidata, commonsFile } = place ?? NO_PLACE;
  const known = place ? knownPlacePhoto({ id, source, wikidata, commonsFile }) : null;
  // Réponse arrivée du réseau, rangée avec la clé du lieu demandé (un autre lieu ne la reprend pas).
  const [loaded, setLoaded] = useState<{ key: string; photo: PlacePhoto | null } | null>(null);
  const needsLoad = known === undefined;
  useEffect(() => {
    if (!needsLoad) return;
    let alive = true;
    void loadPlacePhoto({ id, source, wikidata, commonsFile }).then((photo) => {
      if (alive) setLoaded({ key: id, photo });
    });
    return () => {
      alive = false;
    };
  }, [needsLoad, id, source, wikidata, commonsFile]);
  if (known !== undefined) return known;
  return loaded?.key === id ? loaded.photo : null;
}
