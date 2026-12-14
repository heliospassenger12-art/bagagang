import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { toGeoPoint } from '@/domain/itinerary';
import { t } from '@/i18n';
import { useTheme } from '@/ui';

import { MapBubble } from './MapBubble';
import type { ItineraryMapProps } from './mapTypes';

/**
 * Carte du téléphone (Plans d'Apple sur iPhone, sans clé à fournir) : pastilles numérotées, traits
 * dans l'ordre des heures, couleurs du thème. Ce fichier importe `react-native-maps` : il n'est
 * chargé que sur téléphone (voir `ItineraryMap.web.tsx` pour le navigateur).
 */
export function NativeRouteMap({
  markers,
  segments,
  region,
  height,
  selectedStepId = null,
  onSelectStep,
  onLongPress,
  draft = null,
  interactive = true,
  accessibilityLabel,
  testID,
}: Omit<ItineraryMapProps, 'mode' | 'compact' | 'onMapFailed'>) {
  const { colors, radius, scheme } = useTheme();
  const mapRef = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const moved = useRef(false);

  // La zone demandée a changé (autre jour, étape touchée) : on y va en douceur.
  useEffect(() => {
    if (!ready || !region) return;
    mapRef.current?.animateToRegion(region, moved.current ? 350 : 0);
    moved.current = true;
  }, [region, ready]);

  return (
    <View
      style={[styles.root, { height, borderRadius: radius.lg, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
      pointerEvents={interactive ? 'auto' : 'none'}
      testID={testID}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={region ?? undefined}
        onMapReady={() => setReady(true)}
        onLongPress={(event) => {
          const { latitude, longitude } = event.nativeEvent.coordinate;
          const point = toGeoPoint(latitude, longitude);
          if (point) onLongPress?.(point);
        }}
        userInterfaceStyle={scheme}
        tintColor={colors.primary}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        zoomTapEnabled={interactive}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsCompass={false}
        loadingEnabled
        loadingBackgroundColor={colors.surfaceAlt}
        loadingIndicatorColor={colors.primary}
        accessibilityLabel={accessibilityLabel}>
        {segments.map((segment) => {
          const transport = segment.kind === 'transport';
          return (
            <Polyline
              key={segment.key}
              coordinates={[segment.from, segment.to]}
              strokeColor={transport ? colors.accent : colors.primary}
              strokeWidth={3}
              lineCap="round"
              // Trajet à bord : pointillés, et courbe « au plus court » pour un vol.
              lineDashPattern={transport ? [8, 8] : undefined}
              geodesic={transport}
            />
          );
        })}
        {markers.map((marker) => {
          const selected = marker.stepId === selectedStepId;
          return (
            <Marker
              // La clé change avec la sélection : la pastille est redessinée dans sa nouvelle couleur.
              key={`${marker.key}-${selected ? 'on' : 'off'}`}
              identifier={marker.key}
              coordinate={marker.point}
              anchor={{ x: 0.5, y: 0.5 }}
              title={t(marker.role === 'arrival' ? 'itinerary.map.markerArrival' : 'itinerary.map.markerStop', {
                number: marker.number,
                title: marker.title,
              })}
              onPress={() => onSelectStep?.(marker.stepId)}
              stopPropagation
              zIndex={selected ? 999 : marker.number}>
              <MapBubble number={marker.number} hollow={marker.role === 'arrival'} selected={selected} />
            </Marker>
          );
        })}
        {draft ? <Marker coordinate={draft} pinColor={colors.accent} title={t('itinerary.map.draftMarker')} /> : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
});
