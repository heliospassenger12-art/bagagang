import { useEffect, useMemo, useState } from 'react';

import { ALL_CATALOG_PLACES } from '@/data/catalog';
import { skiResorts } from '@/data/ski';
import { placeOfEvent } from '@/domain/eventPlace';
import type { Place } from '@/domain/places';
import { resortAt } from '@/domain/resortStay';
import type { PlanEvent } from '@/domain/types';
import { PlaceLinkButtons } from '@/features/discover/PlaceLinkButtons';
import { findOnSite } from '@/services/placeLinks';

/**
 * Étape ajoutée depuis un lieu : son site, comme sur la fiche du lieu. L'étape ne garde ni lien ni identifiant : on retrouve le lieu au
 * même endroit ET au même nom. Rien pour une étape écrite à la main : on n'y ajoute pas de recherche.
 */
export function EventPlaceLinks({ event, city }: { event: PlanEvent; city: string }) {
  const { type, title, location, latitude, longitude } = event;
  const known = useMemo(() => placeOfEvent({ type, title, location, latitude, longitude }, ALL_CATALOG_PLACES), [type, title, location, latitude, longitude]);
  const [found, setFound] = useState<{ key: string; place: Place | null } | null>(null);
  // « Musée, 3 rue du Lac » : l'adresse d'une étape créée depuis un lieu commence par son nom.
  const fromPlace = title !== '' && (location === title || location.startsWith(`${title}, `));
  const key = `${title}|${latitude}|${longitude}`;
  const resort = useMemo(() => (typeof latitude === 'number' && typeof longitude === 'number' ? resortAt({ latitude, longitude }, skiResorts()) : null), [latitude, longitude]);

  useEffect(() => {
    if (known || !fromPlace || typeof latitude !== 'number' || typeof longitude !== 'number') return;
    let alive = true;
    void findOnSite({ latitude, longitude }, (places) => placeOfEvent({ type, title, location, latitude, longitude }, places), true).then(
      (place) => alive && setFound({ key, place }),
      () => alive && setFound({ key, place: null }),
    );
    return () => {
      alive = false;
    };
  }, [known, fromPlace, key, type, title, location, latitude, longitude]);

  const place = known ?? (found?.key === key ? found.place : null);
  if (place) return <PlaceLinkButtons place={place} city={city} resort={resort} />;
  // Lieu introuvable dans nos fichiers (idée d'un top, lieu fermé depuis) : une recherche, qui dit que c'en est une.
  return fromPlace && found?.key === key ? <PlaceLinkButtons place={{ id: 'event', name: title, address: '' }} city={city} /> : null;
}
