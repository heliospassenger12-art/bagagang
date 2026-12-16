import { orderedTripTiles, type TripTile } from './tripTiles';

const ALL: TripTile[] = ['documents', 'planning', 'wishes', 'tickets', 'itinerary', 'discover', 'transport', 'memories', 'postcards', 'montage', 'offline'];

describe('raccourcis du voyage selon le moment', () => {
  it('avant le départ : préparer', () => {
    expect(orderedTripTiles('upcoming', true).slice(1, 6)).toEqual(['planning', 'wishes', 'tickets', 'itinerary', 'offline']);
  });

  it('pendant : la journée et les alentours', () => {
    expect(orderedTripTiles('ongoing', true).slice(1, 6)).toEqual(['planning', 'itinerary', 'discover', 'transport', 'tickets']);
    // Sans « Se déplacer », le suivant remonte.
    expect(orderedTripTiles('ongoing', false).slice(1, 6)).toEqual(['planning', 'itinerary', 'discover', 'tickets', 'wishes']);
  });

  it('après : les souvenirs d’abord', () => {
    expect(orderedTripTiles('past', true).slice(1, 4)).toEqual(['memories', 'montage', 'postcards']);
  });

  it('« Documents légaux » est toujours en premier', () => {
    for (const status of ['upcoming', 'ongoing', 'past'] as const) {
      expect(orderedTripTiles(status, true)[0]).toBe('documents');
      expect(orderedTripTiles(status, false)[0]).toBe('documents');
    }
  });

  it('rien n’est jamais retiré : chaque moment garde tous les raccourcis, une seule fois', () => {
    for (const status of ['upcoming', 'ongoing', 'past'] as const) {
      expect([...orderedTripTiles(status, true)].sort()).toEqual([...ALL].sort());
      expect(orderedTripTiles(status, false)).not.toContain('transport');
      expect(orderedTripTiles(status, false)).toHaveLength(ALL.length - 1);
    }
  });
});
