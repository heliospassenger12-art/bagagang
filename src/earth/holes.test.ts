import { HoleMender } from './holes';

/** Attentes demandées, dans l'ordre ; `run` = le temps est passé. */
const mockWaits: { seconds: number; run: () => void; stopped: boolean }[] = [];
jest.mock('./dom', () => ({
  afterSeconds: (seconds: number, then: () => void) => {
    const wait = { seconds, run: then, stopped: false };
    mockWaits.push(wait);
    return () => {
      wait.stopped = true;
    };
  },
}));

type FakeTile = { state: string };

/** Une carte réduite à ses tuiles : celle qu'on oublie est redemandée au dessin suivant, comme le fait MapLibre. */
function fakeMap(tiles: Record<string, FakeTile>) {
  const load = jest.fn(async () => undefined);
  const removed: string[] = [];
  const redraw = jest.fn();
  const source = {
    _inViewTiles: { getAllIds: () => Object.keys(tiles), getTileById: (id: string) => tiles[id] },
    _removeTile: (id: string) => {
      removed.push(id);
      delete tiles[id];
    },
  };
  const map = { style: { tileManagers: { streets: source } }, getSource: () => ({ load }), _update: redraw };
  return { mender: new HoleMender(map as never), load, removed, redraw };
}

const last = () => mockWaits[mockWaits.length - 1];

beforeEach(() => {
  mockWaits.length = 0;
});

describe('les trous d’une coupure de réseau', () => {
  it('redemande la tuile perdue, et elle seule', () => {
    const tiles: Record<string, FakeTile> = { a: { state: 'errored' }, b: { state: 'loaded' }, c: { state: 'errored' } };
    const { mender, removed, redraw } = fakeMap(tiles);
    // « c » n'existe pas chez le serveur (404) : MapLibre ne l'annonce pas, on ne la redemande pas.
    mender.missed({ tile: tiles.a, sourceId: 'streets' });
    expect(removed).toEqual([]);
    last().run();
    expect(removed).toEqual(['a']);
    expect(redraw).toHaveBeenCalledTimes(1);
  });

  it('attend de plus en plus longtemps, puis repart de zéro quand il n’y a plus de trou', () => {
    const tiles: Record<string, FakeTile> = {};
    const { mender } = fakeMap(tiles);
    const waits: number[] = [];
    for (let i = 0; i < 8; i++) {
      tiles[`t${i}`] = { state: 'errored' };
      mender.missed({ tile: tiles[`t${i}`], sourceId: 'streets' });
      waits.push(last().seconds);
      last().run();
    }
    expect(waits).toEqual([3, 6, 12, 30, 60, 120, 120, 120]);
    // La tuile est sortie de l'écran avant l'essai : rien à refaire, la prochaine coupure sera vite réparée.
    mender.missed({ tile: { state: 'errored' }, sourceId: 'streets' });
    last().run();
    mender.missed({ tile: { state: 'errored' }, sourceId: 'streets' });
    expect(last().seconds).toBe(3);
  });

  it('bien plus tard, c’est une nouvelle coupure : on reprend vite', () => {
    const tiles: Record<string, FakeTile> = { a: { state: 'errored' }, b: { state: 'errored' } };
    const { mender } = fakeMap(tiles);
    const clock = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    mender.missed({ tile: tiles.a, sourceId: 'streets' });
    last().run();
    clock.mockReturnValue(1_020_000);
    mender.missed({ tile: tiles.b, sourceId: 'streets' });
    expect(last().seconds).toBe(6);
    last().run();
    clock.mockReturnValue(1_600_000);
    mender.missed({ tile: { state: 'errored' }, sourceId: 'streets' });
    expect(last().seconds).toBe(3);
    clock.mockRestore();
  });

  it('dix tuiles perdues : une seule attente', () => {
    const { mender } = fakeMap({});
    for (let i = 0; i < 10; i++) mender.missed({ tile: { state: 'errored' }, sourceId: 'streets' });
    expect(mockWaits).toHaveLength(1);
  });

  it('une source restée muette redemande son adresse', () => {
    const { mender, load, redraw } = fakeMap({});
    mender.missed({ sourceId: 'streets' });
    last().run();
    expect(load).toHaveBeenCalledTimes(1);
    expect(redraw).toHaveBeenCalledTimes(1);
  });

  it('le réseau revient : tout de suite ; sans trou, rien', () => {
    const tiles: Record<string, FakeTile> = { a: { state: 'errored' } };
    const { mender, removed, redraw } = fakeMap(tiles);
    mender.now();
    expect(redraw).not.toHaveBeenCalled();
    mender.missed({ tile: tiles.a, sourceId: 'streets' });
    const waiting = last();
    mender.now();
    expect(removed).toEqual(['a']);
    expect(waiting.stopped).toBe(true);
  });

  it('une erreur qui n’est pas une tuile ne réveille rien', () => {
    const { mender } = fakeMap({});
    mender.missed({});
    expect(mockWaits).toHaveLength(0);
  });
});
