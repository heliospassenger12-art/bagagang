import { Image, type ImageStyle, type StyleProp } from 'react-native';

import type { JourneyVehicle } from '@/domain/journey';

const PORTRAITS: Record<JourneyVehicle, { day: number; night: number }> = {
  plane: { day: require('@/assets/images/vehicles/plane-jour.webp'), night: require('@/assets/images/vehicles/plane-nuit.webp') },
  train: { day: require('@/assets/images/vehicles/train-jour.webp'), night: require('@/assets/images/vehicles/train-nuit.webp') },
  coach: { day: require('@/assets/images/vehicles/coach-jour.webp'), night: require('@/assets/images/vehicles/coach-nuit.webp') },
  car: { day: require('@/assets/images/vehicles/car-jour.webp'), night: require('@/assets/images/vehicles/car-nuit.webp') },
  boat: { day: require('@/assets/images/vehicles/boat-jour.webp'), night: require('@/assets/images/vehicles/boat-nuit.webp') },
};
/** Portraits de 720 × 405, roues ou quille posées à 379. */
export const PORTRAIT = { ratio: 405 / 720, floor: 379 / 405 };

/** Le véhicule vu de profil ; la nuit, feux allumés. */
export function VehiclePortrait({ vehicle, night = false, width, style }: { vehicle: JourneyVehicle; night?: boolean; width: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={PORTRAITS[vehicle][night ? 'night' : 'day']} style={[{ width, height: width * PORTRAIT.ratio }, style]} resizeMode="contain" accessible={false} />;
}
