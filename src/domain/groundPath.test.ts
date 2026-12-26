import { GLOBE_WORLD } from '@/data/globe/world';

import { coastsOf, groundPath, type Surface } from './groundPath';
import { journeyLine, type PathPoint } from './journeyPath';
import type { Journey, JourneyVehicle } from './journey';

const coasts = coastsOf(GLOBE_WORLD.high);
const PLACES = {
  marseille: [5.37, 43.3],
  tunis: [10.18, 36.81],
  nice: [7.27, 43.7],
  bastia: [9.45, 42.7],
  ajaccio: [8.74, 41.92],
  paris: [2.35, 48.86],
  luxembourg: [6.13, 49.61],
  prague: [14.42, 50.09],
  genoa: [8.93, 44.41],
  palermo: [13.36, 38.12],
  pisa: [10.4, 43.72],
  bari: [16.87, 41.12],
  venise: [12.32, 45.44],
} as const;

const curveOf = (vehicle: JourneyVehicle, from: keyof typeof PLACES, to: keyof typeof PLACES): PathPoint[] => {
  const place = (name: keyof typeof PLACES) => ({ name, longitude: PLACES[name][0], latitude: PLACES[name][1], timezone: 'Europe/Paris' });
  return journeyLine({ vehicle, from: place(from), to: place(to) } as Journey);
};

/** À terre ? Un rayon vers l'ouest coupe les côtes un nombre impair de fois. */
function onLand([lon, lat]: PathPoint): boolean {
  let cuts = 0;
  for (const coast of coasts) {
    for (let i = 2; i < coast.length; i += 2) {
      const [x1, y1, x2, y2] = [coast[i - 2], coast[i - 1], coast[i], coast[i + 1]];
      if (y1 > lat !== y2 > lat && x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1) < lon) cuts++;
    }
  }
  return cuts % 2 === 1;
}

/** Part du chemin du bon côté de la côte. */
function share(line: readonly PathPoint[], surface: Surface): number {
  let [good, all] = [0, 0];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    for (let k = 0; k < 20; k++) {
      const point: PathPoint = [a[0] + ((b[0] - a[0]) * k) / 20, a[1] + ((b[1] - a[1]) * k) / 20];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      all += length;
      if (onLand(point) === (surface === 'land')) good += length;
    }
  }
  return good / all;
}

describe('un bateau reste en mer', () => {
  it('connaît la terre et la mer', () => {
    expect(onLand(PLACES.paris)).toBe(true);
    expect(onLand([6, 42])).toBe(false);
  });

  it('une traversée sans obstacle garde sa courbe', () => {
    expect(groundPath(coasts, curveOf('boat', 'venise', 'bari'), 'sea')).toBeNull();
  });

  it('de Nice à Bastia, il passe la pointe du Cap Corse au lieu de le traverser', () => {
    const path = groundPath(coasts, curveOf('boat', 'nice', 'bastia'), 'sea')!;
    expect(share(path, 'sea')).toBeGreaterThan(0.9);
    expect(Math.max(...path.map(([lon]) => lon))).toBeGreaterThan(9.5);
  });

  it.each([
    ['marseille', 'tunis'],
    ['genoa', 'palermo'],
    ['bastia', 'ajaccio'],
  ] as const)('de %s à %s, il contourne les côtes', (from, to) => {
    const curve = curveOf('boat', from, to);
    // `null` : la courbe évite déjà la terre.
    const path = groundPath(coasts, curve, 'sea') ?? curve;
    expect(path[0]).toEqual(PLACES[from].map((degrees) => expect.closeTo(degrees, 6)));
    expect(path[path.length - 1]).toEqual(PLACES[to].map((degrees) => expect.closeTo(degrees, 6)));
    expect(share(path, 'sea')).toBeGreaterThan(0.93);
  });
});

describe('une voiture reste à terre', () => {
  it('au milieu des terres, la courbe suffit', () => {
    expect(groundPath(coasts, curveOf('car', 'luxembourg', 'prague'), 'land')).toBeNull();
  });

  it('de Nice à Pise, elle suit la côte par Gênes', () => {
    const path = groundPath(coasts, curveOf('car', 'nice', 'pisa'), 'land')!;
    expect(share(path, 'land')).toBeGreaterThan(0.85);
    expect(Math.max(...path.map(([, lat]) => lat))).toBeGreaterThan(44.1);
  });

  it('de Corse, elle traverse la mer au plus court', () => {
    const path = groundPath(coasts, curveOf('car', 'ajaccio', 'paris'), 'land')!;
    expect(share(path, 'land')).toBeGreaterThan(0.7);
  });
});

it('de l’autre côté du monde, on garde la courbe', () => {
  expect(groundPath(coasts, [[170, -40], [-170, -20]], 'sea')).toBeNull();
});
