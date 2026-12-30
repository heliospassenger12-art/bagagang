import { regionForPoints } from '@/domain/itinerary';

import { cornerTaken, frameOfPoints, frameOfRegion, holdFrame, type HeldFrame } from './frames';

describe('cadrages des cartes de l’app', () => {
  it('aucun point : pas de cadrage', () => {
    expect(frameOfPoints([])).toBeUndefined();
    expect(frameOfRegion(null)).toBeUndefined();
  });

  it('une ville se regarde de biais, un pays vu du dessus', () => {
    expect(frameOfPoints([{ latitude: 44.84, longitude: -0.57 }, { latitude: 44.83, longitude: -0.55 }])?.pitch).toBeGreaterThan(20);
    expect(frameOfPoints([{ latitude: 44.84, longitude: -0.57 }, { latitude: 38.7, longitude: -9.1 }])?.pitch ?? 0).toBe(0);
    expect(frameOfPoints([{ latitude: 44.84, longitude: -0.57 }], { flat: true })?.pitch ?? 0).toBe(0);
  });

  it('une zone redonne ses points, sans la marge ajoutée deux fois', () => {
    const [bordeaux, lisbon] = [{ latitude: 44.84, longitude: -0.57 }, { latitude: 38.72, longitude: -9.14 }];
    const frame = frameOfRegion(regionForPoints([bordeaux, lisbon]))!;
    expect(frame.points[0]).toEqual([expect.closeTo(-9.14, 1), expect.closeTo(38.72, 1)]);
    expect(frame.points[1]).toEqual([expect.closeTo(-0.57, 1), expect.closeTo(44.84, 1)]);
  });

  it('une liste qui se complète ne reprend pas la carte à qui l’a bougée', () => {
    const [first, more] = [{ points: [[2, 48]] }, { points: [[2, 48], [3, 49]] }] as const;
    const held: HeldFrame = { frame: first, asked: first, about: 'Paris, musées' };
    // La même demande : rien ne change.
    expect(holdFrame(held, first, 'Paris, musées', false)).toBe(held);
    // Pas touchée : elle suit la liste. Touchée : elle reste, et la suite ne la reprend pas non plus.
    expect(holdFrame(held, more, 'Paris, musées', false).frame).toBe(more);
    const kept = holdFrame(held, more, 'Paris, musées', true);
    expect(kept.frame).toBe(first);
    expect(holdFrame(kept, more, 'Paris, musées', true)).toBe(kept);
    // On cherche autre chose, ou l'écran ne dit pas ce qu'il montre : la carte y va.
    expect(holdFrame(held, more, 'Paris, plages', true).frame).toBe(more);
    expect(holdFrame({ ...held, about: undefined }, more, undefined, true).frame).toBe(more);
    // Autre sujet, même cadrage : la carte ne bouge pas, et on retient le nouveau sujet.
    const same = holdFrame(held, first, 'Paris, plages', true);
    expect(same).toEqual({ frame: first, asked: first, about: 'Paris, plages' });
    expect(holdFrame(same, more, 'Paris, plages', true).frame).toBe(first);
  });

  it('sait si un point se cache sous le bouton en haut à droite', () => {
    const [bordeaux, bilbao, lisbon] = [{ lon: -0.57, lat: 44.84 }, { lon: -2.93, lat: 43.26 }, { lon: -9.14, lat: 38.72 }];
    const frame = { points: [[-0.57, 44.84], [-9.14, 38.72]] } as const;
    expect(cornerTaken(frame, [bordeaux, bilbao, lisbon], 350)).toBe(true);
    expect(cornerTaken(frame, [bilbao, lisbon], 350)).toBe(false);
    expect(cornerTaken({ points: [[-0.57, 44.84]] }, [bordeaux], 350)).toBe(false);
  });
});
