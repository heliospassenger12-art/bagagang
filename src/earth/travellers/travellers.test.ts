import type { EarthTraveller } from '../protocol';
import { CLEAR, sceneLight, skyAt } from './light';
import { Pile } from './pile';
import { aboveClouds, bodyOf, LENGTH, type Ride, Rides, shotOf, SMALL } from './rides';
import { invert, leaned, type Base } from './space';
import { distanceBetween, headingBetween, Track, type TrackPoint } from './track';

const HOUR = 3_600_000;
const T0 = Date.parse('2026-12-26T12:00:00Z');
/** Ajaccio → au-dessus des Alpes → Luxembourg. */
const flight: TrackPoint[] = [
  [8.8, 41.92, 0, T0],
  [8.4, 43.5, 11000, T0 + 0.4 * HOUR],
  [6.6, 48.6, 11000, T0 + 1.2 * HOUR],
  [6.2, 49.62, 0, T0 + 1.6 * HOUR],
];
const plane: EarthTraveller = { id: 'ami', kind: 'plane', track: flight, color: '#0A7E8C', label: 'Ami' };

describe('chemin daté', () => {
  const track = new Track(flight);

  it('attend au départ, s’arrête à l’arrivée, avance entre les deux', () => {
    expect(track.distanceAt(T0 - HOUR)).toBe(0);
    expect(track.distanceAt(T0 + 9 * HOUR)).toBe(track.length);
    const half = track.placeAt(track.distanceAt(T0 + 0.8 * HOUR));
    expect(half.lon).toBeCloseTo(7.5, 2);
    expect(half.metres).toBe(11000);
    expect(track.length / 1000).toBeGreaterThan(850);
    expect(track.length / 1000).toBeLessThan(900);
    expect(track.top).toBe(11000);
  });

  it('bouge seulement pendant le trajet, pas à un arrêt', () => {
    const stop = new Track([[0, 45, 0, 0], [1, 45, 0, HOUR], [1, 45, 0, 1.2 * HOUR], [2, 45, 0, 2 * HOUR]]);
    expect([-1000 * 60, 0.5 * HOUR, 1.1 * HOUR, 1.5 * HOUR, 3 * HOUR].map((ms) => stop.movingAt(ms))).toEqual([false, true, false, true, false]);
    // Deux points au même endroit ne font pas d'erreur de calcul.
    expect(stop.placeAt(stop.distanceAt(1.1 * HOUR)).lon).toBeCloseTo(1, 9);
  });

  it('regarde où il va, et prolonge tout droit au-delà des bouts', () => {
    expect(headingBetween({ lon: 0, lat: 0 }, { lon: 0, lat: 1 })).toBeCloseTo(0);
    expect(headingBetween({ lon: 0, lat: 0 }, { lon: 1, lat: 0 })).toBeCloseTo(90);
    expect(track.headingAt(0, 1000)).toBeCloseTo(headingBetween({ lon: 8.8, lat: 41.92 }, { lon: 8.4, lat: 43.5 }), 0);
    const straight = new Track([[0, 0, 0, 0], [1, 0, 0, HOUR]]);
    expect(straight.placeAt(-straight.length / 10).lon).toBeCloseTo(-0.1);
    expect(straight.placeAt(straight.length * 1.1).lon).toBeCloseTo(1.1);
  });

  it('passe de l’autre côté du Pacifique sans faire le tour du monde', () => {
    const pacific = new Track([[179, -17, 0, 0], [-179, -17, 0, HOUR]]);
    expect(pacific.length / 1000).toBeCloseTo(distanceBetween({ lon: 0, lat: -17 }, { lon: 2, lat: -17 }) / 1000, 3);
    expect(pacific.placeAt(pacific.length / 2).lon).toBeCloseTo(180);
  });

  it('retrouve l’endroit du chemin le plus proche d’un point', () => {
    const half = track.placeAt(track.length / 2);
    const near = track.nearest({ lon: half.lon + 0.05, lat: half.lat });
    expect(near.away).toBeLessThan(5000);
    expect(Math.abs(near.distance - track.length / 2)).toBeLessThan(3000);
    expect(track.nearest({ lon: 9.5, lat: 40 }).distance).toBe(0);
    const pacific = new Track([[179, -17, 0, 0], [-179, -17, 0, HOUR]]);
    expect(pacific.nearest({ lon: -179.5, lat: -17 }).distance / pacific.length).toBeCloseTo(0.75, 2);
    expect(new Track([]).nearest({ lon: 0, lat: 0 }).away).toBe(Infinity);
  });

  it('un seul point, ou aucun : rien ne casse', () => {
    for (const points of [[], [[5, 45, 0, T0]]] as TrackPoint[][]) {
      const still = new Track(points);
      expect(still.length).toBe(0);
      expect(still.movingAt(T0)).toBe(false);
      expect(Number.isFinite(still.headingAt(0, 100))).toBe(true);
    }
  });
});

describe('ciel d’un voyageur', () => {
  const rainy = { at: T0, clouds: 1, rain: 1, snow: 0, fog: 0, storm: 0 };

  it('le temps change en douceur d’une heure à l’autre ; sans relevé, ciel dégagé', () => {
    expect(skyAt(undefined, T0)).toBe(CLEAR);
    expect(skyAt([], T0)).toBe(CLEAR);
    const hours = [{ ...rainy, clouds: 0, rain: 0 }, { ...rainy, at: T0 + HOUR }];
    expect(skyAt(hours, T0 + HOUR / 2)).toMatchObject({ clouds: 0.5, rain: 0.5 });
    expect(skyAt(hours, T0 - HOUR).rain).toBe(0);
    expect(skyAt(hours, T0 + 9 * HOUR).rain).toBe(1);
  });

  it('nuit : étoiles et phares ; au-dessus des nuages, le ciel reste clair malgré la pluie d’en bas', () => {
    expect(sceneLight(40, CLEAR, 0)).toMatchObject({ lit: 0, stars: 0, cover: 0 });
    expect(sceneLight(-20, CLEAR, 0)).toMatchObject({ lit: 1, stars: 1 });
    expect(sceneLight(40, rainy, 0).cover).toBeGreaterThan(0.9);
    expect(sceneLight(40, rainy, 0).lit).toBeGreaterThan(0.4);
    expect(sceneLight(40, rainy, 1)).toMatchObject({ cover: 0, lit: 0 });
  });
});

describe('voyageurs en route', () => {
  const rides = new Rides();
  rides.clock = { from: T0 + 0.8 * HOUR, at: Date.now(), speed: 0 };

  it('place chacun d’après l’heure jouée, et le garde quand la liste se complète', () => {
    rides.update([plane]);
    rides.frame(1000, false);
    const ride = rides.find('ami')!;
    expect(ride.lon).toBeCloseTo(7.5, 2);
    expect(ride.moving).toBe(true);
    expect(ride.lift).toBeGreaterThan(0);
    const { track } = ride;
    ride.alpha = 1;
    rides.update([{ ...plane, label: 'Autre' }, { id: 'train', kind: 'train', track: [[2.35, 48.85, 0, T0], [7.75, 48.58, 0, T0 + 2 * HOUR]], color: '#F2603F' }, { ...plane, id: 'vide', track: [] }]);
    // Même chemin : ni recalculé, ni réapparu ; sans chemin : pas dessiné.
    expect(rides.find('ami')).toMatchObject({ track, alpha: 1 });
    expect(rides.size).toBe(2);
    expect(rides.find('vide')).toBeUndefined();
  });

  it('un retard annoncé : il glisse le long de son chemin vers sa nouvelle place', () => {
    const list = new Rides();
    const train = (late: number): EarthTraveller => ({ id: 't', kind: 'train', small: true, color: '#F2603F', track: [[2, 48, 0, T0], [3, 48, 0, T0 + HOUR], [3, 47, 0, T0 + 2 * HOUR + late]] });
    list.clock = { from: T0 + 1.5 * HOUR, at: Date.now(), speed: 0 };
    const time = jest.spyOn(performance, 'now').mockReturnValue(1000);
    list.update([train(0)]);
    list.frame(100, false);
    expect(list.find('t')!.lat).toBeCloseTo(47.5, 2);
    const { track } = list.find('t')!;
    // La même liste, réécrite : rien ne change.
    list.update([JSON.parse(JSON.stringify(train(0))) as EarthTraveller]);
    expect(list.find('t')!).toMatchObject({ track, slide: null });
    list.update([train(0.5 * HOUR)]);
    list.frame(100, false);
    expect(list.find('t')!.lat).toBeCloseTo(47.5, 2);
    expect(list.wait(false)).toBe(33);
    time.mockReturnValue(1800);
    list.frame(100, false);
    const { lon, lat } = list.find('t')!;
    expect(lon).toBeCloseTo(3, 5);
    expect(lat).toBeGreaterThan(47.55);
    expect(lat).toBeLessThan(47.65);
    time.mockReturnValue(3000);
    list.frame(100, false);
    expect(list.find('t')!).toMatchObject({ slide: null });
    expect(list.find('t')!.lat).toBeCloseTo(47.667, 2);
    // Un tout autre chemin : rien ne le relie à l'ancien.
    list.update([{ ...train(0), track: [[-4, 48, 0, T0], [-3, 48, 0, T0 + 3 * HOUR]] }]);
    expect(list.find('t')!.slide).toBeNull();
    time.mockRestore();
  });

  it('l’heure jouée avance à la vitesse demandée', () => {
    const clocked = new Rides();
    clocked.clock = { from: T0, at: Date.now() - 2000, speed: 60 };
    expect(clocked.now() - T0).toBeGreaterThanOrEqual(120_000);
    expect(clocked.now() - T0).toBeLessThan(126_000);
    clocked.clock = null;
    expect(Math.abs(clocked.now() - Date.now())).toBeLessThan(50);
  });

  it('ne redessine que si quelque chose bouge', () => {
    const quiet = new Rides();
    expect(quiet.wait(false)).toBeNull();
    quiet.update([{ ...plane, small: true }]);
    expect(quiet.wait(false)).toBe(33);
    quiet.list[0].alpha = 1;
    expect(quiet.wait(false)).toBe(400);
    expect(quiet.wait(true)).toBe(1000);
  });

  it('le voyageur raconté est grand, les autres petits ; l’avion au sol se regarde de près', () => {
    rides.sceneId = 'ami';
    rides.frame(1000, true);
    expect(rides.find('ami')!.size / 1000).toBe(LENGTH.plane[0]);
    expect(rides.find('train')!.size / 1000).toBe(LENGTH.train[1]);
    const ride = rides.find('ami')!;
    expect(shotOf(ride, T0, 0).zoom).toBeGreaterThan(11);
    expect(shotOf(ride, T0 + 0.8 * HOUR, 0).zoom).toBeCloseTo(6.4);
    expect(aboveClouds({ ...ride, metres: 11000 })).toBe(1);
    expect(aboveClouds({ ...ride, metres: 500 })).toBe(0);
  });

  /** Un train raconté à cette heure, vu à cette échelle (mètres dans un point). */
  const trainAt = (track: TrackPoint[], at: number, perPixel: number) => {
    const list = new Rides();
    list.update([{ id: 't', kind: 'train', track, color: '#F2603F' }]);
    list.clock = { from: at, at: Date.now(), speed: 0 };
    list.frame(perPixel, true);
    return list.find('t')!;
  };
  // Marseille → Lyon, tout droit vers le nord : derrière la gare, c'est la mer.
  const NORTH: TrackPoint[] = [[5.38, 43.3, 0, T0], [5.38, 45.76, 0, T0 + 2 * HOUR]];
  const ends = (ride: Ride) => {
    const lats = bodyOf(ride).map(({ lat }) => lat);
    return { head: Math.max(...lats), tail: Math.min(...lats), cars: ride.cars.length };
  };

  it('un train tient en entier sur son chemin : la queue en gare au départ, la tête en gare à l’arrivée', () => {
    // De près, les trois voitures ; de loin, elles couvriraient toute la Provence : la motrice seule.
    for (const [perPixel, cars] of [[10, 3], [400, 3], [1500, 1]]) {
      const start = ends(trainAt(NORTH, T0 - HOUR, perPixel));
      expect(start.cars).toBe(cars);
      expect(start.tail).toBeCloseTo(43.3, 3);
      expect(start.tail).toBeGreaterThan(43.2999);
      expect(ends(trainAt(NORTH, T0 + 9 * HOUR, perPixel)).head).toBeCloseTo(45.76, 3);
      // À mi-chemin, il est à mi-chemin ; et il avance toujours.
      const half = ends(trainAt(NORTH, T0 + HOUR, perPixel));
      expect((half.head + half.tail) / 2).toBeCloseTo(44.53, 3);
      expect(ends(trainAt(NORTH, T0 + 0.1 * HOUR, perPixel)).tail).toBeGreaterThan(43.3);
    }
    // De très loin, même la motrice est plus longue que son chemin : posée au milieu.
    const wide = ends(trainAt(NORTH, T0, 12000));
    expect((wide.head + wide.tail) / 2).toBeCloseTo(44.53, 2);
  });

  it('aucune voiture ne se détache ni ne quitte le chemin, à toute heure, à toute échelle, sur une ligne qui tourne', () => {
    // La sortie de Marseille : vers l'est, puis un coude vers le nord, puis des virages.
    const spots = [[5.38, 43.303], [5.4, 43.302], [5.43, 43.31], [5.42, 43.36], [5.38, 43.42], [5.3, 43.5], [5.32, 43.62], [5.12, 43.75], [4.87, 43.93], [4.78, 44.3], [4.95, 44.9], [4.86, 45.76]];
    const winding = spots.map(([lon, lat], i): TrackPoint => [lon, lat, 0, T0 + (i * 2 * HOUR) / (spots.length - 1)]);
    const seen = new Set<number>();
    for (const perPixel of [7, 40, 150, 300, 900]) {
      for (let share = 0; share <= 1; share += 0.02) {
        const ride = trainAt(winding, T0 + share * 2 * HOUR, perPixel);
        seen.add(ride.cars.length);
        expect(ride.cars[0].part).toBe('body');
        ride.cars.forEach((car, i) => {
          expect(ride.track.nearest(car).away / ride.size).toBeLessThan(0.13);
          if (i > 0) expect(distanceBetween(car.front, ride.cars[i - 1].back)).toBe(0);
          if (i > 0) expect(distanceBetween(car.front, car.back) / ride.size).toBeCloseTo(car.part === 'wagon' ? 0.782 : 1.01, 1);
        });
      }
    }
    // Tout ou rien : trois voitures attelées, ou la motrice.
    expect([...seen].sort()).toEqual([1, 3]);
  });

  it('dans un virage serré les voitures s’effacent, et ne reviennent qu’après un moment', () => {
    const corner: TrackPoint[] = [[5, 44, 0, T0], [5, 45, 0, T0 + HOUR], [6, 44.2, 0, T0 + 2 * HOUR]];
    const list = new Rides();
    const time = jest.spyOn(performance, 'now');
    let clock = 0;
    const run = (share: number, ms: number) => {
      list.clock = { from: T0 + share * HOUR, at: Date.now(), speed: 0 };
      for (let left = ms; left > 0; left -= 100) {
        time.mockReturnValue((clock += 100));
        list.frame(40, false);
      }
      return list.find('t')!;
    };
    list.update([{ id: 't', kind: 'train', track: corner, color: '#F2603F' }]);
    expect(run(0.5, 100).whole).toBe(1);
    expect(run(1, 200).whole).toBeLessThan(1);
    expect(list.wait(false)).toBe(33);
    expect(run(1, 800).cars).toHaveLength(1);
    expect(run(1.5, 1000).cars).toHaveLength(1);
    expect(run(1.5, 1500).whole).toBe(1);
    expect(list.find('t')!.cars).toHaveLength(3);
    time.mockRestore();
  });

  it('un retard annoncé à un train raconté : il repart de l’endroit où on le voit', () => {
    const list = new Rides();
    const late = (hours: number): EarthTraveller => ({ id: 't', kind: 'train', color: '#F2603F', track: [[5, 44, 0, T0], [5, 46, 0, T0 + (2 + hours) * HOUR]] });
    list.clock = { from: T0 + HOUR, at: Date.now(), speed: 0 };
    const time = jest.spyOn(performance, 'now').mockReturnValue(1000);
    list.update([late(0)]);
    list.frame(300, false);
    const { lat } = list.find('t')!;
    list.update([late(1)]);
    list.frame(300, false);
    expect(list.find('t')!.lat).toBeCloseTo(lat, 5);
    time.mockReturnValue(9000);
    list.frame(300, false);
    expect(list.find('t')!.lat).toBeLessThan(lat - 0.2);
    time.mockRestore();
  });

  it('le doigt répond sur toute la longueur : la tête, et la queue du train', () => {
    rides.frame(300, true);
    const long = (id: string) => {
      const ride = rides.find(id)!;
      const body = bodyOf(ride);
      return distanceBetween(body[0], body[body.length - 1]) / ride.size;
    };
    expect(long('train')).toBeCloseTo(2.8, 1);
    expect(long('ami')).toBeCloseTo(0.7, 1);
  });

  it('sur le radar, les petits rapetissent de loin, et plus jamais en dessous des deux tiers', () => {
    const rides = new Rides();
    rides.update([{ ...plane, small: true }]);
    const drawn = (perPixel: number) => {
      rides.frame(perPixel, true);
      return rides.list[0].size / perPixel;
    };
    expect(drawn(10)).toBeCloseTo(SMALL);
    expect(drawn(420)).toBeCloseTo(SMALL);
    expect(drawn(1000)).toBeLessThan(drawn(500));
    expect(drawn(2600)).toBeCloseTo(SMALL * 0.62);
    expect(drawn(20000)).toBeCloseTo(SMALL * 0.62);
  });
});

describe('outils', () => {
  it('penche un repère vers nous : ce qui était debout se couche vers le haut de l’écran', () => {
    // Une matrice « identité » : est, nord et haut se lisent directement.
    const flat: Base = { axes: new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 6, 7, 1]), eye: [0, 0, 1], away: 1, front: 1 };
    const column = ({ axes }: Base, i: number) => [...axes.subarray(i * 4, i * 4 + 3)].map((v) => Math.round(v * 1000) / 1000 + 0);
    const up = (angle: number, bearing: number) => column(leaned(flat, angle, bearing), 2);
    expect(up(90, 0)).toEqual([0, 1, 0]);
    expect(up(90, 90)).toEqual([1, 0, 0]);
    expect(up(30, 0)).toEqual([0, 0.5, 0.866]);
    // L'horizontale de l'écran ne bouge pas, ni l'endroit où il est posé.
    expect(column(leaned(flat, 40, 0), 0)).toEqual([1, 0, 0]);
    expect(column(leaned(flat, 40, 90), 1)).toEqual([0, 1, 0]);
    expect([...leaned(flat, 40, 25).axes.subarray(12)]).toEqual([5, 6, 7, 1]);
    // On le voit alors par le côté du bas de l'écran.
    expect(leaned(flat, 90, 0).eye.map(Math.round)).toEqual([0, -1, 0]);
  });

  it('l’inverse d’une matrice, et une liste qui grandit', () => {
    const m = [2, 0, 0, 0, 0, 3, 0, 0, 1, 0, 4, 0, 5, 6, 7, 1];
    const back = invert(m);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const sum = [0, 1, 2, 3].reduce((all, k) => all + m[k * 4 + i] * back[j * 4 + k], 0);
      expect(sum).toBeCloseTo(i === j ? 1 : 0, 9);
    }
    const pile = new Pile(3);
    for (let i = 0; i < 1000; i++) pile.push(i, i, i);
    expect(pile.count).toBe(1000);
    expect(pile.used[2999]).toBe(999);
    pile.clear();
    expect(pile.count).toBe(0);
  });
});
