import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { decodeRails, nearestStation, railPath, railRoute, stationByCode, type RailPoint, type Rails } from './rails';

// ---------------------------------------------------------------------------
// Un petit réseau fabriqué ici : points en 1e-4 degré, latitude puis longitude
// ---------------------------------------------------------------------------

type Spot = [lat: number, lon: number];

/** Écrit un tracé compact, comme `encode` dans docs/radar/rails.py. */
function line(from: Spot, ...points: Spot[]): string {
  let out = '';
  let last = from;
  for (const point of points) {
    for (const axis of [0, 1] as const) {
      const move = point[axis] - last[axis];
      let value = move < 0 ? ~(move << 1) : move << 1;
      for (; value >= 32; value >>= 5) out += String.fromCharCode((32 | (value & 31)) + 63);
      out += String.fromCharCode(value + 63);
    }
    last = point;
  }
  return out;
}

/** Chaque nœud a deux côtés : ici, « ouest » et « est ». */
const west = (node: number) => 2 * node;
const east = (node: number) => 2 * node + 1;

const OUEST = '10000001';
const EST = '10000002';
const BRANCHE = '10000003';
const LOIN = '10000004';
const SEULE = '10000005';
const DEUX_QUAIS = '10000006';

const SPOTS: Spot[] = [
  [480000, 20000], // 0 : gare de l'Ouest
  [480000, 21000], // 1 : bifurcation ouest
  [480000, 29000], // 2 : bifurcation est
  [480000, 30000], // 3 : gare de l'Est
  [479000, 22000], // 4 : au bout d'un embranchement
  [480200, 20000], // 5 : tout près de l'Ouest, mais au bout d'une ligne de 90 km
  [470000, 20000], // 6 : sans voie
  [480000, 32000], // 7 : après l'Est
];

const small = () => ({
  v: 1,
  date: '2026-12-26',
  source: 'fabriqué pour ce test',
  nodes: SPOTS.flatMap(([lat, lon], i) => (i === 0 ? [lat, lon] : [lat - SPOTS[i - 1][0], lon - SPOTS[i - 1][1]])),
  edges: [
    [east(0), west(1), 100, ''],
    // Entre les deux bifurcations : tout droit à 80 km/h, ou plus long de moitié, à 300 km/h.
    [east(1), west(2), 80, ''],
    [east(1), west(2), 300, line(SPOTS[1], [482500, 25000]), 1],
    [east(2), west(3), 100, ''],
    // L'embranchement rejoint la bifurcation ouest du côté est.
    [east(1), west(4), 100, line(SPOTS[1], [479500, 21800])],
    [east(5), west(0), 100, line(SPOTS[5], [484000, 20000], [484000, 19000])],
    [east(3), west(7), 100, ''],
  ] as unknown[],
  stations: {
    [OUEST]: ['Ouest', 0],
    [EST]: ['Est', 3],
    [BRANCHE]: ['Branche', 4],
    [LOIN]: ['Loin par les rails', 5],
    [SEULE]: ['Seule', 6],
    [DEUX_QUAIS]: ['Deux quais', 6, 7],
  } as Record<string, unknown>,
  quick: [] as unknown,
  slow: [] as unknown,
});

function read(raw: unknown): Rails {
  const rails = decodeRails(raw);
  if (!rails) throw new Error('réseau illisible');
  return rails;
}

const north = (path: RailPoint[] | null) => Math.max(...(path ?? []).map(([, lat]) => lat));

describe('la lecture du réseau', () => {
  it('retrouve les gares, à leur place', () => {
    const rails = read(small());
    expect(rails.date).toBe('2026-12-26');
    expect(rails.stations.size).toBe(6);
    expect(stationByCode(rails, EST)).toEqual({ code: EST, name: 'Est', lat: 48, lon: 3 });
    expect(stationByCode(rails, '99999999')).toBeNull();
  });

  it.each([
    ['rien', null],
    ['un texte', '{"v":1}'],
    ['un tableau', []],
    ['une autre version', { ...small(), v: 2 }],
    ['un fichier sans date', { ...small(), date: undefined }],
    ['un fichier sans nœuds', { ...small(), nodes: undefined }],
    ['une latitude sans longitude', { ...small(), nodes: small().nodes.slice(0, -1) }],
    ['un nœud à virgule', { ...small(), nodes: [480000.5, ...small().nodes.slice(1)] }],
    ['un nœud hors de la Terre', { ...small(), nodes: [4800000, ...small().nodes.slice(1)] }],
    ['une arête vers un nœud inconnu', { ...small(), edges: [[east(0), west(8), 100, '']] }],
    ['une arête sans vitesse', { ...small(), edges: [[east(0), west(1), 0, '']] }],
    ['un tracé coupé', { ...small(), edges: [[east(0), west(1), 100, line(SPOTS[0], [480100, 20500]).slice(0, -1)]] }],
    ['une arête qui n’en est pas une', { ...small(), edges: ['0-1'] }],
    ['des gares en liste', { ...small(), stations: [] }],
    ['une gare sans nœud', { ...small(), stations: { [OUEST]: ['Ouest'] } }],
    ['une gare sur un nœud inconnu', { ...small(), stations: { [OUEST]: ['Ouest', 8] } }],
    ['un fichier sans les trains ordinaires sur ligne rapide', { ...small(), quick: undefined }],
    ['un fichier sans les TGV sur ligne ordinaire', { ...small(), slow: undefined }],
  ])('refuse %s', (_name, raw) => {
    expect(decodeRails(raw)).toBeNull();
  });

  it('trouve la gare la plus proche, si elle n’est pas trop loin', () => {
    const rails = read(small());
    expect(nearestStation(rails, 48.001, 2.97, 5)?.code).toBe(EST);
    expect(nearestStation(rails, 48.001, 2.97, 1)).toBeNull();
  });
});

describe('le chemin entre deux gares', () => {
  it('prend le plus rapide, pas le plus court', () => {
    const rails = read(small());
    const route = railRoute(rails, OUEST, EST);
    expect(route?.points).toEqual([
      [2, 48],
      [2.1, 48],
      [2.5, 48.25],
      [2.9, 48],
      [3, 48],
    ]);
    // 15 km à 100 km/h (9 min) et 81 km à 300 km/h (16 min) ; tout droit, il en faudrait 54.
    expect(route?.km).toBeGreaterThan(95);
    expect(route?.km).toBeLessThan(97);
    expect((route?.seconds.at(-1) ?? 0) / 60).toBeCloseTo(25.2, 0);
    expect(railPath(rails, OUEST, EST)).toEqual(route?.points);
  });

  it('dit le temps à chaque point : lent avant la bifurcation, rapide après', () => {
    const { points, seconds } = railRoute(read(small()), OUEST, EST) ?? { points: [], seconds: [] };
    expect(seconds).toHaveLength(points.length);
    expect(seconds[0]).toBe(0);
    // 7,4 km à 100 km/h, puis 40,7 km à 300 km/h.
    expect(seconds[1]).toBeCloseTo(268, 0);
    expect(seconds[2] - seconds[1]).toBeLessThan(500);
    seconds.slice(1).forEach((time, i) => expect(time).toBeGreaterThan(seconds[i]));
  });

  it('garde un train ordinaire sur sa ligne, sauf là où il prend vraiment la ligne à grande vitesse', () => {
    expect(north(railPath(read(small()), OUEST, EST, { highSpeed: false }))).toBe(48);
    const rails = read({ ...small(), quick: [`${OUEST}-${EST}`] });
    expect(north(railPath(rails, OUEST, EST, { highSpeed: false }))).toBe(48.25);
    expect(north(railPath(rails, EST, OUEST, { highSpeed: false }))).toBe(48.25);
  });

  it('laisse un TGV sur la ligne ordinaire là où ses horaires le disent', () => {
    const rails = read({ ...small(), slow: [`${OUEST}-${EST}`] });
    expect(north(railPath(rails, OUEST, EST))).toBe(48);
    expect(north(railPath(rails, EST, OUEST, { highSpeed: true }))).toBe(48);
    // Et rien ne change pour un train ordinaire.
    expect(north(railPath(rails, OUEST, EST, { highSpeed: false }))).toBe(48);
  });

  it('revient par où il est venu', () => {
    const rails = read(small());
    const [out, back] = [railRoute(rails, OUEST, EST), railRoute(rails, EST, OUEST)];
    expect(back?.points).toEqual([...(out?.points ?? [])].reverse());
    expect(back?.km).toBe(out?.km);
    expect(back?.seconds[0]).toBe(0);
    expect(back?.seconds.at(-1)).toBe(out?.seconds.at(-1));
  });

  it('ne fait pas demi-tour sur un aiguillage', () => {
    const rails = read(small());
    expect(railPath(rails, BRANCHE, OUEST)).toHaveLength(4);
    // Vers l'est, il faudrait arriver à la bifurcation, s'arrêter et repartir en arrière.
    expect(railPath(rails, BRANCHE, EST)).toBeNull();
  });

  it('part du bon quai quand une gare en a plusieurs', () => {
    const rails = read(small());
    expect(railPath(rails, EST, DEUX_QUAIS)).toEqual([
      [3, 48],
      [3.2, 48],
    ]);
    // Sa place est celle du quai le plus fréquenté, écrit en premier.
    expect(stationByCode(rails, DEUX_QUAIS)).toMatchObject({ lat: 47, lon: 2 });
  });

  it('préfère ne rien dire qu’un détour faux', () => {
    const rails = read(small());
    expect(railPath(rails, LOIN, OUEST)).toBeNull();
    expect(railPath(rails, SEULE, OUEST)).toBeNull();
    expect(railPath(rails, OUEST, '99999999')).toBeNull();
    expect(railPath(rails, OUEST, OUEST)).toBeNull();
  });

  it('ne cherche qu’une fois', () => {
    const rails = read(small());
    expect(railPath(rails, OUEST, EST)).toBe(railPath(rails, OUEST, EST));
    expect(railPath(rails, EST, OUEST)).toBe(railPath(rails, EST, OUEST));
    // Les deux sortes de trains ne se mélangent pas.
    expect(north(railPath(rails, OUEST, EST, { highSpeed: false }))).toBe(48);
    expect(north(railPath(rails, OUEST, EST))).toBe(48.25);
  });
});

// ---------------------------------------------------------------------------
// Le vrai fichier
// ---------------------------------------------------------------------------

describe('public/radar/rails.json', () => {
  const text = readFileSync(join(__dirname, '../../public/radar/rails.json'), 'utf8');
  const rails = read(JSON.parse(text));

  const code = (name: string) => {
    const found = [...rails.stations.values()].filter((station) => station.name === name);
    expect(found.map((station) => station.name)).toEqual([name]);
    return found[0].code;
  };
  const km = (a: RailPoint, b: RailPoint) => Math.hypot(b[1] - a[1], (b[0] - a[0]) * Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180)) * 111.195;
  /** Distance entre une gare et le tracé, en kilomètres. */
  const off = (path: RailPoint[] | null, name: string) => {
    const station = stationByCode(rails, code(name));
    if (!path || !station) throw new Error(`pas de chemin, ou pas de gare ${name}`);
    const wide = Math.cos((station.lat * Math.PI) / 180);
    return Math.min(
      ...path.slice(1).map((b, i) => {
        const [x, y] = [(path[i][0] - station.lon) * wide, path[i][1] - station.lat];
        const [dx, dy] = [(b[0] - path[i][0]) * wide, b[1] - path[i][1]];
        const t = Math.max(0, Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(x + dx * t, y + dy * t) * 111.195;
      }),
    );
  };
  /** Combien de fois le vol d'oiseau. */
  const detour = (from: string, to: string, highSpeed = true) => {
    const route = railRoute(rails, code(from), code(to), { highSpeed });
    return route ? route.km / km(route.points[0], route.points[route.points.length - 1]) : NaN;
  };

  it('reste léger', () => {
    expect(text.length).toBeLessThan(450 * 1024);
    expect(rails.stations.size).toBeGreaterThan(2000);
  });

  it('Paris-Est → Strasbourg : un TGV prend la ligne à grande vitesse', () => {
    const route = railRoute(rails, code('Paris Est'), code('Strasbourg'));
    for (const name of ['Champagne-Ardenne TGV', 'Meuse TGV', 'Lorraine TGV']) expect(off(route?.points ?? null, name)).toBeLessThan(0.3);
    expect(off(route?.points ?? null, 'Nancy')).toBeGreaterThan(10);
    expect(detour('Paris Est', 'Strasbourg')).toBeLessThan(1.15);
    // À la vitesse de la ligne tout du long : plus de 250 km/h de moyenne.
    expect((route?.km ?? 0) / ((route?.seconds.at(-1) ?? 0) / 3600)).toBeGreaterThan(250);
  });

  it('Paris-Est → Strasbourg : un train ordinaire passe par Nancy', () => {
    const route = railRoute(rails, code('Paris Est'), code('Strasbourg'), { highSpeed: false });
    for (const name of ['Épernay', 'Châlons-en-Champagne', 'Bar-le-Duc', 'Nancy', 'Saverne']) expect(off(route?.points ?? null, name)).toBeLessThan(0.5);
    expect(off(route?.points ?? null, 'Meuse TGV')).toBeGreaterThan(5);
  });

  it('Paris → Marseille : par la vallée du Rhône, sans entrer dans Lyon', () => {
    const path = railPath(rails, code('Paris Gare de Lyon Hall 1 - 2'), code('Marseille Saint-Charles'));
    for (const name of ['Le Creusot-TGV', 'Lyon Saint-Exupéry TGV', 'Valence TGV Rhône-Alpes Sud', 'Avignon TGV', 'Aix-en-Provence TGV']) {
      expect(off(path, name)).toBeLessThan(0.5);
    }
    expect(off(path, 'Lyon Part Dieu')).toBeGreaterThan(5);
  });

  it('Turin → Milan : les TGV restent sur la ligne ordinaire, où ils mettent plus de 50 minutes', () => {
    const route = railRoute(rails, code('Turin Porta Susa'), code('MILANO PORTA GARIBALDI'));
    expect((route?.seconds.at(-1) ?? 0) / 60).toBeGreaterThan(50);
    expect(detour('Turin Porta Susa', 'MILANO PORTA GARIBALDI')).toBeLessThan(1.2);
  });

  it.each([
    ['Paris Montparnasse Hall 1 - 2', 'Bordeaux Saint-Jean', true],
    ['Paris Montparnasse Hall 1 - 2', 'Rennes', true],
    ['Paris Gare de Lyon Hall 1 - 2', 'Lyon Part Dieu', true],
    ['Paris Gare du Nord', 'Lille Flandres', true],
    ['Toulouse Matabiau', 'Carcassonne', false],
    ['Les Aubrais', 'Montauban Ville Bourbon', false],
  ])('%s → %s : une longueur vraisemblable', (from, to, highSpeed) => {
    expect(detour(from, to, highSpeed)).toBeGreaterThan(1);
    expect(detour(from, to, highSpeed)).toBeLessThan(1.25);
  });

  it('pose chaque gare sur les voies : aucune n’est seule', () => {
    const { graph } = rails;
    const lonely = [...rails.nodes].filter(([, nodes]) => nodes.some((node) => graph.exitsAt[2 * node] === graph.exitsAt[2 * node + 2]));
    expect(lonely).toEqual([]);
  });
});
