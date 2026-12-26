import { onboarding } from '@/i18n/fr/onboarding';

import { PACKS } from './packLook';
import { START_PATHS, START_WAYS } from './startPaths';

describe('les pochettes du premier choix', () => {
  it('chaque façon de commencer a sa pochette, ses textes et son écran', () => {
    for (const way of START_WAYS) {
      expect(PACKS[way].scene).toBeTruthy();
      expect(PACKS[way].people).toBeTruthy();
      expect(START_PATHS[way]).toBeTruthy();
      // Une seule ligne sous la pochette, sur le plus petit iPhone.
      expect(onboarding.ways[way].title.length).toBeLessThanOrEqual(22);
    }
  });

  it('ce qui jaillit d’une pochette est à chaque fois différent', () => {
    for (const way of START_WAYS) {
      const icons = PACKS[way].inside.map((item) => item.icon);
      expect(new Set(icons).size).toBe(icons.length);
    }
  });
});
