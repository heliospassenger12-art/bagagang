import { bendAt, FAR_ROUND, groundAt, peakAt, ROUND, scatter, wayHeight, woodAt } from './ground';
import { CINEMA_LEVELS, CinemaGovernor, firstLevel, MOST_PIXELS, sizeOf } from './levels';
import { lookOf, MOON } from './look';
import { turnTo } from './math';
import { PLATES } from './nameplate';
import { LIMITS, openingView, Orbit } from './orbit';
import { DEFAULT_CINEMA, type CinemaScene } from './protocol';
import { waterAt, wavesFor } from './sea';

const KINDS = ['plane', 'train', 'coach', 'car', 'boat'] as const;
const scene: CinemaScene = { ...DEFAULT_CINEMA.scene, above: 0 };
const sky = { clouds: 0.2, rain: 0, snow: 0, fog: 0, storm: 0 };

describe('tourner autour du véhicule', () => {
  const start = { yaw: 38, pitch: 14, zoom: 1 };
  const seconds = (orbit: Orbit, time: number) => {
    for (let t = 0; t < time; t += 1 / 60) orbit.step(1 / 60);
  };

  it('suit le doigt, continue sur sa lancée, puis reprend sa ronde', () => {
    const orbit = new Orbit(start, LIMITS.plane);
    orbit.grab();
    for (let i = 0; i < 10; i++) orbit.drag(3, 0, 1 / 60);
    expect(orbit.yaw).toBeCloseTo(68);
    orbit.release();
    seconds(orbit, 0.5);
    const thrown = orbit.yaw;
    expect(thrown).toBeGreaterThan(80);
    seconds(orbit, 2.5);
    const rested = orbit.yaw;
    seconds(orbit, 12);
    // La ronde est lente, dans le sens du dernier geste.
    expect(orbit.yaw - rested).toBeGreaterThan(8);
    expect(orbit.yaw - rested).toBeLessThan(40);
  });

  it('un doigt arrêté avant de se lever ne lance rien', () => {
    const orbit = new Orbit(start, LIMITS.plane);
    orbit.grab();
    orbit.drag(30, 0, 1 / 60);
    orbit.release(true);
    seconds(orbit, 1);
    expect(orbit.yaw).toBeCloseTo(68, 1);
  });

  it('résiste au bord puis revient ; la distance reste dans ses limites', () => {
    const orbit = new Orbit(start, LIMITS.car);
    orbit.grab();
    for (let i = 0; i < 40; i++) orbit.drag(0, -5, 1 / 60);
    expect(orbit.pitch).toBeLessThan(LIMITS.car.low);
    expect(orbit.pitch).toBeGreaterThan(LIMITS.car.low - 10);
    orbit.release();
    seconds(orbit, 2);
    expect(orbit.pitch).toBeCloseTo(LIMITS.car.low, 1);
    orbit.pinch(0.01);
    expect(orbit.zoom).toBe(LIMITS.car.near);
    orbit.pinch(100);
    expect(orbit.zoom).toBe(LIMITS.car.far);
  });

  it('animations réduites : au repos, plus rien ne bouge ; les boutons tournent tout de suite', () => {
    const orbit = new Orbit(start, LIMITS.boat, true);
    seconds(orbit, 20);
    expect(orbit.yaw).toBe(38);
    expect(orbit.moving).toBe(false);
    orbit.turn(45);
    expect(orbit.moving).toBe(true);
    orbit.step(1 / 60);
    expect(orbit.yaw).toBeCloseTo(83);
    expect(orbit.moving).toBe(false);
  });

  it('s’ouvre face au soleil bas ou à la lune, et de l’avant en plein jour', () => {
    const view = (sun: number, side: number, kind: (typeof KINDS)[number] = 'boat') => openingView(kind, sun, side).yaw;
    for (const side of [146, -146]) expect(Math.abs(turnTo(view(2, side) + 180, side))).toBeLessThan(12);
    expect(Math.abs(turnTo(view(-16, 2) + 180, 2 + MOON.side))).toBeLessThan(12);
    for (const kind of KINDS) for (let side = -180; side < 180; side += 15) expect([kind, side, Math.abs(view(45, side, kind)) < 60]).toEqual([kind, side, true]);
    for (const kind of KINDS) expect(openingView(kind, 45, 20).pitch).toBeGreaterThan(LIMITS[kind].low);
  });
});

describe('qualité', () => {
  const run = (governor: CinemaGovernor, gap: number, frames: number, from = 0) => {
    let now = from;
    let lowered = 0;
    for (let i = 0; i < frames; i++) if (governor.frame((now += gap))) lowered++;
    return lowered;
  };

  it('ne baisse pas si tout va bien, baisse vite sinon, et jamais sous le dernier niveau', () => {
    const smooth = new CinemaGovernor(1);
    expect(run(smooth, 16.7, 2000)).toBe(0);
    const slow = new CinemaGovernor(1);
    run(slow, 33.3, 40);
    expect(slow.level).toBe(2);
    // Trente images par seconde : le bas de l'échelle s'en contente.
    run(slow, 33.3, 400, 5000);
    expect(slow.level).toBe(2);
    const poor = new CinemaGovernor(0);
    run(poor, 90, 4000);
    expect(poor.level).toBe(CINEMA_LEVELS.length - 1);
  });

  it('un écran caché ne compte pas', () => {
    const governor = new CinemaGovernor(1);
    expect(run(governor, 900, 300)).toBe(0);
  });

  it('chaque niveau est plus léger, et l’image reste bornée', () => {
    CINEMA_LEVELS.slice(1).forEach((level, i) => {
      const before = CINEMA_LEVELS[i];
      for (const part of ['ratio', 'clouds', 'steps', 'crowd'] as const) expect(level[part]).toBeLessThan(before[part]);
    });
    for (const level of CINEMA_LEVELS) for (const [w, h] of [[390, 844], [2560, 1440]]) {
      const { width, height } = sizeOf(w, h, 3, level);
      expect(width * height).toBeLessThanOrEqual(MOST_PIXELS * 1.01);
      expect(width / height).toBeCloseTo(w / h, 1);
    }
    expect(firstLevel(true)).toBeGreaterThan(firstLevel(false));
  });
});

describe('paysage', () => {
  it('recommence sans raccord', () => {
    for (const d of [-600, -90, -8, 0, 12, 300]) {
      expect(groundAt(ROUND, d).y).toBeCloseTo(groundAt(0, d).y, 4);
      expect(woodAt(ROUND, d)).toBeCloseTo(woodAt(0, d), 6);
    }
    expect(bendAt(ROUND)).toBeCloseTo(bendAt(0), 6);
    expect(wayHeight(ROUND)).toBeCloseTo(wayHeight(0), 6);
    for (const away of [1500, 4000, 9000]) expect(peakAt(FAR_ROUND, away, 1)).toBeCloseTo(peakAt(0, away, 1), 3);
  });

  it('rien ne pousse sur la voie, ni dans l’eau, ni ailleurs d’une fois sur l’autre', () => {
    const things = scatter(4.6, false);
    for (const kind of ['fir', 'round', 'bush', 'house'] as const) {
      for (const { x, y, z } of things[kind].flat()) {
        if (Math.abs(z - bendAt(x)) < 4.6 || groundAt(x, z - bendAt(x)).water > 0) throw new Error(`${kind} mal placé en ${x}`);
        expect(Number.isFinite(y)).toBe(true);
      }
    }
    expect(things.post.flat().length).toBeGreaterThan(100);
    expect(JSON.stringify(scatter(4.6, false).house)).toBe(JSON.stringify(things.house));
  });
});

describe('mer', () => {
  it('monte et descend doucement, plus fort dans la tempête', () => {
    const most = (storm: number) => {
      const waves = wavesFor(storm);
      let top = 0;
      for (let t = 0; t < 60; t += 0.5) top = Math.max(top, Math.abs(waterAt(waves, 0, 0, t).y));
      return top;
    };
    expect(most(0)).toBeGreaterThan(0.05);
    expect(most(1)).toBeGreaterThan(most(0));
    expect(most(1)).toBeLessThan(6);
  });
});

describe('lumière', () => {
  it('reste un nombre partout, à toute heure et par tous les temps', () => {
    const numbers = (value: unknown): number[] => (typeof value === 'number' ? [value] : Object.values(value as object).flatMap(numbers));
    for (const vehicle of KINDS) for (const sun of [-60, -12, -6, -2, 0, 3, 12, 60]) for (const rain of [0, 1]) for (const above of [0, 1]) {
      const look = lookOf({ ...scene, vehicle, sun, above, sky: { clouds: rain, rain, snow: rain, fog: rain, storm: rain } });
      expect(numbers(look).every(Number.isFinite)).toBe(true);
    }
  });

  it('météo inconnue : un ciel dégagé, sans pluie ni neige ; au-dessus des nuages, il fait toujours beau', () => {
    expect(lookOf({ ...scene, sky: null }).fall).toEqual([0, 0]);
    const wet = { ...sky, clouds: 1, rain: 1 };
    expect(lookOf({ ...scene, vehicle: 'boat', sky: wet }).fall[0]).toBe(1);
    expect(lookOf({ ...scene, vehicle: 'plane', above: 1, sky: wet }).fall[0]).toBe(0);
  });
});

it('« BagaGang » tient sur chaque véhicule : la plaque garde ses proportions et reste sur le flanc', () => {
  for (const kind of KINDS) {
    const [forward, , wide, high] = PLATES[kind].at;
    expect(wide / high).toBeCloseTo(4, 1);
    expect(Math.abs(forward) + wide / 2).toBeLessThan(0.4);
  }
});
