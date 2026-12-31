import type { GlobeWorldData } from '@/domain/globe';

let reading: Promise<GlobeWorldData> | null = null;

/** Les contours des pays (`world.ts`, 400 Ko) : un fichier à part, lu à la première carte dessinée. L'app s'ouvre sans l'attendre. */
export function loadGlobeWorld(): Promise<GlobeWorldData> {
  reading ??= import('./world').then(
    ({ GLOBE_WORLD }) => GLOBE_WORLD,
    (error: unknown) => {
      // Réseau coupé avant qu'il soit gardé : la prochaine carte le redemandera.
      reading = null;
      throw error;
    },
  );
  return reading;
}
