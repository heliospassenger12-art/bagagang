/**
 * Point des villes connues de l'app qui ne sont pas dans son catalogue de lieux (Toulon, Ajaccio, Montréal…), des régions et des pays
 * (`zones.ts`), et des villes déjà lues.
 * Relevé du 26 décembre 2026 sur Open-Meteo (base GeoNames, CC BY 4.0) : latitude et longitude du centre, à 1 km près.
 */
import type { GeoPoint } from '@/domain/itinerary';

import { knownDestination } from './destinations';

const POINTS: Readonly<Record<string, readonly [latitude: number, longitude: number]>> = {
  toulon: [43.12, 5.93],
  montpellier: [43.61, 3.88],
  nantes: [47.22, -1.55],
  lille: [50.63, 3.06],
  brest: [48.39, -4.49],
  perpignan: [42.7, 2.9],
  mulhouse: [47.75, 7.33],
  ajaccio: [41.92, 8.74],
  bastia: [42.7, 9.45],
  charleroi: [50.41, 4.44],
  eindhoven: [51.44, 5.48],
  berne: [46.95, 7.45],
  bale: [47.56, 7.57],
  bonn: [50.73, 7.1],
  stuttgart: [48.78, 9.18],
  catane: [37.49, 15.07],
  manchester: [53.48, -2.24],
  birmingham: [52.48, -1.9],
  rovaniemi: [66.5, 25.69],
  kiruna: [67.86, 20.23],
  tromso: [69.65, 18.96],
  sarajevo: [43.86, 18.43],
  podgorica: [42.44, 19.26],
  skopje: [42.0, 21.43],
  pristina: [42.67, 21.17],
  chisinau: [47.01, 28.86],
  larnaca: [34.92, 33.63],
  nicosie: [35.17, 33.35],
  marrakech: [31.63, -8.0],
  tunis: [36.82, 10.17],
  // Dubaï et Sarajevo : centre relu (docs/villes/centres.json), GeoNames les pose à quinze et cinq kilomètres de ce qu'on y visite.
  dubai: [25.2, 55.28],
  bangkok: [13.75, 100.5],
  tokyo: [35.69, 139.69],
  'los-angeles': [34.05, -118.24],
  montreal: [45.51, -73.59],
  bodrum: [37.04, 27.43],
};

export function townPoint(name: string): GeoPoint | null {
  const place = knownDestination(name);
  if (!place) return null;
  // Une ville lue ou une région porte son point.
  if ('point' in place) return (place as { point: GeoPoint }).point;
  const point = POINTS[place.key];
  return point ? { latitude: point[0], longitude: point[1] } : null;
}
