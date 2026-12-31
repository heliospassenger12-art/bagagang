import { drawAvatar } from './draw';
import { boundsOf } from './kit';
import { AVATAR_ACTS } from './moves';
import { AVATAR_OPTIONS, PLAIN_LOOK, type AvatarLook } from './options';
import { STARTERS } from './starters';

const bottomOf = (look: AvatarLook, act: (typeof AVATAR_ACTS)[number]): number => Math.max(...drawAvatar(look, false, act).shapes.filter(({ clip }) => !clip).map(({ d }) => boundsOf(d)[3]));
/** Tout ce qui est au visage : le même tracé, au point près. */
const faceOf = (look: AvatarLook, act: (typeof AVATAR_ACTS)[number]): string[] =>
  drawAvatar(look, false, act).shapes.filter(({ d }) => {
    const [left, up, right, down] = boundsOf(d);
    return left > 92 && right < 148 && up > 62 && down < 138;
  }).map(({ d }) => d);

describe('les gestes d’un avatar qui arrive', () => {
  it('le visage ne change jamais : mêmes yeux, même sourire', () => {
    for (const look of STARTERS) for (const act of AVATAR_ACTS) expect(faceOf(look, act)).toEqual(faceOf(look, 'stand'));
  });

  it('debout, c’est le dessin de toujours', () => {
    for (const look of STARTERS) expect(drawAvatar(look, false, 'stand')).toEqual(drawAvatar(look));
  });

  it('chaque geste est différent, et les pieds restent dans le cadre, tout près du bas', () => {
    for (const bottom of AVATAR_OPTIONS.bottom) {
      for (const top of ['tee', 'dress', 'longDress', 'dungarees', 'jumpsuit'] as const) {
        const look: AvatarLook = { ...PLAIN_LOOK, bottom, top };
        const seen = new Set(AVATAR_ACTS.map((act) => JSON.stringify(drawAvatar(look, false, act).shapes)));
        expect(seen.size).toBe(AVATAR_ACTS.length);
        for (const act of AVATAR_ACTS) {
          const { view, shapes } = drawAvatar(look, false, act);
          const room = view[1] + view[3] - bottomOf(look, act);
          expect(room).toBeGreaterThan(-1);
          expect(room).toBeLessThan(16);
          expect(shapes.every(({ d }) => !/NaN|Infinity/.test(d))).toBe(true);
          expect(Math.min(...shapes.filter(({ clip }) => !clip).map(({ d }) => boundsOf(d)[0]))).toBeGreaterThan(view[0] - 1);
        }
      }
    }
  });

  it('en fauteuil, les jambes et le fauteuil ne bougent pas : seuls les bras se lèvent', () => {
    const look: AvatarLook = { ...PLAIN_LOOK, stance: 'wheelchair' };
    const still = drawAvatar(look);
    for (const act of AVATAR_ACTS) {
      const moved = drawAvatar(look, false, act);
      expect(moved.view).toEqual(still.view);
      expect(moved.shapes.filter(({ d }) => boundsOf(d)[1] > 262)).toEqual(still.shapes.filter(({ d }) => boundsOf(d)[1] > 262));
    }
  });

  it('une valise ou une planche ne vole pas avec la personne ; une glace, si', () => {
    const inAir = (item: AvatarLook['item']) => JSON.stringify(drawAvatar({ ...PLAIN_LOOK, item }, false, 'jump').shapes);
    expect(inAir('suitcase')).toBe(inAir('none'));
    expect(inAir('surfboard')).toBe(inAir('none'));
    expect(inAir('icecream')).not.toBe(inAir('none'));
  });
});
