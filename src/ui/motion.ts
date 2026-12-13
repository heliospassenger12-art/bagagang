/**
 * Réglages communs des animations : courtes (150 à 250 ms) et qui
 * ralentissent en fin de course, comme celles d'iOS.
 */
import { Easing } from 'react-native-reanimated';

export const motion = {
  /** Retour d'appui (bouton qui s'enfonce). */
  fast: 120,
  /** Petit changement d'état : case, pastille, segment. */
  base: 180,
  /** Apparition d'un panneau, d'un bandeau. */
  slow: 250,
  /** Démarre vite et ralentit : à utiliser par défaut. */
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  /** Courbe des feuilles iOS qui montent du bas de l'écran. */
  easeSheet: Easing.bezier(0.32, 0.72, 0, 1),
} as const;
