import { tripTileGroups } from './tripTiles';

describe('raccourcis de la page Voyage', () => {
  it('avant et pendant : préparer d’abord', () => {
    for (const status of ['upcoming', 'ongoing'] as const) {
      expect(tripTileGroups(status, true).map((group) => group.key)).toEqual(['prepare', 'keep']);
    }
  });

  it('après : les souvenirs d’abord', () => {
    expect(tripTileGroups('past', true)[0]?.key).toBe('keep');
  });

  it('rien n’est jamais caché ni répété ; seuls les transports dépendent du voyage', () => {
    for (const status of ['upcoming', 'ongoing', 'past'] as const) {
      const all = tripTileGroups(status, true).flatMap((group) => group.tiles);
      expect(new Set(all).size).toBe(8);
      expect(all).toHaveLength(8);
      expect(tripTileGroups(status, false).flatMap((group) => group.tiles).sort()).toEqual(all.filter((tile) => tile !== 'transport').sort());
    }
  });
});
