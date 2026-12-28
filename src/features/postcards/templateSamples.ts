import type { ImageSourcePropType } from 'react-native';

import type { PostcardTemplateId } from '@/domain/postcardTemplates';

/** Des dessins de BagaGang à la place des photos, le temps de choisir un modèle : jamais gardés sur la carte. */
const ART = {
  mer: require('@/assets/images/envies/mer-mini.webp'),
  iles: require('@/assets/images/envies/iles-mini.webp'),
  villes: require('@/assets/images/envies/villes-mini.webp'),
  montagne: require('@/assets/images/envies/montagne-mini.webp'),
  nord: require('@/assets/images/envies/grand-nord-mini.webp'),
  histoire: require('@/assets/images/envies/histoire-mini.webp'),
  nature: require('@/assets/images/envies/nature-mini.webp'),
  vignobles: require('@/assets/images/envies/vignobles-mini.webp'),
  sentiers: require('@/assets/images/envies/hors-sentiers-mini.webp'),
  cartes: require('@/assets/images/envies/cartes-postales-mini.webp'),
} satisfies Record<string, ImageSourcePropType>;

const ORDER: Record<PostcardTemplateId, readonly (keyof typeof ART)[]> = {
  gang: ['cartes'],
  dolce: ['villes', 'vignobles'],
  roadtrip: ['sentiers'],
  snow: ['montagne'],
  sunset: ['mer', 'iles'],
  worldtour: ['histoire', 'nature', 'nord'],
  comic: ['villes', 'mer', 'nature'],
  dream: ['montagne', 'vignobles', 'mer'],
  vintage: ['histoire'],
  polaroid: ['mer', 'villes', 'nature'],
  minimal: ['nature'],
  pop: ['iles', 'villes', 'mer', 'cartes'],
  journal: ['sentiers', 'nature', 'histoire'],
  night: ['nord'],
  seaside: ['mer', 'iles'],
  retro: ['vignobles'],
  mosaic: ['cartes', 'mer', 'villes', 'nature', 'iles'],
  cinema: ['villes', 'histoire', 'montagne'],
};

export const templateSamples = (id: PostcardTemplateId): ImageSourcePropType[] => ORDER[id].map((key) => ART[key]);
