import { orderedTripTiles, type TripTile } from './tripTiles';

const ALL: TripTile[] = ['planning', 'tickets', 'discover', 'transport', 'memories'];

describe('raccourcis du voyage selon le moment', () => {
  it('avant le départ : préparer', () => {
    expect(orderedTripTiles('upcoming', true).slice(0, 2)).toEqual(['planning', 'tickets']);
  });

  it('pendant : la journée et les alentours', () => {
    expect(orderedTripTiles('ongoing', true).slice(0, 3)).toEqual(['planning', 'discover', 'transport']);
    // Sans « Se déplacer », le suivant remonte.
    expect(orderedTripTiles('ongoing', false).slice(0, 3)).toEqual(['planning', 'discover', 'tickets']);
  });

  it('après : les souvenirs d’abord', () => {
    expect(orderedTripTiles('past', true)[0]).toBe('memories');
  });

  it('rien n’est jamais retiré : chaque moment garde tous les raccourcis, une seule fois', () => {
    for (const status of ['upcoming', 'ongoing', 'past'] as const) {
      expect([...orderedTripTiles(status, true)].sort()).toEqual([...ALL].sort());
      expect(orderedTripTiles(status, false)).not.toContain('transport');
      expect(orderedTripTiles(status, false)).toHaveLength(ALL.length - 1);
    }
  });
});
