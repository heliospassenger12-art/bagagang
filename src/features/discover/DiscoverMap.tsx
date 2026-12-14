import { StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';

import { MapBoundary } from '@/features/itinerary/MapBoundary';
import { t } from '@/i18n';
import { Text, useTheme } from '@/ui';

import { MAP_MAX_PLACES, type DiscoverMapProps } from './discoverMapTypes';
import { DiscoverSchema } from './DiscoverSchema';

const DEGREES_PER_KM = 1 / 111;

/**
 * Carte du téléphone (Plans d'Apple sur iPhone, sans clé) : cercle du rayon, point de départ et lieux
 * numérotés comme dans la liste. Si la carte plante, le plan simplifié prend sa place.
 * Jumeau navigateur : `DiscoverMap.web.tsx`.
 */
export function DiscoverMap(props: DiscoverMapProps) {
  return (
    <MapBoundary fallback={<DiscoverSchema {...props} />}>
      <NativeDiscoverMap {...props} />
    </MapBoundary>
  );
}

function NativeDiscoverMap({ center, centerLabel, radiusKm, places, height, onOpen, testID }: DiscoverMapProps) {
  const { colors, radius, scheme } = useTheme();
  const span = radiusKm * 2.4 * DEGREES_PER_KM;
  return (
    <View style={[styles.root, { height, borderRadius: radius.lg, borderColor: colors.border }]} testID={testID}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...center, latitudeDelta: span, longitudeDelta: span }}
        region={{ ...center, latitudeDelta: span, longitudeDelta: span }}
        userInterfaceStyle={scheme}
        tintColor={colors.primary}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        accessibilityLabel={t('discover.screen.mapA11y')}>
        <Circle
          center={center}
          radius={radiusKm * 1000}
          strokeColor={colors.primary}
          strokeWidth={1.5}
        />
        <Marker coordinate={center} pinColor={colors.accent} title={centerLabel} />
        {places.slice(0, MAP_MAX_PLACES).map((entry, index) => (
          <Marker
            key={entry.place.id}
            coordinate={entry.place}
            anchor={{ x: 0.5, y: 0.5 }}
            title={entry.place.name}
            onCalloutPress={() => onOpen(entry.place.id)}>
            <View style={[styles.dot, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
              <Text variant="caption" weight="bold" tone="onPrimary">
                {String(index + 1)}
              </Text>
            </View>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
