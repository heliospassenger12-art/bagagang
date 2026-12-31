import { COMPANIONS, isPet } from '@/domain/companions';
import { GANG_PICTURES, type GangPicture } from '@/ui/gangPictures';

import { createArrivals, entranceOf, LANDS_AT, pictureOf, POSE, posesOf, type Arrival } from './arrivals';
import { ARRIVAL_TRACKS, type ArrivalTrackId } from './arrivalTracks';
import { MAX_FIGURES, stageLayout } from './stageLayout';

const TRACKS = Object.keys(ARRIVAL_TRACKS) as ArrivalTrackId[];

describe('comment chacun arrive', () => {
  it('le bébé apparaît en fondu, toujours', () => {
    const next = createArrivals();
    expect([next('baby'), next('baby'), next('baby')]).toEqual(['fade', 'fade', 'fade']);
  });

  it('ni adulte, ni ado, ni enfant n’arrive deux fois de suite de la même façon', () => {
    const next = createArrivals();
    const kinds = ['adult', 'child', 'adult', 'teen', 'teen', 'child', 'child', 'adult', 'teen', 'adult', 'adult', 'child'] as const;
    const seen: Arrival[] = kinds.map((kind) => next(kind));
    seen.forEach((way, index) => expect(way).not.toBe(seen[index - 1]));
    expect(new Set(seen).size).toBeGreaterThanOrEqual(5);
  });

  it('une première personne tombe du ciel, puis cinq autres entrées avant de recommencer', () => {
    const next = createArrivals();
    const ways = Array.from({ length: 6 }, () => next('adult'));
    expect(ways[0]).toBe('sky');
    expect(new Set(ways).size).toBe(6);
  });

  it.each(TRACKS)('%s : le mouvement calculé finit debout, à sa place', (id) => {
    const track = ARRIVAL_TRACKS[id];
    expect(track.x).toHaveLength(track.y.length);
    for (const line of [track.x, track.y]) {
      expect(Math.abs(line[line.length - 1] as number)).toBeLessThan(0.02);
      expect(line.every(Number.isFinite)).toBe(true);
    }
    expect(LANDS_AT[id]).toBeLessThan(track.ms);
    // Personne ne passe à travers le sol.
    expect(Math.min(...track.y)).toBeGreaterThan(-0.05);
    for (const runs of [true, false]) {
      const poses = posesOf(id, runs);
      expect(poses).toHaveLength(track.y.length);
      expect(poses[poses.length - 1]).toBe(POSE.stand);
    }
  });

  it('en l’air les bras levés, au sol les genoux pliés', () => {
    const poses = posesOf('sky', false);
    expect(poses[0]).toBe(POSE.jump);
    expect(poses).toContain(POSE.land);
    expect(poses.indexOf(POSE.land)).toBeGreaterThan(poses.indexOf(POSE.jump));
  });

  it('un animal court jusqu’à sa place, sans jamais plier les genoux', () => {
    const poses = posesOf('hops', true);
    expect(poses[0]).toBe(POSE.jump);
    expect(poses).not.toContain(POSE.land);
  });

  it.each(TRACKS)('%s : l’entrée part du bord ou du haut, et le chemin reste dans la page', (id) => {
    for (const stage of [288, 358, 640]) {
      for (const middle of [40, stage / 2, stage - 40]) {
        const way = entranceOf(id, { width: 60, height: 150, middle, stage, below: 0 });
        expect([1, -1]).toContain(way.side);
        expect(way.from).toBeLessThan(way.lands);
        expect(way.extra).toBeGreaterThanOrEqual(0);
        if (id === 'plane' || id === 'trunk' || id === 'toss') expect(Math.max(...ARRIVAL_TRACKS[id].y) * way.lift * 150).toBeLessThan(330);
      }
    }
  });
});

describe('les dessins', () => {
  it('enfants, ados et adultes ont chacun leurs dessins, et leur taille', () => {
    const tall = (kind: 'adult' | 'teen' | 'child' | 'baby') => GANG_PICTURES[pictureOf(kind, 0)!].tall;
    expect(tall('adult')).toBeGreaterThan(tall('teen'));
    expect(tall('teen')).toBeGreaterThan(tall('child'));
    expect(tall('child')).toBeGreaterThan(tall('baby'));
    const all = (['adult', 'teen', 'child', 'baby'] as const).map((kind) => new Set(Array.from({ length: 14 }, (_, rank) => pictureOf(kind, rank))));
    expect(new Set(all.flatMap((set) => [...set])).size).toBe(all.reduce((sum, set) => sum + set.size, 0));
  });

  it('chaque personne a ses trois poses, un bébé une seule, un animal deux', () => {
    for (const kind of COMPANIONS) {
      const id = pictureOf(kind, 0);
      if (!id) continue;
      const art: GangPicture = GANG_PICTURES[id];
      expect(Boolean(art.jump)).toBe(kind !== 'baby');
      expect(Boolean(art.land)).toBe(kind !== 'baby' && !isPet(kind));
    }
  });

  it('un animal inconnu reste une patte : on ne devine pas', () => {
    expect(pictureOf('other', 0)).toBeNull();
    expect(pictureOf('other', 0, 'Furet')).toBeNull();
    expect(pictureOf('other', 0, 'Tortue')).toBe('turtle');
  });
});

describe('la scène', () => {
  it.each([288, 358, 640])('à %s points de large, personne ne sort ni ne se marche dessus', (width) => {
    for (let count = 1; count <= MAX_FIGURES; count++) {
      const { slots, cell, height, tall } = stageLayout(count, width);
      expect(slots).toHaveLength(count);
      slots.forEach((slot, index) => {
        expect(slot.x).toBeGreaterThanOrEqual(9.9);
        expect(slot.x + cell).toBeLessThanOrEqual(width - 9.9);
        expect(slot.y + tall).toBeLessThan(height);
        const before = slots[index - 1];
        if (before && before.y === slot.y) expect(slot.x - before.x).toBeCloseTo(cell);
      });
      expect(height).toBeLessThan(260);
    }
  });
});
