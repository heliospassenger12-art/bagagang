import type { GeoPoint } from '@/domain/itinerary';
import type { RankedPlace } from '@/domain/places';

/** Propriétés du plan simplifié (quand la carte en 3D ne peut pas s'afficher). */
export interface DiscoverMapProps {
  center: GeoPoint;
  centerLabel: string;
  radiusKm: number;
  /** Lieux dans l'ordre de la liste. */
  places: readonly RankedPlace[];
  height: number;
  onOpen: (placeId: string) => void;
  testID?: string;
}

/** Lieux numérotés du plan simplifié (et de la liste dessous) : au-delà, il devient illisible. */
export const MAP_MAX_PLACES = 20;
