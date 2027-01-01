import { AIRPORTS } from '@/data/airports';
import { FRENCH_TWINS } from '@/data/bookingTowns';
import { ALL_COUNTRIES, DESTINATIONS, writtenPlace } from '@/data/destinations';
import { INSPIRATION } from '@/data/inspirationThemes';
import { skiResorts } from '@/data/ski';
import { TIMEZONES } from '@/data/timezones';
import type { PlaceBook } from '@/domain/journeyPlan';
import { shortPlaceName } from '@/domain/placeNames';
import type { SearchBook, SearchTown } from '@/domain/placeSearch';
import type { Rails } from '@/domain/rails';
import { mainDestination, parseRoute } from '@/domain/roadTrip';
import { stationPlaces } from '@/domain/stationNames';
import type { TimeZone, Trip } from '@/domain/types';
import type { WorldAirports } from '@/domain/worldAirports';
import { knownStopPoint } from '@/features/roadtrip/routePoints';

/** Ce que l'app sait des villes, des aéroports et des gares, pour lire un billet et proposer des lieux. */

const zoneOf = (country: string): TimeZone => ALL_COUNTRIES[country]?.timezone ?? 'Europe/Paris';

/** Une ville, au kilomètre près. */
const rounded = (value: number) => Math.round(value * 100) / 100;

const town = (name: string, point: { latitude: number; longitude: number }, timezone: TimeZone, country: string, aliases: readonly string[] = []): SearchTown => ({
  name,
  latitude: rounded(point.latitude),
  longitude: rounded(point.longitude),
  timezone,
  country,
  aliases,
});

let known: { towns: SearchTown[]; resorts: SearchTown[]; airports: PlaceBook['airports'] } | null = null;

/** Les villes de l'app et les idées de « Où partir ? » ; les stations de ski à part. Préparés une seule fois. */
function knownPlaces() {
  if (known) return known;
  const towns = DESTINATIONS.flatMap((place) => {
    const { country, aliases, timezone } = place;
    // « Lyon → Valence » reste en France : celle d'Espagne porte son pays.
    const name = writtenPlace(place);
    const french = place.frenchFirst ? FRENCH_TWINS.find((twin) => twin.key === place.key) : undefined;
    const point = knownStopPoint(name);
    const own = point ? [town(name, point, timezone ?? zoneOf(country), ALL_COUNTRIES[country]?.name ?? '', aliases)] : [];
    return french ? [town(shortPlaceName(french.name), french.point, zoneOf('FR'), ALL_COUNTRIES.FR?.name ?? ''), ...own] : own;
  });
  const names = new Set(towns.map(({ name }) => name));
  const countries = Object.values(ALL_COUNTRIES);
  for (const { destinations } of INSPIRATION) {
    for (const { id, name, country, point } of destinations) {
      const zone = TIMEZONES[id] ?? countries.find((one) => one.name === country)?.timezone;
      if (!point || !zone || names.has(name)) continue;
      names.add(name);
      towns.push(town(name, point, zone, country));
    }
  }
  const resorts = skiResorts().map((resort) => town(resort.name, resort, resort.timezone ?? zoneOf(resort.country), ALL_COUNTRIES[resort.country]?.name ?? '', resort.aliases));
  known = { towns, resorts, airports: AIRPORTS.map((airport) => ({ ...airport, timezone: zoneOf(airport.country) })) };
  return known;
}

/** Les étapes du voyage, même quand l'app ne les a pas dans sa liste (une station de ski, une région). */
function stopsOf(trip: Pick<Trip, 'destination' | 'timezone'>, towns: readonly SearchTown[]): SearchTown[] {
  const route = parseRoute(trip.destination);
  const names = route.length > 0 ? route.map((stop) => stop.name) : [mainDestination(trip.destination)];
  return names.flatMap((name) => {
    const point = name.trim() && !towns.some((one) => one.name === name) ? knownStopPoint(name) : null;
    return point ? [town(name, point, trip.timezone, '')] : [];
  });
}

export interface RadarFiles {
  rails: Rails | null;
  world: WorldAirports | null;
}

let stations: { rails: Rails; places: PlaceBook['stations'] } | null = null;

function stationsOf(rails: Rails | null): PlaceBook['stations'] {
  if (!rails) return [];
  if (stations?.rails !== rails) stations = { rails, places: stationPlaces(rails) };
  return stations.places;
}

/**
 * Pour deviner les villes d'un billet. Les stations de ski n'y sont pas : trop de noms courants, et une ville fausse serait
 * pire qu'une case vide.
 */
export function readingBook(trip: Pick<Trip, 'destination' | 'timezone'>, { rails, world }: RadarFiles): PlaceBook {
  const { towns, airports } = knownPlaces();
  return { airports, towns: [...stopsOf(trip, towns), ...towns], stations: stationsOf(rails), world };
}

/** Pour chercher un lieu au clavier : tout, stations de ski comprises. */
export function searchBook(trip: Pick<Trip, 'destination' | 'timezone'>, { rails, world }: RadarFiles): SearchBook {
  const { towns, resorts, airports } = knownPlaces();
  return { airports, towns: [...stopsOf(trip, towns), ...towns, ...resorts], stations: stationsOf(rails), world };
}
