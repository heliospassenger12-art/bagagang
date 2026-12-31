/** Propriétés des cartes de l'itinéraire. */
import type { GeoPoint, MapRegion } from '@/domain/itinerary';
import type { ID } from '@/domain/types';

import type { RouteMarker, RouteSegment } from './routeModel';

export interface ItineraryMapProps {
  markers: readonly RouteMarker[];
  segments: readonly RouteSegment[];
  /**
   * Zone à montrer. Quand l'objet change, la carte s'y déplace en douceur : passer un NOUVEL objet
   * pour recentrer, le même pour ne pas bouger. `null` : aucun lieu placé.
   */
  region: MapRegion | null;
  height: number;
  selectedStepId?: ID | null;
  onSelectStep?: (stepId: ID) => void;
  /** Ouvrir l'étape choisie (bulle de la grande carte, bas du plan simplifié). */
  onOpenStep?: (stepId: ID) => void;
  /** Titre du plan simplifié (« Plan simplifié du jour, sans Internet »). */
  schemaTitle?: string;
  /** Appui long sur la carte (« Ajouter une étape ici »). Sans effet sur le plan simplifié. */
  onLongPress?: (point: GeoPoint) => void;
  /** Point provisoire affiché avec une épingle (celui de l'appui long). */
  draft?: GeoPoint | null;
  /** `false` : simple aperçu, sans geste (fiche d'un événement) ; il s'ouvre quand même en grand. */
  interactive?: boolean;
  expandable?: boolean;
  /** Plan simplifié en version réduite (aperçu). */
  compact?: boolean;
  /** Vrai : la carte ne peut pas s'afficher (pas de réseau, vieux téléphone), le plan simplifié la remplace. */
  onPlan?: (shown: boolean) => void;
  accessibilityLabel: string;
  testID?: string;
}

export interface PointPickerMapProps {
  /** Point choisi (épingle), ou `null`. */
  value: GeoPoint | null;
  onChange: (point: GeoPoint) => void;
  /** Zone affichée à l'ouverture. `null` : l'Europe. */
  initialRegion: MapRegion | null;
  /** Ce que montre la zone (l'adresse trouvée). Quand il change, la carte y va, même si on l'avait bougée. */
  about?: string;
  height: number;
}
