import type { Href } from 'expo-router';

/** Où mène chaque pochette du carrousel. */
export const START_PATHS = {
  organize: '/trip/new',
  ideas: '/ideas',
  // L'accueil : c'est lui, la liste des voyages en cours et à venir.
  future: '/',
  past: '/past',
} as const satisfies Record<string, Href>;

export type StartWay = keyof typeof START_PATHS;
/** Toujours les quatre, même sans voyage : on voit d'emblée tout ce qu'on peut faire (demande du propriétaire, 28/12). */
export const START_WAYS: readonly StartWay[] = ['organize', 'ideas', 'future', 'past'];
/** Pendant un voyage : le sien d'abord, on n'est pas là pour en organiser un autre. */
export const TRAVEL_WAYS: readonly StartWay[] = ['future', 'past', 'organize', 'ideas'];
