import type { Access } from './access';
import { legAccess, mergeRides, packRides, readRides, rideFinder, ridesFromOverpass, ridesNear, spotRidesQuery, type RideNetwork } from './rides';

/** Kilomètres vers l'est depuis un point d'essai. */
const at = (east: number, north = 0) => ({ latitude: 45.9 + north / 111, longitude: 6.13 + east / 77.3 });
const NETWORK: RideNetwork = {
  stops: [
    { name: 'Gare', ...at(0) }, { name: 'Milieu', ...at(2.5) }, { name: 'Lac', ...at(5) },
    { name: 'Milieu quai B', ...at(2.55) }, { name: 'Colline', ...at(2.5, 4) },
  ],
  lines: [
    { kind: 'metro', name: '1', color: '#FFCC00', to: 'Lac', stops: [0, 1, 2] },
    { kind: 'metro', name: '1', color: '#FFCC00', to: 'Gare', stops: [2, 1, 0] },
    { kind: 'bus', name: '68', color: null, to: 'Colline', stops: [3, 4] },
  ],
};
const signs = (options: ReturnType<ReturnType<typeof rideFinder>>) =>
  options.map((option) => (option.kind === 'transit' ? option.legs.map(({ line, from, to, count }) => `${line.kind} ${line.name} ${from.name}→${to.name} (${count})`).join(' puis ') : option.kind));

describe('aller d’un endroit à un autre', () => {
  const find = rideFinder(NETWORK);

  it('tout près : à pied, rien d’autre', () => {
    expect(find(at(0), at(0.4))).toEqual([{ kind: 'walk', minutes: 6 }]);
  });

  it('la ligne directe, dans le bon sens, avec les arrêts', () => {
    const there = find(at(0.1), at(5.1));
    expect(signs(there)).toEqual(['metro 1 Gare→Lac (2)']);
    expect(there[0]).toMatchObject({ before: 2, after: 2 });
    expect(find(at(5.1), at(0.1))[0]).toMatchObject({ legs: [{ line: { to: 'Gare' } }] });
  });

  it('avec un changement quand il le faut, jamais une ligne à contresens', () => {
    expect(signs(find(at(0), at(2.5, 4)))[0]).toBe('metro 1 Gare→Milieu (1) puis bus 68 Milieu quai B→Colline (1)');
    expect(signs(find(at(2.5, 4), at(0)))).toEqual(['car']);
  });

  it('jamais une ligne qui fait marcher presque autant', () => {
    expect(signs(find(at(0.6), at(1.9)))).toEqual(['walk']);
  });

  it('mobilité réduite : jamais un arrêt qui se dit inaccessible ; ceux dont on ne sait rien restent', () => {
    const closed: RideNetwork = { ...NETWORK, stops: NETWORK.stops.map((stop) => (stop.name === 'Lac' ? { ...stop, wheelchair: 'no' } : stop)) };
    expect(signs(rideFinder(closed)(at(0.1), at(5.1)))).toEqual(['metro 1 Gare→Lac (2)']);
    expect(signs(rideFinder(closed, true)(at(0.1), at(5.1)))).toEqual(['car']);
    expect(signs(rideFinder(NETWORK, true)(at(0.1), at(5.1)))).toEqual(['metro 1 Gare→Lac (2)']);
    const change: RideNetwork = { ...NETWORK, stops: NETWORK.stops.map((stop) => (stop.name.startsWith('Milieu') ? { ...stop, wheelchair: 'no' } : stop)) };
    expect(signs(rideFinder(change, true)(at(0), at(2.5, 4)))).toEqual(['car']);
  });

  it('ce qu’on sait des deux arrêts d’un trajet', () => {
    const leg = (from?: Access, to?: Access) => ({ line: NETWORK.lines[0], count: 1, from: { ...NETWORK.stops[0], wheelchair: from }, to: { ...NETWORK.stops[1], wheelchair: to } });
    expect([legAccess(leg('yes', 'yes')), legAccess(leg('yes', 'limited')), legAccess(leg('yes')), legAccess(leg('no', 'yes'))]).toEqual(['yes', 'limited', 'unknown', 'no']);
  });

  it('sans aucune ligne : la marche si elle est raisonnable, sinon la voiture', () => {
    const none = rideFinder({ stops: [], lines: [] });
    expect(signs(none(at(0), at(1.5)))).toEqual(['walk']);
    expect(signs(none(at(0), at(9)))).toEqual(['car']);
  });
});

describe('lire un réseau', () => {
  it('le fichier d’une ville se relit à l’identique ; abîmé, il est refusé', () => {
    const back = readRides(JSON.parse(JSON.stringify(packRides(NETWORK))));
    expect(back?.lines).toEqual(NETWORK.lines);
    expect(back?.stops[2].latitude).toBeCloseTo(NETWORK.stops[2].latitude, 4);
    expect(readRides({ version: 1, stops: [['x', 'y', 0]], lines: [] })).toBeNull();
    expect(readRides({ version: 1, stops: [['x', 0, 0]], lines: [[0, '1', '', 'x', [0, 7]]] })?.lines).toEqual([]);
    expect(readRides(null)).toBeNull();
  });

  it('l’accès d’un arrêt voyage dans le fichier et se lit d’OpenStreetMap', () => {
    const pack = packRides({ ...NETWORK, stops: NETWORK.stops.map((stop, index) => (index === 0 ? { ...stop, wheelchair: 'yes' as const } : stop)) });
    const back = readRides(JSON.parse(JSON.stringify(pack)));
    expect(back?.stops.map(({ wheelchair }) => wheelchair)).toEqual(['yes', undefined, undefined, undefined, undefined]);
    expect(back?.stops[1]).not.toHaveProperty('wheelchair');
  });

  it('deux réseaux réunis : une ligne commune n’est écrite qu’une fois, les arrêts restent les bons', () => {
    const other: RideNetwork = { stops: [{ name: 'Port', ...at(8) }, { name: 'Lac', ...at(5) }], lines: [{ kind: 'boat', name: '', color: null, to: 'Lac', stops: [0, 1] }] };
    const both = mergeRides(mergeRides(NETWORK, NETWORK), other);
    expect(both.lines).toHaveLength(4);
    const boat = both.lines.find((line) => line.kind === 'boat')!;
    expect(boat.stops.map((stop) => both.stops[stop].name)).toEqual(['Port', 'Lac']);
  });

  it('on ne garde que ce qui passe à côté des endroits du séjour', () => {
    expect(ridesNear(NETWORK, [at(2.5, 4)]).lines.map((line) => line.name)).toEqual(['68']);
    expect(ridesNear(NETWORK, [at(30)])).toEqual({ stops: [], lines: [] });
  });

  const relation = (tags: object, ...refs: number[]) => ({ type: 'relation', tags: { type: 'route', ...tags }, members: refs.map((ref) => ({ type: 'node', ref, role: 'stop' })) });
  it('OpenStreetMap : les lignes de tous les jours, pas les cars de nuit ni entre pays', () => {
    const network = ridesFromOverpass({
      elements: [
        { type: 'node', id: 1, lat: 45.9, lon: 6.1, tags: { name: 'Gare' } }, { type: 'node', id: 2, lat: 45.91, lon: 6.1, tags: { name: 'Lac' } }, { type: 'node', id: 3, lat: 45.92, lon: 6.1 },
        relation({ route: 'bus', ref: '2', colour: '#f00', to: 'Campus' }, 1, 2, 3),
        relation({ route: 'bus', ref: 'N1', by_night: 'only' }, 1, 2),
        relation({ route: 'bus', ref: '700', network: 'FlixBus' }, 1, 2),
        relation({ route: 'bus', name: 'Sans numéro' }, 1, 2),
        relation({ route: 'tram', ref: 'T1' }, 1),
      ],
    });
    expect(network.lines).toEqual([{ kind: 'bus', name: '2', color: '#FF0000', to: 'Campus', stops: [0, 1] }]);
    expect(ridesFromOverpass('panne')).toEqual({ stops: [], lines: [] });
  });

  it('le logement part arrondi à un kilomètre, les lieux publics à cent mètres', () => {
    const query = spotRidesQuery([{ latitude: 45.89876, longitude: 6.12345 }, { latitude: 45.91234, longitude: 6.14567, home: true }]);
    expect(query).toContain('(around:650,45.899,6.123)');
    expect(query).toContain('(around:1200,45.91,6.15)');
    expect(query).not.toMatch(/45\.912|6\.1457/);
  });
});
