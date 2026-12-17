import type { ImageSourcePropType } from 'react-native';

import type { CoverKey, TripType } from '@/domain/types';

/** Illustrations embarquées, utilisées comme couverture par défaut des voyages et des albums. */
export const COVERS: Record<CoverKey, ImageSourcePropType> = {
  beach: require('@/assets/images/covers/beach.jpg'),
  city: require('@/assets/images/covers/city.jpg'),
  mountain: require('@/assets/images/covers/mountain.jpg'),
  party: require('@/assets/images/covers/party.jpg'),
  nature: require('@/assets/images/covers/nature.jpg'),
  food: require('@/assets/images/covers/food.jpg'),
};

export const COVER_KEYS: CoverKey[] = ['beach', 'city', 'mountain', 'party', 'nature', 'food'];

/** Couverture proposée par défaut selon le type de voyage. */
export const COVER_BY_TRIP_TYPE: Record<TripType, CoverKey> = {
  beach: 'beach',
  boat: 'beach',
  trek: 'nature',
  ski: 'mountain',
  city: 'city',
  weekend: 'nature',
  other: 'nature',
};

export const ONBOARDING_IMAGES: ImageSourcePropType[] = [
  require('@/assets/images/onboarding/onboarding-1.jpg'),
  require('@/assets/images/onboarding/onboarding-2.jpg'),
];
