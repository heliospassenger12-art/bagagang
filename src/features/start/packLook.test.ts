import { onboarding } from '@/i18n/fr/onboarding';

import { PACKS } from './packLook';
import { START_PATHS, START_WAYS, TRAVEL_WAYS } from './startPaths';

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

  it('toujours les quatre pochettes, ses voyages devant pendant un voyage', () => {
    expect(START_WAYS).toEqual(['organize', 'ideas', 'future', 'past']);
    expect([...TRAVEL_WAYS].sort()).toEqual([...START_WAYS].sort());
    expect(TRAVEL_WAYS[0]).toBe('future');
  });

  it('ce qui jaillit d’une pochette est à chaque fois différent', () => {
    for (const way of START_WAYS) {
      const icons = PACKS[way].inside.map((item) => item.icon);
      expect(new Set(icons).size).toBe(icons.length);
    }
  });
});
