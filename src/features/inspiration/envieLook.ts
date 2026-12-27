import type { ImageSourcePropType } from 'react-native';

import { INSPIRATION } from '@/data/inspirationThemes';
import { brand } from '@/ui/brand';
import { envieColors, type EnvieColors } from '@/ui/envieColors';

/** Ce qui flotte devant l'affiche. */
export type DriftKind = 'petal' | 'spark' | 'snow';

export interface EnvieLook extends EnvieColors {
  /** Affiche dessinée (IA, consignes dans `docs/envies/`) : un lieu inventé, jamais présenté comme une photo. */
  poster: ImageSourcePropType;
  mini: ImageSourcePropType;
  /** Couleur du titre, posé sur le ciel. */
  ink: string;
  drift: DriftKind;
}

const { nuit, sable } = brand.colors;

export const LOOKS: Record<keyof typeof envieColors, EnvieLook> = {
  'cartes-postales': { ...envieColors['cartes-postales'], poster: require('@/assets/images/envies/cartes-postales.webp'), mini: require('@/assets/images/envies/cartes-postales-mini.webp'), ink: nuit, drift: 'petal' },
  mer: { ...envieColors.mer, poster: require('@/assets/images/envies/mer.webp'), mini: require('@/assets/images/envies/mer-mini.webp'), ink: nuit, drift: 'spark' },
  montagne: { ...envieColors.montagne, poster: require('@/assets/images/envies/montagne.webp'), mini: require('@/assets/images/envies/montagne-mini.webp'), ink: nuit, drift: 'petal' },
  'grand-nord': { ...envieColors['grand-nord'], poster: require('@/assets/images/envies/grand-nord.webp'), mini: require('@/assets/images/envies/grand-nord-mini.webp'), ink: sable, drift: 'snow' },
  villes: { ...envieColors.villes, poster: require('@/assets/images/envies/villes.webp'), mini: require('@/assets/images/envies/villes-mini.webp'), ink: nuit, drift: 'petal' },
  iles: { ...envieColors.iles, poster: require('@/assets/images/envies/iles.webp'), mini: require('@/assets/images/envies/iles-mini.webp'), ink: nuit, drift: 'spark' },
  histoire: { ...envieColors.histoire, poster: require('@/assets/images/envies/histoire.webp'), mini: require('@/assets/images/envies/histoire-mini.webp'), ink: nuit, drift: 'spark' },
  nature: { ...envieColors.nature, poster: require('@/assets/images/envies/nature.webp'), mini: require('@/assets/images/envies/nature-mini.webp'), ink: nuit, drift: 'petal' },
  vignobles: { ...envieColors.vignobles, poster: require('@/assets/images/envies/vignobles.webp'), mini: require('@/assets/images/envies/vignobles-mini.webp'), ink: nuit, drift: 'spark' },
  'hors-sentiers': { ...envieColors['hors-sentiers'], poster: require('@/assets/images/envies/hors-sentiers.webp'), mini: require('@/assets/images/envies/hors-sentiers-mini.webp'), ink: nuit, drift: 'petal' },
};

/** Le monde d'une envie ; une clé inconnue prend celui de la mer. */
export function lookOf(key: string): EnvieLook {
  return LOOKS[key as keyof typeof LOOKS] ?? LOOKS.mer;
}

/** Le monde d'une destination : celui de l'envie où elle est rangée. */
export function lookOfDestination(id: string): EnvieLook {
  return lookOf(INSPIRATION.find((theme) => theme.destinations.some((destination) => destination.id === id))?.key ?? '');
}
