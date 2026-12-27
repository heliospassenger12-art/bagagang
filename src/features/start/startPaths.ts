import type { Href } from 'expo-router';

/** Où mène chaque pochette du carrousel. */
export const START_PATHS = {
  organize: '/trip/new',
  import: '/trip/new?import=1',
  ideas: '/inspiration',
  // L'accueil : c'est lui, la liste des voyages en cours et à venir.
  future: '/',
  past: '/past',
} as const satisfies Record<string, Href>;

export type StartWay = keyof typeof START_PATHS;
/** Première ouverture, ou aucun voyage : trois façons de commencer. Ensuite, ses voyages ont aussi leurs pochettes. */
export const FIRST_WAYS: readonly StartWay[] = ['organize', 'import', 'ideas'];
export const START_WAYS: readonly StartWay[] = [...FIRST_WAYS, 'future', 'past'];
/** Pendant un voyage : le sien d'abord, on n'est pas là pour en organiser un autre. */
export const TRAVEL_WAYS: readonly StartWay[] = ['future', 'past', ...FIRST_WAYS];
