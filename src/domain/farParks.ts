/**
 * Grands parcs de loisirs loin d'une ville (parc à thème, parc aquatique, zoo, aquarium) : ceux
 * qu'on rejoint pour la journée. Logique pure. Distances TOUJOURS « à vol d'oiseau ».
 */
import { haversineMeters, type GeoPoint } from './itinerary';
import type { Place } from './places';

/** En deçà, le parc est déjà dans les idées de la ville. */
export const FAR_PARK_MIN_KM = 25;
/** Au-delà, ce n'est plus une sortie à la journée. */
export const FAR_PARK_MAX_KM = 150;
export const FAR_PARK_MAX = 6;

export interface FarPark {
  place: Place;
  /** Distance à vol d'oiseau depuis le centre, en kilomètres entiers. */
  km: number;
}

/** Fin de l'identifiant d'un lieu généré : sa fiche Wikidata (« paris-q123 » → « q123 »). */
function sheetOf(id: string): string {
  return /-(q\d+)$/.exec(id)?.[1] ?? id;
}

/**
 * Les parcs les plus célèbres entre 25 et 150 km du centre, les plus connus d'abord (puis les plus
 * proches). `known` : lieux déjà proposés pour la ville, jamais répétés.
 */
export function farParksNear(parks: readonly Place[], center: GeoPoint | null, known: readonly Pick<Place, 'id'>[] = []): FarPark[] {
  if (!center) return [];
  const seen = new Set(known.map((place) => sheetOf(place.id)));
  const found: FarPark[] = [];
  for (const place of parks) {
    if (seen.has(sheetOf(place.id))) continue;
    const km = haversineMeters(center, place) / 1000;
    if (km < FAR_PARK_MIN_KM || km > FAR_PARK_MAX_KM) continue;
    found.push({ place, km: Math.round(km) });
  }
  return found
    .sort((a, b) => (b.place.escaleStars ?? 0) - (a.place.escaleStars ?? 0) || a.km - b.km || a.place.name.localeCompare(b.place.name, 'fr'))
    .slice(0, FAR_PARK_MAX);
}
