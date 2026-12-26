import type { GeoPoint } from '@/domain/itinerary';
import type { RankedPlace } from '@/domain/places';

/** Propriétés communes à la carte et au plan simplifié. */
export interface DiscoverMapProps {
  center: GeoPoint;
  centerLabel: string;
  radiusKm: number;
  /** Lieux dans l'ordre de la liste. */
  places: readonly RankedPlace[];
  height: number;
  onOpen: (placeId: string) => void;
  /** Vrai : la carte ne peut pas s'afficher, le plan simplifié et ses numéros la remplacent. */
  onPlan?: (shown: boolean) => void;
  testID?: string;
}

/** Lieux numérotés du plan simplifié (et de la liste dessous) : au-delà, il devient illisible. */
export const MAP_MAX_PLACES = 20;
/** Épingles de la carte : elles se regroupent quand elles se touchent. */
export const MAP_MAX_PINS = 80;
