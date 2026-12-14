/**
 * Catalogue Escale des lieux à découvrir : Rome (très complet) et quelques grandes villes.
 * Pour toute autre ville, l'écran « Découvrir » complète avec OpenStreetMap (src/services/discoverOsm.ts).
 */
import { matchCity, type CatalogCity, type Place } from '@/domain/places';

import {
  AMSTERDAM_CITY,
  AMSTERDAM_PLACES,
  BARCELONA_CITY,
  BARCELONA_PLACES,
  LISBON_CITY,
  LISBON_PLACES,
  LONDON_CITY,
  LONDON_PLACES,
  NEW_YORK_CITY,
  NEW_YORK_PLACES,
  PARIS_CITY,
  PARIS_PLACES,
} from './cities';
import { ROME_CITY, ROME_PLACES } from './rome';

export const CATALOG_CITIES: readonly CatalogCity[] = [
  ROME_CITY,
  PARIS_CITY,
  BARCELONA_CITY,
  LISBON_CITY,
  LONDON_CITY,
  AMSTERDAM_CITY,
  NEW_YORK_CITY,
];

const PLACES_BY_CITY: Record<string, readonly Place[]> = {
  [ROME_CITY.key]: ROME_PLACES,
  [PARIS_CITY.key]: PARIS_PLACES,
  [BARCELONA_CITY.key]: BARCELONA_PLACES,
  [LISBON_CITY.key]: LISBON_PLACES,
  [LONDON_CITY.key]: LONDON_PLACES,
  [AMSTERDAM_CITY.key]: AMSTERDAM_PLACES,
  [NEW_YORK_CITY.key]: NEW_YORK_PLACES,
};

/** Tous les lieux du catalogue, toutes villes confondues. */
export const ALL_CATALOG_PLACES: readonly Place[] = Object.values(PLACES_BY_CITY).flat();

/** Lieux du catalogue d'une ville (liste vide si la ville n'y est pas). */
export function catalogPlacesOf(cityKey: string | null | undefined): readonly Place[] {
  return cityKey ? (PLACES_BY_CITY[cityKey] ?? []) : [];
}

/** Ville du catalogue qui correspond à la destination du voyage (« Rome, Italie » → Rome). */
export function catalogCityFor(destination: string): CatalogCity | null {
  return matchCity(destination, CATALOG_CITIES);
}

/** Un lieu du catalogue par son identifiant. */
export function catalogPlace(id: string): Place | undefined {
  return ALL_CATALOG_PLACES.find((place) => place.id === id);
}
