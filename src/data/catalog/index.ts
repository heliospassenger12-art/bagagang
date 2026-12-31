/**
 * Catalogue des lieux à découvrir : Rome (très complet) et quelques grandes villes écrites à la main,
 * plus les destinations du « top 100 » d'Europe GÉNÉRÉES depuis Wikidata et Wikipédia (generated.ts,
 * docs/destinations/). Une ville peut avoir les deux : les lieux écrits à la main passent d'abord.
 * Pour toute autre ville, l'écran « Découvrir » complète avec OpenStreetMap (src/services/discoverOsm.ts).
 */
import { decodeAccess } from '@/domain/access';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { matchCity, type CatalogCity, type Place } from '@/domain/places';
import { mainDestination } from '@/domain/roadTrip';

import { isThatCity, knownDestination } from '../destinations';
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
import { FAR_PARKS as KNOWN_FAR_PARKS } from './farParks';
import { GENERATED_CITIES } from './generated';
import { PLACE_ACCESS } from './placeAccess';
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

/** Avec ce qu'on sait de son accès en fauteuil (`placeAccess.ts`, fabriqué par scripts/stay/acces.mjs). */
const withAccess = (place: Place): Place => (PLACE_ACCESS[place.id] ? { ...place, ...decodeAccess(PLACE_ACCESS[place.id]) } : place);

const PLACES_BY_CITY: Record<string, readonly Place[]> = Object.fromEntries(
  CATALOG_CITIES.map((city) => [
    city.key,
    [...(HAND_WRITTEN_PLACES[city.key] ?? []), ...(GENERATED_CITIES.find((entry) => entry.city.key === city.key)?.places ?? [])].map(withAccess),
  ]),
);

/** Tous les lieux du catalogue, toutes villes confondues. */
export const ALL_CATALOG_PLACES: readonly Place[] = Object.values(PLACES_BY_CITY).flat();

/** Lieux du catalogue d'une ville (liste vide si la ville n'y est pas). */
export function catalogPlacesOf(cityKey: string | null | undefined): readonly Place[] {
  return cityKey ? (PLACES_BY_CITY[cityKey] ?? []) : [];
}

/** De vraies villes que le relevé range sous leur région (« Lagos » sous l'Algarve, centrée sur Faro) : elles ont leur propre point. */
const OTHER_TOWNS = new Set(
  'lagos|albufeira|heraklion|la canee|chania|funchal|sorrente|sorrento|cagliari|olbia|alghero|las palmas'.split('|'),
);
const NAMED_CITIES = CATALOG_CITIES.map((city) => ({ ...city, city, aliases: city.aliases.filter((alias) => !OTHER_TOWNS.has(alias)) }));
/** Celle dont un mot du texte est le nom : « Week-end à Lisboa ». */
const cited = (text: string) => matchCity(text, NAMED_CITIES) as (typeof NAMED_CITIES)[number] | null;

/**
 * Ville du catalogue qui correspond à la destination du voyage (« Rome, Italie » → Rome), jamais une voisine ni un homonyme : ce qui est
 * entre parenthèses précise la ville, ce n'est pas elle (« Sagres (Faro) »).
 */
export function catalogCityFor(destination: string): CatalogCity | null {
  const stop = mainDestination(destination);
  const place = knownDestination(stop);
  if (place && !('point' in place)) return NAMED_CITIES.find((city) => isThatCity(stop, city))?.city ?? null;
  const [name = '', ...after] = stop.replace(/\([^()]*\)/g, ' ').split(',');
  const city = cited(name) ?? cited(after.join(' '));
  return city && isThatCity(stop, city) ? city.city : null;
}

/** Les lieux du catalogue près d'un point, d'où qu'ils viennent : Lagos a ceux de l'Algarve qui l'entourent. */
export function catalogPlacesNear(point: GeoPoint, km: number): Place[] {
  return ALL_CATALOG_PLACES.filter((place) => haversineMeters(point, place) <= km * 1000);
}

/** Un lieu du catalogue par son identifiant (grands parcs « à une journée » compris). */
export function catalogPlace(id: string): Place | undefined {
  return ALL_CATALOG_PLACES.find((place) => place.id === id) ?? FAR_PARKS.find((place) => place.id === id);
}

/** Les grands parcs « à une journée ». */
export const FAR_PARKS: readonly Place[] = KNOWN_FAR_PARKS.map(withAccess);
