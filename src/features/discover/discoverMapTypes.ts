import type { GeoPoint } from '@/domain/itinerary';
import type { RankedPlace } from '@/domain/places';

/** Propriétés communes à la carte du téléphone et à son jumeau « navigateur ». */
export interface DiscoverMapProps {
  center: GeoPoint;
  centerLabel: string;
  radiusKm: number;
  /** Lieux numérotés dans l'ordre de la liste (les 20 premiers). */
  places: readonly RankedPlace[];
  height: number;
  onOpen: (placeId: string) => void;
  testID?: string;
}

/** Au-delà, la carte devient illisible : la liste montre le reste. */
export const MAP_MAX_PLACES = 20;
