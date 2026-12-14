import type { ItineraryMapProps } from './mapTypes';
import { RouteSchema } from './RouteSchema';

/** Dans un navigateur, la carte du téléphone n'existe pas : pas de choix « Carte / Schéma ». */
export const NATIVE_MAP = false;

/**
 * Jumeau « navigateur » de `ItineraryMap.tsx` : toujours le schéma dessiné par l'app.
 * (`react-native-maps` ne doit jamais être chargé sur le web.)
 */
export function ItineraryMap(props: ItineraryMapProps) {
  return (
    <RouteSchema
      markers={props.markers}
      segments={props.segments}
      height={props.height}
      selectedStepId={props.selectedStepId}
      onSelectStep={props.interactive === false ? undefined : props.onSelectStep}
      onOpenStep={props.interactive === false ? undefined : props.onOpenStep}
      title={props.schemaTitle}
      compact={props.compact}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
    />
  );
}
