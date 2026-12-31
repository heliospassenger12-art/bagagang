import { lookAt, multiply, perspective, type Vec3 } from './cinema/math';
import { boxInFrame } from './frame';

const at: Vec3 = [0, 10, 0];
/** Un téléphone tenu debout, qui regarde vers x, à 10 m du sol. */
const camera = multiply(perspective(0.6, 0.5, 0.5, 5000), lookAt(at, [100, 10, 0]).view);
const box = (x: number, y: number, z: number, half: number) => boxInFrame(camera, x - half, y - half, z - half, x + half, y + half, z + half);

describe('ce qui est dans l’image', () => {
  it('garde ce que l’on voit, même un coin ou une boîte plus grande que l’image', () => {
    expect(box(100, 10, 0, 1)).toBe(true);
    expect(box(100, 10, 18, 5)).toBe(true);
    expect(box(0, 0, 0, 3000)).toBe(true);
    // L'œil est dedans.
    expect(box(0, 10, 0, 2)).toBe(true);
  });

  it('écarte ce qui est derrière, sur le côté, au-dessus', () => {
    expect(box(-100, 10, 0, 1)).toBe(false);
    expect(box(100, 10, 60, 5)).toBe(false);
    expect(box(100, 10, -60, 5)).toBe(false);
    expect(box(100, 90, 0, 5)).toBe(false);
  });

  it('n’écarte jamais une boîte dont un point se voit', () => {
    for (let i = 0; i < 4000; i++) {
      const p: Vec3 = [((i * 37) % 400) - 100, ((i * 53) % 120) - 40, ((i * 71) % 240) - 120];
      const [x, y, , w] = [0, 1, 2, 3].map((r) => camera[r] * p[0] + camera[4 + r] * p[1] + camera[8 + r] * p[2] + camera[12 + r]);
      if (w > 0 && Math.abs(x) <= w && Math.abs(y) <= w) expect(boxInFrame(camera, p[0] - 9, p[1], p[2] - 2, p[0], p[1] + 30, p[2] + 14)).toBe(true);
    }
  });
});
