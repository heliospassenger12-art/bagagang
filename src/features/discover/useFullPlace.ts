import { useEffect, useState } from 'react';

import type { Place } from '@/domain/places';
import { findOnSite } from '@/services/placeLinks';

/**
 * La fiche complète d'un lieu montré par le gang : ce qui voyage entre téléphones n'a ni site ni numéro (ils pourraient être inventés).
 * On les reprend dans les fichiers du site, chez le lieu du même identifiant.
 */
export function useFullPlace(place: Place | undefined): Place | undefined {
  const [full, setFull] = useState<Place | null>(null);
  const { id, latitude, longitude } = place ?? {};
  useEffect(() => {
    if (!id?.startsWith('osm:') || latitude === undefined || longitude === undefined) return;
    let alive = true;
    findOnSite({ latitude, longitude }, (places) => places.find((one) => one.id === id), true).then(
      (found) => alive && setFull(found),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [id, latitude, longitude]);
  return full && full.id === id ? full : place;
}
