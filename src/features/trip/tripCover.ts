import type { ImageSourcePropType } from 'react-native';

import { AMBIENCE_ART, destinationArt } from '@/data/destinationArt';
import { knownDestination } from '@/data/destinations';
import { isRoadTrip } from '@/domain/roadTrip';
import type { CoverKey, Trip } from '@/domain/types';
import { COVER_BY_TRIP_TYPE, COVERS } from '@/ui/covers';

/**
 * L'illustration d'un voyage. La clé enregistrée (six choix) reste celle de la base : une illustration
 * choisie à la main est donc toujours respectée. Tant qu'on a gardé celle d'office, l'app montre mieux :
 * la ville du voyage si elle est dessinée, la route pour un road trip, sinon une image sans lieu précis.
 * « Ville » veut toujours dire celle du voyage : le dessin d'origine montre Rome. Les albums sans photo suivent la même règle.
 */
export function tripCover({ coverKey, destination, type }: Pick<Trip, 'coverKey' | 'destination' | 'type'>): ImageSourcePropType {
  if (coverKey === 'city') return defaultCover({ destination, type: 'city' });
  return coverKey === COVER_BY_TRIP_TYPE[type] ? defaultCover({ destination, type }) : COVERS[coverKey];
}

/** Le voyage montre-t-il sa ville ? Pas quand une image a été choisie à la main, ni quand le type de voyage raconte mieux. */
export function wantsTownArt({ coverKey, destination, type }: Pick<Trip, 'coverKey' | 'destination' | 'type'>): boolean {
  if (isRoadTrip(destination)) return false;
  return coverKey === 'city' || (coverKey === COVER_BY_TRIP_TYPE[type] && type !== 'ski' && type !== 'trek' && type !== 'boat');
}

/** L'image à montrer pour un choix du sélecteur (le choix d'office prend l'image de la destination). */
export function coverChoice(key: CoverKey, trip: Pick<Trip, 'destination' | 'type'>): ImageSourcePropType {
  return tripCover({ ...trip, coverKey: key });
}

function defaultCover({ destination, type }: Pick<Trip, 'destination' | 'type'>): ImageSourcePropType {
  const usual = COVERS[COVER_BY_TRIP_TYPE[type]];
  // Le ski, le trek et le bateau racontent mieux le voyage que la ville d'arrivée.
  if (type === 'ski') return usual;
  if (type === 'trek') return AMBIENCE_ART.bivouac;
  if (type === 'boat') return AMBIENCE_ART.boat;
  if (isRoadTrip(destination)) return AMBIENCE_ART.roadTrip;
  const city = knownDestination(destination);
  const art = city ? destinationArt(city.key) : null;
  if (art) return art;
  return type === 'city' ? AMBIENCE_ART.village : usual;
}
