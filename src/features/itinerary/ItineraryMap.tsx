import { MapBoundary } from './MapBoundary';
import type { ItineraryMapProps } from './mapTypes';
import { NativeRouteMap } from './NativeRouteMap';
import { RouteSchema } from './RouteSchema';

/** Sur téléphone, la vraie carte existe : l'écran propose le choix « Carte / Schéma ». */
export const NATIVE_MAP = true;

/**
 * Carte de l'itinéraire. Selon `mode` : la carte du téléphone, ou le schéma dessiné par l'app
 * (sans réseau). Si la carte plante, le schéma prend sa place.
 * Jumeau navigateur : `ItineraryMap.web.tsx` (toujours le schéma).
 */
export function ItineraryMap({ mode, compact, onMapFailed, ...props }: ItineraryMapProps) {
  const schema = (
    <RouteSchema
      markers={props.markers}
      segments={props.segments}
      height={props.height}
      selectedStepId={props.selectedStepId}
      onSelectStep={props.interactive === false ? undefined : props.onSelectStep}
      onOpenStep={props.interactive === false ? undefined : props.onOpenStep}
      title={props.schemaTitle}
      compact={compact}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
    />
  );
  if (mode === 'schema') return schema;
  return (
    <MapBoundary fallback={schema} onError={onMapFailed}>
      <NativeRouteMap {...props} />
    </MapBoundary>
  );
}
