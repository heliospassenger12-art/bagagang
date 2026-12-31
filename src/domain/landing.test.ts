import { drawLanding, flightOver, isGoodSurprise, worldOf, WORLDS } from './landing';

describe('« Lancez l’avion ! »', () => {
  it('ne se pose pas deux fois au même endroit tant qu’il en reste', () => {
    const pool = ['a', 'b', 'c'].map((id) => ({ id }));
    expect(drawLanding(pool, new Set(['a', 'c']), () => 0.99)?.id).toBe('b');
    expect(drawLanding(pool, new Set(['a', 'b', 'c']), () => 0)?.id).toBe('a');
    expect(drawLanding(pool, new Set(), () => 1)?.id).toBe('c');
    expect(drawLanding([], new Set())).toBeNull();
  });

  it('survole des mondes différents et finit dans le bon', () => {
    for (const to of WORLDS) {
      const route = flightOver('mer', to);
      expect(route).toHaveLength(5);
      expect(route.at(-1)).toBe(to);
      expect(new Set(route).size).toBe(5);
      expect(route[0]).not.toBe('mer');
    }
  });

  it('range un lieu dans le monde qui lui ressemble', () => {
    const at = (topKind: never, latitude = 45) => worldOf({ topKind, kind: 'monument', latitude });
    expect(at('volcano' as never)).toBe('montagne');
    expect(at('island' as never)).toBe('iles');
    expect(at('castle' as never)).toBe('histoire');
    expect(at('waterfall' as never, 64)).toBe('grand-nord');
    expect(worldOf({ topKind: undefined, kind: 'viewpoint', latitude: 10 })).toBe('nature');
  });

  it('n’envoie personne au hasard dans un pays en guerre ni dans un cimetière', () => {
    expect(isGoodSurprise({ topKind: 'castle' }, 'IT')).toBe(true);
    expect(isGoodSurprise({ topKind: 'castle' }, 'SY')).toBe(false);
    expect(isGoodSurprise({ topKind: 'cemetery' }, 'FR')).toBe(false);
    expect(isGoodSurprise({ topKind: 'art', odd: 'statue' }, 'FR')).toBe(false);
    expect(isGoodSurprise({ topKind: 'cave', odd: 'grotte bleue' }, 'FR')).toBe(true);
    expect(isGoodSurprise({ topKind: 'nature' }, 'AE', 'Image courtesy NASA')).toBe(false);
  });
});
