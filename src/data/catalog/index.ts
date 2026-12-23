/**
 * Catalogue des lieux à découvrir : Rome (très complet) et quelques grandes villes écrites à la main,
 * plus les destinations du « top 100 » d'Europe GÉNÉRÉES depuis Wikidata et Wikipédia (generated.ts,
 * docs/destinations/). Une ville peut avoir les deux : les lieux écrits à la main passent d'abord.
 * Pour toute autre ville, l'écran « Découvrir » complète avec OpenStreetMap (src/services/discoverOsm.ts).
 */
import { matchCity, type CatalogCity, type Place } from '@/domain/places';
import { FAR_PARKS } from './farParks';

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
import { GENERATED_CITIES } from './generated';
import { ROME_CITY, ROME_PLACES } from './rome';

const HAND_WRITTEN_CITIES: readonly CatalogCity[] = [
  ROME_CITY,
  PARIS_CITY,
  BARCELONA_CITY,
  LISBON_CITY,
  LONDON_CITY,
  AMSTERDAM_CITY,
  NEW_YORK_CITY,
];

const HAND_WRITTEN_PLACES: Record<string, readonly Place[]> = {
  [ROME_CITY.key]: ROME_PLACES,
  [PARIS_CITY.key]: PARIS_PLACES,
  [BARCELONA_CITY.key]: BARCELONA_PLACES,
  [LISBON_CITY.key]: LISBON_PLACES,
  [LONDON_CITY.key]: LONDON_PLACES,
  [AMSTERDAM_CITY.key]: AMSTERDAM_PLACES,
  [NEW_YORK_CITY.key]: NEW_YORK_PLACES,
};

/** Villes du catalogue : celles écrites à la main, puis les destinations générées qui n'y sont pas déjà. */
export const CATALOG_CITIES: readonly CatalogCity[] = [
  ...HAND_WRITTEN_CITIES,
  ...GENERATED_CITIES.map((entry) => entry.city).filter((city) => !(city.key in HAND_WRITTEN_PLACES)),
];

const PLACES_BY_CITY: Record<string, readonly Place[]> = Object.fromEntries(
  CATALOG_CITIES.map((city) => [
    city.key,
    [...(HAND_WRITTEN_PLACES[city.key] ?? []), ...(GENERATED_CITIES.find((entry) => entry.city.key === city.key)?.places ?? [])],
  ]),
);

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

/** Un lieu du catalogue par son identifiant (grands parcs « à une journée » compris). */
export function catalogPlace(id: string): Place | undefined {
  return ALL_CATALOG_PLACES.find((place) => place.id === id) ?? FAR_PARKS.find((place) => place.id === id);
}

export { FAR_PARKS } from './farParks';
