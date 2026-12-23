import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { toGeoPoint } from '@/domain/itinerary';
import { t } from '@/i18n';
import { useTheme } from '@/ui';

import type { PointPickerMapProps } from './mapTypes';

/** Sur téléphone, on peut choisir un point en touchant la carte. */
export const POINT_PICKER_MAP = true;
/** Téléphone : le menu d'abord (il y a aussi la recherche d'adresse). */
export const MAP_FIRST = false;

/**
 * Carte pour choisir un point : on touche l'endroit voulu, puis on ajuste en faisant glisser
 * l'épingle (appui maintenu dessus). Jumeau navigateur : `PointPickerMap.web.tsx`.
 */
export function PointPickerMap({ value, onChange, initialRegion, height }: PointPickerMapProps) {
  const { colors, radius, scheme } = useTheme();
  const pick = (coordinate: { latitude: number; longitude: number }) => {
    const point = toGeoPoint(coordinate.latitude, coordinate.longitude);
    if (point) onChange(point);
  };
  return (
    <View style={[styles.root, { height, borderRadius: radius.lg, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion ?? undefined}
        onPress={(event) => pick(event.nativeEvent.coordinate)}
        onLongPress={(event) => pick(event.nativeEvent.coordinate)}
        userInterfaceStyle={scheme}
        tintColor={colors.primary}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        loadingEnabled
        loadingBackgroundColor={colors.surfaceAlt}
        loadingIndicatorColor={colors.primary}
        accessibilityLabel={t('itinerary.picker.mapLabel')}>
        {value ? (
          <Marker
            coordinate={value}
            draggable
            onDragEnd={(event) => pick(event.nativeEvent.coordinate)}
            pinColor={colors.accent}
            title={t('itinerary.picker.markerLabel')}
            stopPropagation
          />
        ) : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
});
