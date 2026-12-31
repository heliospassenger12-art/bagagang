/**
 * La ville d'un billet ou d'une réservation, dans le pays que le document dit : « Valence TGV » est dans la Drôme, « VIENNE » au départ de
 * Lyon dans l'Isère, « Naples, FL, USA » n'est pas en Italie. Le lecteur de billets (`domain/bookingImport.ts`) ne donne que le nom.
 */
import { citiesIn, destinationIn, stationCity, type BookingKind } from '@/domain/bookingImport';
import { namesOf, normalizeDestination, sameCountry, type Destination } from '@/domain/destinations';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { shortPlaceName } from '@/domain/placeNames';

import { catalogCityFor } from './catalog';
import { ALL_COUNTRIES, BOOKING_PLACES, countryNamed, writtenPlace } from './destinations';
import { townPoint } from './townPoints';

interface FrenchTown {
  /** La ville étrangère de `BOOKING_PLACES` qui porte le même nom. */
  key: string;
  name: string;
  /** Le début de son code postal. */
  postcode: string;
  point: GeoPoint;
  /** Des mots qui ne se lisent que sur un billet pour celle-ci. */
  station?: RegExp;
}

const town = (key: string, name: string, postcode: string, latitude: number, longitude: number, station?: RegExp): FrenchTown => ({
  key,
  name,
  postcode,
  point: { latitude, longitude },
  ...(station ? { station } : null),
});

/** Les villes de France au nom d'une grande ville étrangère de la liste (points : `public/villes/`). Un test vérifie qu'il n'en manque pas. */
export const FRENCH_TWINS: readonly FrenchTown[] = [
  town('valence', 'Valence (Drôme)', '26', 44.932, 4.891, /\bvalence (tgv|ville|rhone|sud)\b/),
  town('valence', 'Valence (Tarn-et-Garonne)', '82', 44.11, 0.889, /\bvalence d agen\b/),
  town('vienne', 'Vienne (Isère)', '38', 45.526, 4.875),
  town('bruges', 'Bruges (Gironde)', '33', 44.883, -0.613),
  town('granada', 'Grenade (Haute-Garonne)', '31', 43.771, 1.293, /\bgrenade sur garonne\b/),
  town('bologne', 'Bologne (Haute-Marne)', '52', 48.202, 5.141),
  town('montreal', 'Montréal (Aude)', '11', 43.2, 2.141),
  town('montreal', 'Montréal (Gers)', '32', 43.95, 0.202),
];

/** Des pays dans une autre langue, tels qu'une adresse les écrit et que nos listes n'ont pas. */
const WRITTEN_ABROAD: Readonly<Record<string, string>> = {
  australia: 'AU', austria: 'AT', osterreich: 'AT', belgie: 'BE', czechia: 'CZ', 'czech republic': 'CZ', denmark: 'DK', danmark: 'DK', england: 'GB',
  finland: 'FI', hungary: 'HU', india: 'IN', luxemburg: 'LU', mexico: 'MX', 'new zealand': 'NZ', nederland: 'NL', poland: 'PL', polska: 'PL',
  romania: 'RO', scotland: 'GB', singapore: 'SG', slovenia: 'SI', 'south africa': 'ZA', 'u s a': 'US', wales: 'GB',
};

/** Le pays écrit dans une adresse ou une gare : le dernier morceau qui en est un. `except` : le nom de la ville elle-même. */
function writtenCountry(said: string, except: readonly string[]): string | null {
  for (const part of said.split(/[,;()\n/]|\s[-–—]\s/).reverse()) {
    const name = normalizeDestination(part);
    const code = !name || except.includes(name) ? null : (countryNamed(name) ?? WRITTEN_ABROAD[name] ?? null);
    if (code) return code;
  }
  return null;
}

const pointOf = (place: Destination): GeoPoint | null => townPoint(writtenPlace(place)) ?? catalogCityFor(writtenPlace(place))?.center ?? null;

/** Un train ou un car : l'homonyme français est bien plus près du départ que la grande ville étrangère. */
const NEAR_KM = 300;
function isNearer(twin: GeoPoint, place: Destination, from: string): boolean {
  const start = stationCity(from, BOOKING_PLACES);
  const [leaves, abroad] = [start && pointOf(start), pointOf(place)];
  if (!leaves || !abroad) return false;
  const [here, there] = [haversineMeters(leaves, twin) / 1000, haversineMeters(leaves, abroad) / 1000];
  return place.frenchFirst ? here <= there : here <= NEAR_KM && there > here * 3;
}

const isIn = (place: FrenchTown): Destination => ({ key: `booking-${normalizeDestination(place.name).replace(/ /g, '-')}`, name: place.name, country: 'FR' });

/**
 * La ville lue (`found`), dans le bon pays. `said` : l'adresse ou la gare où elle est écrite. `journey` : le trajet et sa gare de départ, le
 * plus sûr des indices quand aucun pays n'est écrit.
 */
export function bookingCity(found: Destination | null, said: string, journey?: { kind: BookingKind; from: string }): Destination | null {
  if (!found) return null;
  const words = ` ${normalizeDestination(said.replace(/[,;/\n]/g, ' '))} `;
  const twins = FRENCH_TWINS.filter((twin) => twin.key === found.key && words.includes(` ${normalizeDestination(shortPlaceName(twin.name))} `));
  const [first] = twins;
  const country = writtenCountry(said, namesOf(found));
  const coded = twins.find((twin) => twin.station?.test(words) || new RegExp(`\\b${twin.postcode}\\d{3}\\b`).test(words));
  if (country && !sameCountry(country, found.country)) {
    if (country === 'FR' && first) return isIn(coded ?? first);
    // Le nom tel qu'il est écrit : au Canada, c'est « London », pas Londres.
    const written = [found.name, ...(found.aliases ?? [])].find((name) => words.includes(` ${normalizeDestination(name)} `)) ?? found.name;
    const name = written.replace(/(^|[ -])\p{Ll}/gu, (letter) => letter.toUpperCase());
    return { key: `booking-${found.key}-${country.toLowerCase()}`, name: `${name}, ${ALL_COUNTRIES[country]?.name ?? country}`, country };
  }
  if (country) return found;
  if (coded) return isIn(coded);
  if (!first || journey?.kind === 'flight') return found;
  if (journey?.from) {
    // Paris Gare de Lyon n'envoie aucun train en Autriche.
    const near = twins.find((twin) => isNearer(twin.point, found, journey.from) || (twin.key === 'vienne' && /gare de lyon/i.test(journey.from)));
    if (near) return isIn(near);
    if (pointOf(stationCity(journey.from, BOOKING_PLACES) ?? found)) return found;
  }
  return found.frenchFirst ? isIn(first) : found;
}

/** Où l'on dort, ou ce que l'on visite : la ville de l'adresse, sinon celle que le texte cite. Une adresse dans un autre pays n'est pas celle du texte. */
export function bookingStayCity(address: string, text: string): Destination | null {
  const written = destinationIn(address, '', BOOKING_PLACES);
  if (written) return bookingCity(written, address);
  const [cited] = citiesIn(text, BOOKING_PLACES);
  if (!cited) return null;
  const country = writtenCountry(address, []);
  if (country && !sameCountry(country, cited.country)) return null;
  const lines = text.split('\n').filter((line) => citiesIn(line, [cited]).length > 0);
  return bookingCity(cited, lines.join('\n'));
}
