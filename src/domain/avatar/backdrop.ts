/** Le décor derrière l'avatar, dessiné dans un carré de 200 sur 200 puis posé dans n'importe quel cadre. */
import { blob, box, curls, ellipse, light, mapPath, poly, shade, type AvatarShape, type Point } from './kit';
import type { AvatarLook } from './options';

export const SCENE = 200;

const sun = (x: number, y: number, r: number, color = '#FFC94A'): AvatarShape[] => [
  { d: ellipse(x, y, r * 1.5), fill: color, opacity: 0.28 },
  { d: ellipse(x, y, r), fill: color },
];
const cloud = (x: number, y: number, k: number, color = '#FFFFFF', opacity = 0.9): AvatarShape => ({ d: ellipse(x, y, 15 * k, 9 * k) + ellipse(x + 15 * k, y + 3 * k, 13 * k, 7 * k) + ellipse(x - 14 * k, y + 3 * k, 11 * k, 6 * k) + box(x - 22 * k, y + 2 * k, 46 * k, 8 * k, 4 * k), fill: color, opacity });
const hill = (points: readonly Point[], fill: string): AvatarShape => ({ d: blob([[-10, 212, 1], [-10, (points[0] as Point)[1], 1], ...points, [210, (points.at(-1) as Point)[1], 1], [210, 212, 1]]), fill });
const waves = (y: number, color: string): AvatarShape => ({ d: Array.from({ length: 9 }, (_, i) => `M${i * 24 - 8},${y}Q${i * 24 - 2},${y - 4} ${i * 24 + 4},${y}Q${i * 24 + 10},${y + 4} ${i * 24 + 16},${y}`).join(''), stroke: color, width: 2, opacity: 0.6 });
const star = (x: number, y: number, r: number): string => poly([[x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28], [x, y + r], [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28]]);
const palm = (x: number, y: number, k: number, color: string): AvatarShape => ({
  d: Array.from({ length: 7 }, (_, i) => {
    const a = (-168 + i * 26) * (Math.PI / 180);
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    return blob([[x, y, 1], [x + cx * 26 * k - cy * 6 * k, y + cy * 26 * k + cx * 6 * k], [x + cx * 52 * k, y + cy * 48 * k + 8 * k, 1], [x + cx * 26 * k + cy * 5 * k, y + cy * 26 * k - cx * 5 * k]]);
  }).join(''),
  fill: color,
});

/** La couleur d'une personne vient parfois d'un autre téléphone, et finit dans le texte du dessin : seule une vraie couleur y entre. */
const colorOnly = (value: string): string => (/^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#0A7E8C');

/** `color` : la couleur de la personne, celle de ses initiales. */
export function backdropShapes(look: Pick<AvatarLook, 'backdrop'>, color: string): AvatarShape[] {
  const all = box(-4, -4, 208, 208);
  const mine = colorOnly(color);
  switch (look.backdrop) {
    case 'mine':
      return [{ d: all, fill: mine }, { d: ellipse(100, 96, 84), fill: light(mine, 0.24) }];
    case 'rays': {
      const rays = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const b = a + Math.PI / 12;
        return poly([[100, 104], [100 + Math.cos(a) * 190, 104 + Math.sin(a) * 190], [100 + Math.cos(b) * 190, 104 + Math.sin(b) * 190]]);
      }).join('');
      return [{ d: all, fill: mine }, { d: rays, fill: light(mine, 0.26) }];
    }
    case 'sea':
      return [{ d: all, fill: '#BFE8EE' }, ...sun(156, 44, 17), cloud(46, 40, 0.9), { d: box(-4, 112, 208, 96), fill: '#17A2AE' }, waves(128, '#D5F3F4'), waves(146, '#D5F3F4'), hill([[40, 176], [110, 168], [170, 178]], '#F6DFB0')];
    case 'mountain':
      return [
        { d: all, fill: '#CFE9F5' }, ...sun(40, 42, 14), cloud(160, 38, 0.8),
        { d: poly([[-10, 150], [46, 62], [92, 132], [138, 50], [214, 156], [214, 200], [-10, 200]]), fill: '#7C93B8' },
        { d: poly([[46, 62], [60, 84], [50, 80], [42, 90], [32, 84]]) + poly([[138, 50], [157, 77], [146, 72], [137, 84], [124, 74]]), fill: '#FFFFFF' },
        hill([[40, 142], [110, 152], [170, 138]], '#6FB487'), hill([[50, 170], [120, 160], [180, 172]], '#3F9A68'),
      ];
    case 'desert':
      return [{ d: all, fill: '#FFD9A0' }, ...sun(150, 52, 20, '#FF8A5C'), hill([[30, 116], [90, 100], [160, 122]], '#F0A95B'), hill([[60, 148], [130, 132], [190, 150]], '#E08A42'), hill([[40, 176], [110, 184], [180, 168]], '#C96F33')];
    case 'snow':
      return [
        { d: all, fill: '#A9CDE8' }, { d: ellipse(152, 44, 15), fill: '#FFFFFF', opacity: 0.85 },
        { d: poly([[22, 142], [36, 96], [50, 142]]) + poly([[24, 124], [36, 82], [48, 124]]) + poly([[156, 148], [172, 98], [188, 148]]) + poly([[159, 128], [172, 84], [185, 128]]), fill: '#3C7C7A' },
        hill([[40, 136], [110, 146], [170, 132]], '#E6F2FA'), hill([[60, 168], [130, 158], [190, 170]], '#FFFFFF'),
        { d: [[20, 30], [58, 58], [86, 22], [118, 52], [176, 82], [10, 84], [190, 24], [70, 96], [136, 98]].map(([x, y]) => ellipse(x as number, y as number, 2.8)).join(''), fill: '#FFFFFF' },
      ];
    case 'night':
      return [
        { d: all, fill: '#1B2A4E' }, { d: ellipse(148, 46, 20), fill: '#FFE7A6' }, { d: ellipse(156, 41, 17), fill: '#1B2A4E' },
        { d: [[26, 34, 5], [62, 20, 3], [92, 44, 4], [18, 84, 3], [184, 88, 4], [118, 18, 3], [52, 70, 3], [176, 20, 3]].map(([x, y, r]) => star(x as number, y as number, r as number)).join(''), fill: '#FFE7A6' },
        hill([[40, 158], [110, 146], [170, 160]], '#2D4377'), hill([[60, 180], [130, 172], [190, 182]], '#152040'),
      ];
    case 'jungle':
      return [{ d: all, fill: '#BFE3B4' }, ...sun(100, 36, 15), palm(4, 60, 1.35, '#5DAE73'), palm(196, 66, 1.35, '#5DAE73'), palm(0, 118, 1.3, '#2F8A5B'), palm(200, 122, 1.3, '#2F8A5B'), hill([[40, 176], [110, 168], [170, 178]], '#226B48'), { d: curls(26, 160, 5, 5, 5, 4) + curls(172, 158, 5, 5, 5, 4), fill: '#F2603F' }];
    case 'city': {
      const far = [[-4, 96, 26], [24, 74, 22], [48, 104, 24], [130, 82, 24], [156, 60, 22], [180, 100, 26]].map(([x, y, w]) => box(x as number, y as number, w as number, 210 - (y as number), 2)).join('');
      const near = [[-6, 134, 34], [30, 118, 26], [140, 124, 26], [168, 140, 40]].map(([x, y, w]) => box(x as number, y as number, w as number, 210 - (y as number), 2)).join('');
      const lights = [[6, 146], [18, 146], [6, 162], [38, 130], [48, 130], [38, 146], [146, 136], [156, 152], [146, 168], [176, 152], [190, 152], [190, 168]].map(([x, y]) => box(x as number, y as number, 6, 8, 1)).join('');
      return [{ d: all, fill: '#FFD3C2' }, ...sun(100, 60, 22), { d: far, fill: '#C98BA6' }, { d: near, fill: '#6C4F83' }, { d: lights, fill: '#FFE1A0' }];
    }
    case 'sunset':
      return [
        { d: all, fill: '#FF8F6B' }, { d: box(-4, 44, 208, 40), fill: '#FFA873' }, { d: box(-4, 80, 208, 40), fill: '#FFC27A' }, { d: ellipse(100, 118, 42), fill: '#FFE08A' },
        { d: box(-4, 118, 208, 92), fill: '#B4486B' }, { d: [[74, 126, 52], [66, 136, 68], [80, 146, 40], [72, 156, 56]].map(([x, y, w]) => box(x as number, y as number, w as number, 4, 2)).join(''), fill: '#FFC27A', opacity: 0.8 },
        { d: poly([[-4, 118], [30, 96], [62, 118]]), fill: shade('#B4486B', 0.2) },
      ];
  }
}

/** Pose le décor dans un cadre, en le remplissant entièrement (il peut dépasser). */
export function placeBackdrop(shapes: readonly AvatarShape[], [x, y, w, h]: readonly [number, number, number, number]): AvatarShape[] {
  const k = Math.max(w, h) / SCENE;
  const left = x + (w - SCENE * k) / 2;
  const top = y + (h - SCENE * k) / 2;
  return shapes.map((shape) => ({ ...shape, d: mapPath(shape.d, (px, py) => [left + px * k, top + py * k]), ...(shape.width ? { width: shape.width * k } : {}) }));
}
