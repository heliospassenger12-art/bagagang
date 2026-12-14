/** Propriétés communes à la carte du téléphone et à son jumeau « navigateur » (fichiers `.web.tsx`). */
import type { GeoPoint, MapRegion } from '@/domain/itinerary';
import type { ID } from '@/domain/types';

import type { RouteMarker, RouteSegment } from './routeModel';

/** `map` : carte du téléphone (fond Plans / Google) ; `schema` : dessin de l'app, sans réseau. */
export type MapMode = 'map' | 'schema';

export interface ItineraryMapProps {
  markers: readonly RouteMarker[];
  segments: readonly RouteSegment[];
  /**
   * Zone à montrer. Quand l'objet change, la carte s'y déplace en douceur : passer un NOUVEL objet
   * pour recentrer, le même pour ne pas bouger. `null` : aucun lieu placé.
   */
  region: MapRegion | null;
  height: number;
  mode: MapMode;
  selectedStepId?: ID | null;
  onSelectStep?: (stepId: ID) => void;
  /** Plan simplifié : « Ouvrir » l'étape choisie (bas du plan ou second toucher sur son point). */
  onOpenStep?: (stepId: ID) => void;
  /** Titre du plan simplifié (« Plan simplifié du jour, sans Internet »). */
  schemaTitle?: string;
  /** Appui long sur la carte du téléphone (« Ajouter une étape ici »). Sans effet sur le schéma. */
  onLongPress?: (point: GeoPoint) => void;
  /** Point provisoire affiché avec une épingle (celui de l'appui long). */
  draft?: GeoPoint | null;
  /** `false` : simple aperçu, sans geste (fiche d'un événement). */
  interactive?: boolean;
  /** Schéma en version réduite (aperçu). */
  compact?: boolean;
  /** La carte du téléphone n'a pas pu s'afficher : l'écran peut passer au schéma et l'expliquer. */
  onMapFailed?: () => void;
  accessibilityLabel: string;
  testID?: string;
}

export interface PointPickerMapProps {
  /** Point choisi (épingle), ou `null`. */
  value: GeoPoint | null;
  onChange: (point: GeoPoint) => void;
  /** Zone affichée à l'ouverture. `null` : la carte choisit (en général le pays du téléphone). */
  initialRegion: MapRegion | null;
  height: number;
}
