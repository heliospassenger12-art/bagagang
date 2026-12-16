import { MAIN_TILE_COUNT, orderedTripTiles, type TripTile } from './tripTiles';

const ALL: TripTile[] = ['planning', 'wishes', 'tickets', 'itinerary', 'discover', 'transport', 'memories', 'postcards', 'montage', 'offline'];

describe('raccourcis du voyage selon le moment', () => {
  it('avant le départ : préparer', () => {
    expect(orderedTripTiles('upcoming', true).slice(0, MAIN_TILE_COUNT)).toEqual(['planning', 'wishes', 'tickets', 'itinerary', 'offline']);
  });

  it('pendant : la journée et les alentours', () => {
    expect(orderedTripTiles('ongoing', true).slice(0, MAIN_TILE_COUNT)).toEqual(['planning', 'itinerary', 'discover', 'transport', 'tickets']);
    // Sans « Se déplacer », le suivant remonte.
    expect(orderedTripTiles('ongoing', false).slice(0, MAIN_TILE_COUNT)).toEqual(['planning', 'itinerary', 'discover', 'tickets', 'wishes']);
  });

  it('après : les souvenirs d’abord', () => {
    expect(orderedTripTiles('past', true).slice(0, 3)).toEqual(['memories', 'montage', 'postcards']);
  });

  it('rien n’est jamais retiré : chaque moment garde tous les raccourcis, une seule fois', () => {
    for (const status of ['upcoming', 'ongoing', 'past'] as const) {
      expect([...orderedTripTiles(status, true)].sort()).toEqual([...ALL].sort());
      expect(orderedTripTiles(status, false)).not.toContain('transport');
      expect(orderedTripTiles(status, false)).toHaveLength(ALL.length - 1);
    }
  });
});
