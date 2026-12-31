import { useMemo } from 'react';
import { Platform } from 'react-native';

import { toGeoPoint } from '@/domain/itinerary';
import { EarthCard } from '@/features/earth/EarthCard';
import { frameOfRegion } from '@/features/earth/frames';
import { t } from '@/i18n';
import { globeColors } from '@/ui';

import { FlatPointPicker } from './FlatPointPicker';
import type { PointPickerMapProps } from './mapTypes';

/** On choisit un point en touchant la carte. */
export const POINT_PICKER_MAP = true;
/** Site : la carte s'ouvre d'abord, sans menu (en France, l'adresse s'y cherche toute seule). Téléphone : le menu d'abord. */
export const MAP_FIRST = Platform.OS === 'web';

/**
 * « Placer sur la carte » : la Terre en 3D, vue du dessus pour viser juste. On glisse, on s'approche, on
 * touche. Les serveurs de cartes ne voient que le quartier affiché, jamais l'adresse ni le point. Si elle
 * ne peut pas s'afficher, l'ancienne carte à plat (`FlatPointPicker`) prend sa place.
 */
export function PointPickerMap(props: PointPickerMapProps) {
  const { value, onChange, initialRegion, about, height } = props;
  const { latitude, longitude, latitudeDelta } = initialRegion ?? {};
  // La zone est recalculée à chaque affichage : seules ses valeurs comptent, sinon la carte se recentrerait à chaque toucher.
  const frame = useMemo(
    () => (latitude === undefined || longitude === undefined || latitudeDelta === undefined ? undefined : frameOfRegion({ latitude, longitude, latitudeDelta, longitudeDelta: latitudeDelta }, { flat: true })),
    [latitude, longitude, latitudeDelta],
  );
  const pins = useMemo(() => (value ? [{ id: 'point', lon: value.longitude, lat: value.latitude, color: globeColors.pins.city, icon: 'location' }] : []), [value]);
  return (
    <EarthCard
      height={height}
      frame={frame}
      about={about}
      pins={pins}
      selectedId="point"
      lean={false}
      relief={false}
      expandable={false}
      zoomButtons
      onPress={({ lat, lon }) => {
        const point = toGeoPoint(lat, lon);
        if (point) onChange(point);
      }}
      fallback={<FlatPointPicker {...props} />}
      accessibilityLabel={t('itinerary.picker.mapLabel')}
      testID="point-picker-map"
    />
  );
}
