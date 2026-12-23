import type { Href } from 'expo-router';

/** Les trois façons de commencer, partagées par la première ouverture et l'accueil. */
export const START_PATHS = {
  organize: '/trip/new',
  import: '/trip/new?import=1',
  ideas: '/inspiration',
} as const satisfies Record<string, Href>;

export type StartWay = keyof typeof START_PATHS;
export const START_WAYS: readonly StartWay[] = ['organize', 'import', 'ideas'];
