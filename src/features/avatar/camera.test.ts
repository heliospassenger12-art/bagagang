import { drawAvatar, pageView, PLAIN_LOOK, type AvatarView } from '@/domain/avatar';

import { between, frameFor, settle, type StageSpace } from './camera';

const PHONE: StageSpace = { width: 390, height: 372, top: 47, bottom: 24 };
/** Où tombe un point du dessin sur la scène. */
const at = ([x, y]: readonly [number, number], frame: AvatarView, { width, height }: StageSpace) => [((x - frame[0]) / frame[2]) * width, ((y - frame[1]) / frame[3]) * height];

describe('caméra de la scène', () => {
  test.each([
    ['iPhone', PHONE],
    ['petit iPhone', { width: 320, height: 260, top: 20, bottom: 24 }],
    ['ordinateur', { width: 640, height: 900, top: 0, bottom: 0 }],
  ])('%s : ce qu’on règle est entier, centré, jamais sous l’heure ni sous le panneau', (_, space) => {
    for (const view of [pageView(PLAIN_LOOK, 'eyes'), pageView(PLAIN_LOOK, 'shoes'), drawAvatar(PLAIN_LOOK).view] as AvatarView[]) {
      const frame = frameFor(view, space);
      const [left, up] = at([view[0], view[1]], frame, space) as [number, number];
      const [right, down] = at([view[0] + view[2], view[1] + view[3]], frame, space) as [number, number];
      expect(left).toBeGreaterThanOrEqual(-0.01);
      expect(right).toBeLessThanOrEqual(space.width + 0.01);
      expect(up).toBeGreaterThanOrEqual(space.top - 0.01);
      expect(down).toBeLessThanOrEqual(space.height - space.bottom + 0.01);
      expect(left + right).toBeCloseTo(space.width);
      expect(up + down).toBeCloseTo(space.top + space.height - space.bottom);
      // Le dessin n'est jamais étiré.
      expect(frame[2] / frame[3]).toBeCloseTo(space.width / space.height);
    }
  });

  test('un mouvement part d’un cadre et arrive exactement sur l’autre', () => {
    const [from, to] = [frameFor(pageView(PLAIN_LOOK, 'eyes') as AvatarView, PHONE), frameFor(drawAvatar(PLAIN_LOOK).view, PHONE)];
    expect(between(from, to, settle(0))).toEqual(from);
    between(from, to, settle(1)).forEach((value, index) => expect(value).toBeCloseTo(to[index] as number));
  });
});
