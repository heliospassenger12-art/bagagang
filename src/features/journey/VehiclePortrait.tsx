import { Image, StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';

import type { JourneyVehicle } from '@/domain/journey';

const PORTRAITS: Record<JourneyVehicle, { day: number; night: number }> = {
  plane: { day: require('@/assets/images/vehicles/plane-jour.webp'), night: require('@/assets/images/vehicles/plane-nuit.webp') },
  train: { day: require('@/assets/images/vehicles/train-jour.webp'), night: require('@/assets/images/vehicles/train-nuit.webp') },
  coach: { day: require('@/assets/images/vehicles/coach-jour.webp'), night: require('@/assets/images/vehicles/coach-nuit.webp') },
  car: { day: require('@/assets/images/vehicles/car-jour.webp'), night: require('@/assets/images/vehicles/car-nuit.webp') },
  boat: { day: require('@/assets/images/vehicles/boat-jour.webp'), night: require('@/assets/images/vehicles/boat-nuit.webp') },
};
/** Portraits de 720 × 405, roues ou quille posées à 376. `train` : sa hauteur, en part de la largeur (il est long et bas). */
export const PORTRAIT = { ratio: 405 / 720, floor: 376 / 405, train: 104 / 720 };

/** Le véhicule vu de profil ; la nuit, feux allumés. */
export function VehiclePortrait({ vehicle, night = false, width, style }: { vehicle: JourneyVehicle; night?: boolean; width: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={PORTRAITS[vehicle][night ? 'night' : 'day']} style={[{ width, height: width * PORTRAIT.ratio }, style]} resizeMode="contain" accessible={false} />;
}

/** Combien de fois le train est agrandi dans une vignette : entier, il n'y serait qu'un trait. On y voit sa motrice. */
const ENGINE = 1.9;

/** Le véhicule en petit, dans une liste. */
export function VehicleIcon({ vehicle, width }: { vehicle: JourneyVehicle; width: number }) {
  if (vehicle !== 'train') return <VehiclePortrait vehicle={vehicle} width={width} />;
  const wide = width * ENGINE;
  const middle = wide * (PORTRAIT.ratio * PORTRAIT.floor - PORTRAIT.train / 2);
  return (
    <View style={[styles.icon, { width, height: width * PORTRAIT.ratio }]}>
      <VehiclePortrait vehicle={vehicle} width={wide} style={{ position: 'absolute', right: 0, top: (width * PORTRAIT.ratio) / 2 - middle }} />
    </View>
  );
}

const styles = StyleSheet.create({ icon: { overflow: 'hidden' } });
