import { useMemo } from 'react';

import { toGeoPoint } from '@/domain/itinerary';
import type { EarthLine, EarthPin } from '@/earth/protocol';
import { EarthCard } from '@/features/earth/EarthCard';
import { frameOfRegion, lonLat } from '@/features/earth/frames';
import { MapCallout } from '@/features/earth/MapCallout';
import { globeColors } from '@/ui';

import { MapBubble } from './MapBubble';
import type { ItineraryMapProps } from './mapTypes';
import { RouteSchema } from './RouteSchema';

/** Au-delà, un trajet se dessine en suivant la courbe de la Terre. */
const CURVED_METERS = 60_000;

/**
 * L'itinéraire sur la Terre en 3D : pastilles numérotées et traits dans l'ordre des heures. Sans réseau
 * (ou si la carte ne peut pas s'afficher), le plan simplifié dessiné par l'app prend sa place.
 */
export function ItineraryMap({
  markers,
  segments,
  region,
  height,
  selectedStepId = null,
  onSelectStep,
  onOpenStep,
  schemaTitle,
  onLongPress,
  draft = null,
  interactive = true,
  expandable = true,
  compact = false,
  onPlan,
  accessibilityLabel,
  testID,
}: ItineraryMapProps) {
  // L'aperçu d'un seul lieu n'est pas « l'étape 1 » : une simple épingle.
  const alone = compact && markers.length === 1;
  const pins = useMemo<EarthPin[]>(() => {
    const list = markers.map<EarthPin>((marker) => ({
      id: marker.key,
      lon: marker.point.longitude,
      lat: marker.point.latitude,
      color: marker.stepId === selectedStepId ? globeColors.pins.city : globeColors.pins.step,
      ...(alone ? { icon: 'location' } : { text: String(marker.number) }),
      label: marker.title,
      hollow: marker.role === 'arrival',
      weight: 1000 - marker.number,
    }));
    if (draft) list.push({ id: 'draft', lon: draft.longitude, lat: draft.latitude, color: globeColors.pins.city, icon: 'add', weight: 2000 });
    return list;
  }, [markers, selectedStepId, draft, alone]);
  const lines = useMemo<EarthLine[]>(
    () =>
      segments.map((segment) => ({
        id: segment.key,
        points: [lonLat(segment.from), lonLat(segment.to)],
        color: segment.kind === 'transport' ? globeColors.pins.city : globeColors.pins.step,
        dashed: segment.kind === 'transport',
        arc: segment.meters > CURVED_METERS,
      })),
    [segments],
  );
  const frame = useMemo(() => frameOfRegion(region), [region]);
  const selected = selectedStepId ? markers.find((marker) => marker.stepId === selectedStepId) : undefined;
  const stepOf = (id: string) => markers.find((marker) => marker.key === id)?.stepId;

  // Un aperçu d'un seul point n'apprend rien une fois dessiné sans fond : on ne montre alors rien.
  const plan =
    compact && markers.length < 2 ? null : (
      <RouteSchema
        markers={markers}
        segments={segments}
        height={Math.round(height * (compact ? 1 : 0.9))}
        selectedStepId={selectedStepId}
        onSelectStep={interactive ? onSelectStep : undefined}
        onOpenStep={interactive ? onOpenStep : undefined}
        title={schemaTitle}
        compact={compact}
        accessibilityLabel={accessibilityLabel}
        testID={testID && `${testID}-plan`}
      />
    );

  return (
    <EarthCard
      height={height}
      frame={frame}
      pins={pins}
      lines={lines}
      // Des numéros se lisent même serrés : on ne regroupe que ce qui se cache vraiment.
      clusterRadius={24}
      selectedId={selected?.key ?? null}
      interactive={interactive}
      expandable={expandable}
      onPin={(id) => {
        const stepId = stepOf(id);
        if (stepId) onSelectStep?.(stepId);
      }}
      onHold={
        onLongPress &&
        (({ lat, lon }) => {
          const point = toGeoPoint(lat, lon);
          if (point) onLongPress(point);
        })
      }
      card={
        selected ? (
          <MapCallout
            left={<MapBubble number={selected.number} selected />}
            title={selected.title}
            subtitle={selected.time}
            onPress={onOpenStep && (() => onOpenStep(selected.stepId))}
            testID={testID && `${testID}-step`}
          />
        ) : null
      }
      cardWhen="wide"
      onFallback={onPlan}
      fallback={plan}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    />
  );
}
