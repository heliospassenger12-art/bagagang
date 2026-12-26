import { decodePolyline, inFrance, readRoad, simplify } from './roadRoute';
import type { PathPoint } from './journeyPath';

/** L'inverse de `decodePolyline`, pour fabriquer des réponses. */
function encode(points: readonly PathPoint[]): string {
  let [text, lat, lon] = ['', 0, 0];
  const write = (value: number) => {
    let rest = value < 0 ? ~(value << 1) : value << 1;
    while (rest >= 32) {
      text += String.fromCharCode((32 | (rest & 31)) + 63);
      rest >>= 5;
    }
    text += String.fromCharCode(rest + 63);
  };
  for (const point of points) {
    const [y, x] = [Math.round(point[1] * 1e5), Math.round(point[0] * 1e5)];
    write(y - lat);
    write(x - lon);
    [lat, lon] = [y, x];
  }
  return text;
}

const LYON: PathPoint = [4.84, 45.76];
const MACON: PathPoint = [4.83, 46.31];
const winding: PathPoint[] = Array.from({ length: 200 }, (_, i) => [4.84 + Math.sin(i / 12) * 0.05, 45.76 + (i * 0.55) / 199]);

it('lit le tracé compact de l’exemple connu', () => {
  expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([[-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252]]);
});

it('un tracé coupé ou absurde ne donne rien', () => {
  expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`')).toEqual([]);
  expect(decodePolyline('\u0001\u0002')).toEqual([]);
});

it('garde les virages, retire les points inutiles', () => {
  const straight: PathPoint[] = Array.from({ length: 50 }, (_, i) => [2 + i / 100, 48]);
  expect(simplify(straight, 0.05)).toEqual([straight[0], straight[49]]);
  const line = simplify(winding, 0.2);
  expect(line.length).toBeGreaterThan(8);
  expect(line.length).toBeLessThan(60);
});

describe('la réponse du service', () => {
  it('part de la ville et arrive à la ville', () => {
    const road = readRoad({ geometry: encode(winding) }, LYON, MACON)!;
    expect(road[0]).toEqual(LYON);
    expect(road[road.length - 1]).toEqual(MACON);
    expect(road.length).toBeGreaterThan(8);
  });

  it('relie une ville juste derrière la frontière', () => {
    const luxembourg: PathPoint = [6.13, 49.61];
    const strasbourg: PathPoint = [7.75, 48.58];
    const road = readRoad({ geometry: encode([[6.16, 49.5], [6.18, 49.12], [7.75, 48.58]]) }, luxembourg, strasbourg)!;
    expect(road[0]).toEqual(luxembourg);
    expect(road).toHaveLength(4);
  });

  it('refuse une route qui s’arrête en chemin', () => {
    expect(readRoad({ geometry: encode([[7.75, 48.58], [8.23, 48.97]]) }, [7.75, 48.58], [13.4, 52.52])).toBeNull();
    expect(readRoad({ geometry: encode(winding.slice(0, 150)) }, LYON, MACON)).toBeNull();
  });

  it('une réponse tordue, tout en zigzags, ne bloque pas le téléphone', () => {
    // Des dents de plus en plus courtes : le pire cas du tri, une minute sans limite.
    const saw: PathPoint[] = Array.from({ length: 20_000 }, (_, i) => [2 + i * 1e-5, 45 + (i % 2 ? (20_000 - i) * 2e-5 : 0)]);
    const before = Date.now();
    const road = readRoad({ geometry: encode(saw) }, saw[0], saw[saw.length - 1]);
    expect(Date.now() - before).toBeLessThan(5000);
    expect(road?.length ?? 0).toBeLessThanOrEqual(900);
  });

  it('refuse ce qui n’est pas une route', () => {
    for (const json of [null, {}, { error: { message: ' No path found ' } }, { geometry: 12 }, { geometry: '' }, { geometry: 'x'.repeat(700_000) }]) {
      expect(readRoad(json, LYON, MACON)).toBeNull();
    }
  });
});

it('ne demande que ce que le service connaît', () => {
  expect(inFrance(LYON, [6.13, 49.61], [8.74, 41.92])).toBe(true);
  expect(inFrance(LYON, [13.4, 52.52])).toBe(false);
});
