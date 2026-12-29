/** Ce qu'on porte en plus : chapeaux, lunettes, bijoux, appareil auditif, tour de cou, sacs, objets de voyage. */
import { armsOf, onBody, pairOf, type Frame } from './body';
import { CLOTH, GLASSES, JEWEL } from './colors';
import { bothSides, chinOf, earLobe, eyesOf, faceWidthAt, HEAD_SCALE, onHead } from './head';
import { blob, box, curls, detail, ellipse, light, mapPath, mirrored, poly, shade, type AvatarShape, type Point } from './kit';
import type { AvatarLook } from './options';

// ---------------------------------------------------------------------------
// Chapeaux
// ---------------------------------------------------------------------------

/** Ce que le chapeau fait aux cheveux : rien, les aplatir dessous, ou les cacher tout à fait. */
export const HAT_FIT: Record<AvatarLook['hat'], 'over' | 'press' | 'hide'> = {
  none: 'over', cap: 'press', capBack: 'press', bucket: 'press', straw: 'press', beanie: 'press', beret: 'press', bandana: 'over', scarf: 'hide', turban: 'hide',
  flowers: 'over', headphones: 'over', goggles: 'over', helmet: 'press', explorer: 'press',
};

const PLANE_BADGE = 'M-7,1.4L7.6,-5.2L1.4,6.2L-1,2.2Z';

function hatShapes(look: AvatarLook): { behind: AvatarShape[]; front: AvatarShape[] } {
  const color = CLOTH[look.hatColor];
  const fine = detail(color, 0.26);
  const dark = shade(color, 0.22);
  const bright = light(color, 0.16);
  const badge = look.hatColor === 'white' || look.hatColor === 'sand' || look.hatColor === 'sun' ? '#F2603F' : '#FBF7F0';
  const line = (d: string, width = 1.4, opacity = 0.7): AvatarShape => ({ d: onHead(d), stroke: fine, width, opacity });
  const dome = blob([[-46, -17, 1], [-47, -34], [-36, -54], [-14, -65], [14, -65], [36, -54], [47, -34], [46, -17, 1], [24, -22.6], [0, -24], [-24, -22.6]]);
  switch (look.hat) {
    case 'none':
      return { behind: [], front: [] };
    case 'cap':
      return {
        behind: [],
        front: [
          { d: onHead(dome), fill: color },
          line('M0,-66L0,-24M-22,-61Q-30,-42 -28,-22M22,-61Q30,-42 28,-22'),
          { d: onHead(ellipse(0, -66.4, 4, 2.4)), fill: dark },
          { d: onHead(blob([[-39, -22, 1], [-20, -27], [0, -28.4], [20, -27], [39, -22, 1], [43, -14], [24, -9.4], [0, -8], [-24, -9.4], [-43, -14]])), fill: dark },
          { d: onHead(blob([[-39, -22, 1], [-20, -27], [0, -28.4], [20, -27], [39, -22, 1], [41, -16.6], [22, -13.4], [0, -12.4], [-22, -13.4], [-41, -16.6]])), fill: bright },
          { d: onHead(mapPath(PLANE_BADGE, (x, y) => [x, y - 43])), fill: badge },
        ],
      };
    case 'capBack':
      return {
        behind: [{ d: onHead(blob([[-34, 6, 1], [-46, -10], [46, -10], [34, 6, 1], [0, 14]])), fill: dark }],
        front: [
          { d: onHead(dome), fill: color },
          line('M-22,-61Q-30,-42 -28,-22M22,-61Q30,-42 28,-22'),
          { d: onHead(blob([[-15, -23.4, 1], [-13, -34], [0, -40], [13, -34], [15, -23.4, 1], [0, -24.4]])), fill: dark },
          { d: onHead('M-15.6,-25.6Q0,-28 15.6,-25.6'), stroke: bright, width: 4.4 },
        ],
      };
    case 'bucket':
      return {
        behind: [],
        front: [
          { d: onHead(blob([[-37, -26, 1], [-34, -48], [-27, -62], [0, -66], [27, -62], [34, -48], [37, -26, 1], [0, -22]])), fill: color },
          { d: onHead(blob([[-37, -30, 1], [-18, -27], [0, -26], [18, -27], [37, -30, 1], [48, -16], [57, -3, 1], [30, -9.6], [0, -11.6], [-30, -9.6], [-57, -3, 1], [-48, -16]])), fill: bright },
          line('M-37,-30Q0,-22.6 37,-30M-46,-15Q0,-22 46,-15M-51,-9.4Q0,-16.4 51,-9.4', 1.2),
          { d: onHead(mapPath(PLANE_BADGE, (x, y) => [x, y - 45])), fill: badge },
        ],
      };
    case 'straw':
    case 'explorer': {
      const wide = look.hat === 'straw' ? 80 : 68;
      const ribbon = look.hat === 'straw' ? '#F2603F' : dark;
      const brim = (d: string, width: number, opacity: number): AvatarShape => ({ d: up(d), stroke: fine, width, opacity });
      const up = (d: string): string => onHead(mapPath(d, (x, y) => [x, y - 7]));
      return {
        behind: [{ d: up(ellipse(0, -26, wide, look.hat === 'straw' ? 17 : 14)), fill: dark }],
        front: [
          { d: up(blob([[-37, -22, 1], [-37, -44], [-26, -63], [-9, -68], [0, look.hat === 'explorer' ? -64 : -69], [9, -68], [26, -63], [37, -44], [37, -22, 1], [0, -17]])), fill: color },
          { d: up(blob([[-37.4, -36, 1], [-18, -32], [0, -31], [18, -32], [37.4, -36, 1], [37.4, -24, 1], [18, -20], [0, -19], [-18, -20], [-37.4, -24, 1]])), fill: ribbon },
          { d: up(blob([[-wide, -25], [-wide * 0.66, -27], [-37, -26.6], [-18, -21.6], [0, -20.4], [18, -21.6], [37, -26.6], [wide * 0.66, -27], [wide, -25], [wide * 0.7, -13], [30, -7.4], [0, -6.4], [-30, -7.4], [-wide * 0.7, -13]])), fill: bright },
          brim(look.hat === 'straw' ? `M-${wide * 0.8},-20Q0,-8 ${wide * 0.8},-20M-${wide * 0.6},-23Q0,-13.6 ${wide * 0.6},-23M-28,-44Q0,-37 28,-44M-24,-54Q0,-48 24,-54` : 'M-9,-67Q0,-52 9,-67', 1.2, 0.55),
        ],
      };
    }
    case 'beanie':
      return {
        behind: [],
        front: [
          { d: onHead(curls(0, -78, 6.4, 6.4, 9, 5)) + onHead(ellipse(0, -78, 8)), fill: bright },
          { d: onHead(blob([[-46, -20, 1], [-46, -38], [-34, -58], [-12, -70], [12, -70], [34, -58], [46, -38], [46, -20, 1], [0, -26]])), fill: color },
          line('M-30,-60Q-38,-44 -37,-32M-12,-69Q-16,-48 -15,-33M12,-69Q16,-48 15,-33M30,-60Q38,-44 37,-32'),
          { d: onHead(blob([[-47.6, -33, 1], [-24, -39], [0, -41], [24, -39], [47.6, -33, 1], [48.6, -20], [47, -12, 1], [24, -17], [0, -18.6], [-24, -17], [-47, -12, 1], [-48.6, -20]])), fill: dark },
          { d: onHead('M-38,-33L-38,-17M-28,-36L-28,-19M-18,-38L-18,-20M-8,-39L-8,-21M2,-39.4L2,-21M12,-38.6L12,-21M22,-37L22,-20M32,-34.6L32,-18M42,-32L42,-16'), stroke: detail(dark, 0.2), width: 1.3, opacity: 0.7 },
        ],
      };
    case 'beret':
      return {
        behind: [],
        front: [
          { d: onHead(blob([[-45, -22, 1], [-57, -32], [-56, -48], [-38, -63], [-6, -70], [28, -66], [48, -50], [49, -34], [45, -20, 1], [22, -26], [0, -28], [-22, -27]])), fill: color },
          line('M-50,-34Q-20,-46 24,-42M-6,-70Q-2,-60 -8,-54', 1.4, 0.5),
          { d: onHead('M-6,-69L-3,-77'), stroke: dark, width: 3.4 },
          { d: onHead(blob([[-45, -26, 1], [-22, -31], [0, -32], [22, -30], [45, -24, 1], [45, -17, 1], [22, -23], [0, -25], [-22, -24], [-45, -19, 1]])), fill: dark },
        ],
      };
    case 'bandana':
      return {
        behind: [{ d: onHead(blob([[40, -26], [56, -34], [62, -26], [50, -20], [60, -10], [52, -6], [42, -18]])), fill: dark }],
        front: [
          { d: onHead(blob([[-45.6, -26, 1], [-24, -38], [0, -42], [24, -38], [45.6, -26, 1], [44, -13, 1], [24, -23.4], [0, -26.6], [-24, -23.4], [-44, -13, 1]])), fill: color },
          { d: onHead(ellipse(-30, -26, 1.8) + ellipse(-18, -31, 1.8) + ellipse(-6, -33.6, 1.8) + ellipse(6, -33.6, 1.8) + ellipse(18, -31, 1.8) + ellipse(30, -26, 1.8)), fill: badge },
        ],
      };
    case 'scarf':
      return {
        behind: [{ d: onHead(blob(mirrored([[0, -62], [32, -56], [53, -32], [57, 2], [55, 34], [62, 62], [44, 78], [0, 82]]))), fill: dark }],
        front: [
          // Un tissu continu : le tour du visage reste ouvert.
          { d: onHead(blob([[0, -62], [32, -56], [51, -32], [54, 0], [48, 28], [36, 48], [56, 66], [40, 80], [0, 84], [-40, 80], [-56, 66], [-36, 48], [-48, 28], [-54, 0], [-51, -32], [-32, -56]])), fill: color, clip: onHead(`${box(-130, -100, 260, 260)}${reversedFace(look)}`) },
          line('M-34,-50Q-52,-20 -46,22M34,-50Q52,-20 46,22M-24,-56Q0,-64 24,-56M-34,50Q0,66 36,50M-46,62Q-6,80 44,60M-30,44Q-6,58 22,52', 1.5, 0.6),
        ],
      };
    case 'turban':
      return {
        behind: [],
        front: [
          { d: onHead(blob([[-46, -10, 1], [-54, -30], [-48, -56], [-26, -73], [0, -78], [26, -73], [48, -56], [54, -30], [46, -10, 1], [30, -21], [14, -27], [0, -34, 1], [-14, -27], [-30, -21]])), fill: color },
          line('M-53,-28Q-20,-52 20,-76M-52,-42Q-26,-60 2,-78M-47,-14Q-14,-38 40,-66M53,-28Q30,-46 6,-50M52,-44Q36,-54 22,-58M47,-14Q30,-30 0,-34', 1.6, 0.65),
        ],
      };
    case 'flowers': {
      const spots: Point[] = [[-40, -22], [-30, -35], [-16, -43], [0, -46], [16, -43], [30, -35], [40, -22]];
      const tones = [color, '#FFC94A', light(color, 0.3), color, '#FFC94A', light(color, 0.3), color];
      return {
        behind: [],
        front: [
          { d: onHead(spots.map(([x, y], i) => leafAt(x + (i - 3) * 1.6, y + 5, 7, (i - 3) * 0.5 + 1.2) + leafAt(x - 4, y - 4, 6, (i - 3) * 0.5 - 1)).join('')), fill: '#3F9A68' },
          ...spots.map(([x, y], i): AvatarShape => ({ d: onHead(curls(x, y, 4.2, 4.2, 5, 3.4, -90, 270)), fill: tones[i] as string })),
          { d: onHead(spots.map(([x, y]) => ellipse(x, y, 2.3)).join('')), fill: '#FBF7F0' },
        ],
      };
    }
    case 'headphones':
      return {
        behind: [],
        front: [
          { d: onHead('M-46,4C-50,-41 -25,-63.5 0,-63.5C25,-63.5 50,-41 46,4'), stroke: color, width: 7 },
          { d: onHead('M-40,-34C-33,-50 -16.5,-58 0,-58C16.5,-58 33,-50 40,-34'), stroke: bright, width: 2, opacity: 0.8 },
          { d: bothSides(box(39, -8, 15, 32, 7)), fill: color },
          { d: bothSides(box(36, -6, 7, 28, 3.4)), fill: dark },
        ],
      };
    case 'goggles':
      return {
        behind: [],
        front: [
          { d: onHead(blob([[-46.4, -34, 1], [-24, -44], [0, -47], [24, -44], [46.4, -34, 1], [46, -22, 1], [0, -34], [-46, -22, 1]])), fill: dark },
          { d: onHead(blob([[-31, -40], [-16, -47], [0, -48], [16, -47], [31, -40], [31, -26], [20, -19], [6, -21], [0, -25], [-6, -21], [-20, -19], [-31, -26]])), fill: color },
          { d: onHead(blob([[-27, -38], [-14, -43.6], [0, -44.4], [14, -43.6], [27, -38], [27, -27], [18, -22.6], [7, -24.6], [0, -28.4], [-7, -24.6], [-18, -22.6], [-27, -27]])), fill: '#2B6F8F' },
          { d: onHead('M-20,-28L-9,-41M-14,-26L-3,-41'), stroke: '#FFFFFF', width: 2.4, opacity: 0.6 },
        ],
      };
    case 'helmet':
      return {
        behind: [],
        front: [
          { d: onHead(blob([[-47, -14, 1], [-50, -34], [-40, -56], [-18, -69], [0, -71], [18, -69], [40, -56], [50, -34], [47, -14, 1], [24, -22], [0, -24], [-24, -22]])), fill: color },
          { d: onHead(blob([[-6, -66], [6, -66], [5, -36], [0, -32], [-5, -36]]) + blob([[-26, -60], [-15, -64], [-17, -36], [-25, -32]]) + blob([[26, -60], [15, -64], [17, -36], [25, -32]]) + blob([[-42, -48], [-34, -55], [-33, -34], [-40, -28]]) + blob([[42, -48], [34, -55], [33, -34], [40, -28]])), fill: shade(color, 0.5) },
          { d: bothSides('M43,-14Q42,22 30,42') + onHead(`M-30,42Q0,${chinOf(look) + 6} 30,42`), stroke: '#23272F', width: 2.4 },
        ],
      };
  }
}
const leafAt = (x: number, y: number, size: number, turn: number): string =>
  mapPath(blob([[0, -size, 1], [size * 0.5, 0], [0, size, 1], [-size * 0.5, 0]]), (px, py) => [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)]);

/** Le contour du visage à l'envers : retiré d'un grand rectangle, il laisse le visage découvert. */
function reversedFace(look: AvatarLook): string {
  const chin = chinOf(look);
  const right: Point[] = [[0, -34], [19, -30.6], [32, -18], [faceWidthAt(look, 4) - 3, 4], [faceWidthAt(look, 24) - 2.6, 24], [faceWidthAt(look, 38) * 0.9, 38], [0, chin - 1.8]];
  // Le visage est symétrique : son reflet a le même contour, parcouru dans l'autre sens.
  return mapPath(blob(mirrored(right)), (x, y) => [-x, y]);
}

/** Un chapeau à bord se pose assez haut pour laisser voir les sourcils : sans eux, le regard perd son sourire. */
const LIFT: Partial<Record<AvatarLook['hat'], number>> = { cap: 12, capBack: 5, bucket: 12, straw: 9, explorer: 9, beanie: 7, helmet: 4 };
export function hatOf(look: AvatarLook): { behind: AvatarShape[]; front: AvatarShape[] } {
  const hat = hatShapes(look);
  const up = (LIFT[look.hat] ?? 0) * HEAD_SCALE;
  if (!up) return hat;
  const lift = (shapes: readonly AvatarShape[]) => shapes.map((shape) => ({ ...shape, d: mapPath(shape.d, (x, y) => [x, y - up]) }));
  return { behind: lift(hat.behind), front: lift(hat.front) };
}

// ---------------------------------------------------------------------------
// Lunettes, bijoux, appareil auditif
// ---------------------------------------------------------------------------

export function glassesShapes(look: AvatarLook): AvatarShape[] {
  if (look.glasses === 'none') return [];
  const frame = GLASSES[look.glassesColor];
  const eye = eyesOf(look);
  const { x } = eye;
  const y = eye.y + 0.6;
  const sun = look.glasses === 'sunRound' || look.glasses === 'sunSquare' || look.glasses === 'sunAviator' || look.glasses === 'heart';
  const lens: Record<Exclude<AvatarLook['glasses'], 'none'>, string> = {
    round: ellipse(x + 0.6, y, 13.8),
    sunRound: ellipse(x + 0.6, y, 14.2),
    square: blob([[x - 13, y - 10, 1], [x + 14, y - 11, 1], [x + 14, y + 7], [x + 9, y + 11.4], [x - 7, y + 11.4], [x - 12.6, y + 7]]),
    sunSquare: blob([[x - 14, y - 10.6, 1], [x + 16, y - 11.6, 1], [x + 15, y + 6], [x + 9, y + 12], [x - 7, y + 12], [x - 13, y + 6]]),
    cat: blob([[x - 13, y - 7], [x - 2, y - 11], [x + 18, y - 14.6, 1], [x + 14, y + 4], [x + 6, y + 10.6], [x - 6, y + 10.6], [x - 12.6, y + 4]]),
    aviator: blob([[x - 13, y - 9.6], [x, y - 11], [x + 14, y - 8.6], [x + 13.6, y + 5], [x + 4, y + 14], [x - 7, y + 12], [x - 13, y + 1]]),
    sunAviator: blob([[x - 13.6, y - 10], [x, y - 11.4], [x + 15, y - 9], [x + 14.6, y + 5], [x + 4, y + 15], [x - 7.4, y + 13], [x - 13.6, y + 1]]),
    half: blob([[x - 13, y - 8, 1], [x + 14, y - 9, 1], [x + 14, y + 5], [x + 6, y + 10], [x - 6, y + 10], [x - 13, y + 4]]),
    heart: `M${x + 0.6},${y + 15}C${x - 20},${y + 1} ${x - 14},${y - 17} ${x + 0.6},${y - 7}C${x + 15.2},${y - 17} ${x + 21.2},${y + 1} ${x + 0.6},${y + 15}Z`,
  };
  const d = lens[look.glasses];
  const width = look.glasses === 'aviator' || look.glasses === 'sunAviator' ? 2.4 : look.glasses === 'sunSquare' || look.glasses === 'cat' || look.glasses === 'heart' ? 3.4 : 2.6;
  const ear = faceWidthAt(look, 0) + 1;
  const bridge = `M${-(x - 13)},${y - 3}Q0,${y - 7.6} ${x - 13},${y - 3}${look.glasses === 'aviator' || look.glasses === 'sunAviator' ? `M${-(x - 10)},${y - 9.4}L${x - 10},${y - 9.4}` : ''}`;
  return [
    // Un verre clair ne se teinte pas : l'œil garde son encre.
    ...(sun ? [{ d: bothSides(d), fill: '#26303C', opacity: 0.92 }] : []),
    // Le reflet passe devant un verre teinté ; sur un verre clair, il reste au bord et laisse voir l'œil.
    { d: bothSides(sun ? `M${x - 6},${y + 4}L${x + 2},${y - 6}M${x - 1},${y + 6}L${x + 7},${y - 4}` : `M${x + 5.6},${y + 7.4}L${x + 10.4},${y + 1.6}`), stroke: '#FFFFFF', width: 1.8, opacity: sun ? 0.42 : 0.75 },
    ...(look.glasses === 'half'
      ? [{ d: bothSides(`M${x - 13},${y + 4}L${x - 13},${y - 8}L${x + 14},${y - 9}L${x + 14},${y + 5}`), stroke: frame, width: 3 }]
      : [{ d: bothSides(d), stroke: frame, width }]),
    { d: onHead(bridge), stroke: frame, width: Math.min(width, 2.6) },
    { d: bothSides(`M${x + 14},${y - 3}L${ear},${y - 1.6}`), stroke: frame, width: Math.min(width, 2.6) },
  ];
}

export function jewelShapes(look: AvatarLook): AvatarShape[] {
  const tone = JEWEL[look.jewel];
  const edge = shade(tone, 0.26);
  const [ex, ey] = earLobe(look);
  const shapes: AvatarShape[] = [];
  switch (look.earrings) {
    case 'studs':
      shapes.push({ d: bothSides(ellipse(ex, ey, 2.5)), fill: tone, stroke: edge, width: 0.7 });
      break;
    case 'hoops':
      shapes.push({ d: bothSides(ellipse(ex + 0.4, ey + 5.4, 4.2, 5)), stroke: edge, width: 3 }, { d: bothSides(ellipse(ex + 0.4, ey + 5.4, 4.2, 5)), stroke: tone, width: 2 });
      break;
    case 'bigHoops':
      shapes.push({ d: bothSides(ellipse(ex + 0.8, ey + 9.4, 7.4, 9)), stroke: edge, width: 3.4 }, { d: bothSides(ellipse(ex + 0.8, ey + 9.4, 7.4, 9)), stroke: tone, width: 2.4 });
      break;
    case 'drops':
      shapes.push({ d: bothSides(`M${ex},${ey}L${ex + 0.4},${ey + 6}`), stroke: tone, width: 1.6 }, { d: bothSides(blob([[ex + 0.4, ey + 5, 1], [ex + 4.4, ey + 12], [ex + 0.4, ey + 16], [ex - 3.6, ey + 12]])), fill: tone, stroke: edge, width: 0.7 });
      break;
    case 'none':
      break;
  }
  if (look.piercing === 'nose') shapes.push({ d: onHead(ellipse(7, 14.4, 1.8)), fill: tone, stroke: edge, width: 0.6 });
  if (look.piercing === 'septum') shapes.push({ d: onHead('M-2.6,17.4C-3.6,22 3.8,22 2.8,17.4'), stroke: tone, width: 1.9 });
  if (look.piercing === 'brow') {
    const eye = eyesOf(look);
    shapes.push({ d: onHead(ellipse(eye.x + 7.4, eye.y - 22.4, 1.8) + ellipse(eye.x + 9, eye.y - 12.6, 1.8)), fill: tone, stroke: edge, width: 0.6 });
  }
  return shapes;
}

/** Appareil auditif : le contour derrière l'oreille et son petit tube. */
export function aidShapes(look: AvatarLook): AvatarShape[] {
  if (look.aid === 'none') return [];
  const color = CLOTH[look.aid];
  const x = faceWidthAt(look, 8) + 3;
  return [
    { d: bothSides(blob([[x + 1, -4], [x + 6.4, -5], [x + 8.6, 3], [x + 7, 11], [x + 3.6, 9], [x + 4.6, 3]])), fill: color, stroke: shade(color, 0.3), width: 0.8 },
    { d: bothSides(`M${x + 1.4},-3.4Q${x - 4},-2 ${x - 1.6},7.6`), stroke: light(color, 0.4), width: 1.5 },
    { d: bothSides(ellipse(x - 1.4, 8, 2.2)), fill: color },
  ];
}

// ---------------------------------------------------------------------------
// Tour de cou
// ---------------------------------------------------------------------------

export function neckShapes(look: AvatarLook): AvatarShape[] {
  const color = CLOTH[look.neckColor];
  const fine = detail(color, 0.26);
  const tone = JEWEL[look.jewel];
  switch (look.neck) {
    case 'none':
      return [];
    case 'camera':
      return [
        { d: pairOf('M14,158Q18,186 13,204'), stroke: '#3A2A26', width: 3.4 },
        { d: onBody(box(-7, 198, 14, 7, 2)), fill: shade(color, 0.3) },
        { d: onBody(box(-18, 203, 36, 25, 4)), fill: color },
        { d: onBody(box(-18, 210, 36, 11)), fill: '#2E343C' },
        { d: onBody(ellipse(0, 216, 9.6)), fill: '#D7DDE2' },
        { d: onBody(ellipse(0, 216, 7.2)), fill: '#23303C' },
        { d: onBody(ellipse(-2.4, 213.6, 2)), fill: '#8CCBE8' },
        { d: onBody(ellipse(13, 206.6, 1.8)), fill: '#FFC94A' },
      ];
    case 'scarf':
      return [
        { d: onBody(blob([[8, 168, 1], [20, 166, 1], [24, 206], [22, 218, 1], [8, 220, 1], [9, 196]])), fill: shade(color, 0.14) },
        { d: onBody('M9,214L23,212M9,208L23,206'), stroke: fine, width: 1.4 },
        { d: onBody(blob([[-19, 150], [0, 158], [19, 150], [23, 160], [14, 172], [0, 176], [-14, 172], [-23, 160]])), fill: color },
        { d: onBody('M-19,158Q0,168 20,157M-14,166Q2,172 15,165'), stroke: fine, width: 1.4, opacity: 0.7 },
      ];
    case 'necklace':
      return [{ d: onBody('M-14.4,157Q-9,184 0,186Q9,184 14.4,157'), stroke: tone, width: 1.7 }, { d: onBody(mapPath('M-7,1.4L7.6,-5.2L1.4,6.2L-1,2.2Z', (x, y) => [x, y + 190])), fill: tone, stroke: shade(tone, 0.26), width: 0.6 }];
    case 'pearls':
      return [{ d: onBody(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return ellipse(-Math.cos(a) * 15.6, 157 + Math.sin(a) * 17, 2.5); }).join('')), fill: look.jewel === 'gold' ? JEWEL.pearl : tone, stroke: '#CDBFA8', width: 0.7 }];
    case 'garland': {
      const spots = Array.from({ length: 13 }, (_, i): Point => { const a = (i / 12) * Math.PI; return [-Math.cos(a) * 22, 160 + Math.sin(a) * 48]; });
      return [
        ...spots.map(([x, y], i): AvatarShape => ({ d: onBody(curls(x, y, 3.8, 3.8, 5, 3.2, -90, 270)), fill: i % 3 === 0 ? '#FFC94A' : i % 3 === 1 ? color : light(color, 0.36) })),
        { d: onBody(spots.map(([x, y]) => ellipse(x, y, 1.9)).join('')), fill: '#FBF7F0' },
      ];
    }
    case 'headphones':
      return [
        { d: onBody('M-22,170C-26,146 26,146 22,170'), stroke: color, width: 6 },
        { d: pairOf(box(13, 164, 14, 22, 6)), fill: color },
        { d: pairOf(box(11, 167, 6, 16, 3)), fill: shade(color, 0.36) },
      ];
    case 'bandana':
      return [
        { d: onBody(blob([[-19, 156, 1], [0, 163], [19, 156, 1], [21, 164], [2, 194, 1], [-2, 194, 1], [-21, 164]])), fill: color },
        { d: onBody(ellipse(-9, 168, 1.6) + ellipse(9, 168, 1.6) + ellipse(0, 174, 1.6) + ellipse(-4, 183, 1.4) + ellipse(5, 182, 1.4)), fill: look.neckColor === 'white' ? '#F2603F' : '#FBF7F0' },
      ];
  }
}

// ---------------------------------------------------------------------------
// Sacs
// ---------------------------------------------------------------------------

export function bagShapes(look: AvatarLook, frame: Frame): { behind: AvatarShape[]; front: AvatarShape[] } {
  const color = CLOTH[look.bagColor];
  const fine = detail(color, 0.28);
  const dark = shade(color, 0.2);
  const { shoulder: s, chest, waist, hip, waistY } = frame;
  switch (look.bag) {
    case 'none':
      return { behind: [], front: [] };
    case 'backpack':
      return {
        behind: [
          { d: onBody('M-10,146C-10,134 10,134 10,146'), stroke: dark, width: 5 },
          { d: onBody(blob(mirrored([[0, 141], [s - 8, 143], [s + 8, 158], [s + 14, 196], [s + 11, 238], [s - 6, 252], [0, 254]]))), fill: color },
          { d: pairOf(blob([[s + 5, 196], [s + 18, 200], [s + 19, 232], [s + 6, 236]])), fill: dark },
        ],
        front: [
          { d: pairOf(`M${s - 15},162Q${s - 10},190 ${chest - 1},218`), stroke: color, width: 7.6 },
          { d: pairOf(`M${s - 15},162Q${s - 10},190 ${chest - 1},218`), stroke: fine, width: 1.1, opacity: 0.6 },
          { d: onBody(`M-${s - 13.4},186L${s - 13.4},186`), stroke: dark, width: 2.6 },
          { d: onBody(box(-4, 183, 8, 6, 1.6)), fill: '#FBF7F0' },
        ],
      };
    case 'belt':
      return {
        behind: [],
        front: [
          { d: onBody(blob([[-(waist + 4), waistY + 6, 1], [0, waistY + 12], [waist + 4, waistY + 6, 1], [waist + 5, waistY + 12, 1], [0, waistY + 18.6], [-(waist + 5), waistY + 12, 1]])), fill: dark },
          { d: onBody(blob([[-19, waistY + 6], [0, waistY + 4], [19, waistY + 6], [22, waistY + 16], [15, waistY + 27], [0, waistY + 29], [-15, waistY + 27], [-22, waistY + 16]])), fill: color },
          { d: onBody(`M-15,${waistY + 11}Q0,${waistY + 8.6} 15,${waistY + 11}`), stroke: fine, width: 1.6 },
        ],
      };
    case 'crossbody':
      return {
        behind: [],
        front: [
          { d: onBody(`M-${s - 14},161L${hip},${waistY + 20}`), stroke: dark, width: 3.8 },
          { d: onBody(box(hip - 15, waistY + 16, 32, 26, 6)), fill: color },
          { d: onBody(blob([[hip - 15, waistY + 18, 1], [hip + 17, waistY + 18, 1], [hip + 15, waistY + 30], [hip + 1, waistY + 34], [hip - 13, waistY + 30]])), fill: light(color, 0.14), stroke: fine, width: 1 },
          { d: onBody(ellipse(hip + 1, waistY + 32, 1.9)), fill: '#E5AE3B' },
        ],
      };
    case 'tote':
      return {
        behind: [],
        // Porté à l'épaule, devant la hanche : le bras passe par-dessus.
        front: [
          { d: onBody(`M-${s - 9},163Q-${s - 2},196 -${hip + 4},${waistY + 8}M-${s - 13},162Q-${s - 20},196 -${hip - 18},${waistY + 8}`), stroke: dark, width: 3.2 },
          { d: onBody(blob([[-(hip + 14), waistY + 6, 1], [-(hip - 26), waistY + 6, 1], [-(hip - 29), waistY + 48], [-(hip - 6), waistY + 51], [-(hip + 16), waistY + 48]])), fill: color, stroke: fine, width: 1 },
          { d: onBody(mapPath('M-15,3L16,-11L3,13L-2,4.6Z', (x, y) => [-(hip - 8) + x * 0.7, waistY + 28 + y * 0.7])), fill: look.bagColor === 'coral' ? '#FBF7F0' : '#F2603F' },
        ],
      };
  }
}

// ---------------------------------------------------------------------------
// Objets de voyage
// ---------------------------------------------------------------------------

export function itemShapes(look: AvatarLook, frame: Frame): { behind: AvatarShape[]; front: AvatarShape[] } {
  const color = CLOTH[look.itemColor];
  const fine = detail(color, 0.28);
  const dark = shade(color, 0.22);
  const floor = frame.floor;
  const [hx, hy] = armsOf(look, frame).left.hand;
  const side = frame.seated ? frame.hip + 62 : Math.max(frame.shoulder + 38, 78);
  switch (look.item) {
    case 'none':
      return { behind: [], front: [] };
    case 'suitcase': {
      const x = side - 18;
      const top = floor - 74;
      return {
        behind: [],
        front: [
          { d: onBody(`M${x + 9},${top}L${x + 9},${top - 34}L${x + 27},${top - 34}L${x + 27},${top}`), stroke: '#5A6671', width: 3.4 },
          { d: onBody(`M${x + 6},${top - 35}L${x + 30},${top - 35}`), stroke: '#23272F', width: 6 },
          { d: onBody(ellipse(x + 6, floor - 2, 4.4) + ellipse(x + 30, floor - 2, 4.4)), fill: '#23272F' },
          { d: onBody(box(x - 2, top, 40, 70, 8)), fill: color },
          { d: onBody(`M${x + 7},${top + 9}L${x + 7},${top + 61}M${x + 18},${top + 9}L${x + 18},${top + 61}M${x + 29},${top + 9}L${x + 29},${top + 61}`), stroke: fine, width: 2, opacity: 0.6 },
          { d: onBody(ellipse(x + 26, top + 21, 7)), fill: '#FBF7F0' },
          { d: onBody(mapPath('M-7,1.4L7.6,-5.2L1.4,6.2L-1,2.2Z', (px, py) => [x + 26 + px * 0.62, top + 21 + py * 0.62])), fill: '#0A7E8C' },
        ],
      };
    }
    case 'surfboard': {
      const x = -side - 4;
      const top = floor - 250;
      const d = onBody(blob([[x, top, 1], [x + 17, top + 60], [x + 19, top + 140], [x + 12, floor - 22], [x, floor - 4], [x - 12, floor - 22], [x - 19, top + 140], [x - 17, top + 60]]));
      return { behind: [{ d, fill: color }, { d: onBody(box(x - 30, top + 96, 60, 14) + box(x - 30, top + 118, 60, 7)), fill: '#FBF7F0', clip: d }, { d: onBody(`M${x},${top + 8}L${x},${floor - 8}`), stroke: fine, width: 1.8, opacity: 0.6 }], front: [] };
    }
    case 'skis': {
      const x = -side - 2;
      const top = floor - 226;
      const ski = (dx: number): string => onBody(blob([[x + dx - 4.6, floor, 1], [x + dx - 4.6, top + 20], [x + dx - 2, top + 4], [x + dx + 3, top], [x + dx + 4.6, top + 12], [x + dx + 4.6, floor, 1]]));
      return { behind: [{ d: ski(-6) + ski(7), fill: color }, { d: onBody(box(x - 12, floor - 116, 25, 9, 2) + box(x - 12, floor - 96, 25, 9, 2)), fill: '#23272F' }, { d: onBody(`M${x - 6},${top + 30}L${x - 6},${top + 70}M${x + 7},${top + 30}L${x + 7},${top + 70}`), stroke: '#FBF7F0', width: 2.4 }], front: [] };
    }
    case 'poles': {
      const x = frame.seated ? -side : hx;
      const from = frame.seated ? floor - 150 : hy - 16;
      return { behind: [{ d: onBody(`M${x},${from}L${x - 7},${floor - 2}`), stroke: '#8A97A3', width: 3 }, { d: onBody(`M${x},${from - 2}L${x - 0.9},${from + 22}`), stroke: color, width: 6.4 }, { d: onBody(ellipse(x - 6.4, floor - 12, 6, 2)), fill: dark }], front: [] };
    }
    case 'icecream':
      return {
        behind: [
          { d: onBody(blob([[hx - 6.4, hy - 15, 1], [hx + 6.4, hy - 15, 1], [hx, hy + 9, 1]])), fill: '#E0A15A' },
          { d: onBody(`M${hx - 4},${hy - 14}L${hx + 2},${hy + 1}M${hx + 4},${hy - 14}L${hx - 2},${hy + 1}`), stroke: '#B87447', width: 1 },
          { d: onBody(ellipse(hx, hy - 19, 8.4, 7.6)), fill: color },
          { d: onBody(ellipse(hx + 0.6, hy - 29, 6.8, 6.4)), fill: light(color, 0.5) },
          { d: onBody(ellipse(hx + 1, hy - 36.4, 2.4)), fill: '#C8342F' },
        ],
        front: [],
      };
    case 'cup':
      return {
        behind: [
          { d: onBody(blob([[hx - 7.4, hy - 19, 1], [hx + 7.4, hy - 19, 1], [hx + 5.4, hy + 9, 1], [hx - 5.4, hy + 9, 1]])), fill: '#FBF7F0' },
          { d: onBody(blob([[hx - 7, hy - 12, 1], [hx + 7, hy - 12, 1], [hx + 6, hy + 1, 1], [hx - 6, hy + 1, 1]])), fill: color },
          { d: onBody(box(hx - 8.6, hy - 22.4, 17.2, 4.4, 2)), fill: dark },
        ],
        front: [],
      };
    case 'map':
      return {
        behind: [
          { d: onBody(poly([[hx - 24, hy - 27], [hx - 8, hy - 31], [hx + 8, hy - 26], [hx + 22, hy - 30], [hx + 22, hy + 1], [hx + 8, hy + 5], [hx - 8, hy], [hx - 24, hy + 4]])), fill: '#F7ECD6', stroke: '#D9C6A2', width: 1 },
          { d: onBody(poly([[hx - 8, hy - 31], [hx + 8, hy - 26], [hx + 8, hy + 5], [hx - 8, hy]])), fill: '#E9DABB' },
          { d: onBody(`M${hx - 20},${hy - 8}Q${hx - 10},${hy - 18} ${hx},${hy - 11}Q${hx + 8},${hy - 5} ${hx + 16},${hy - 19}`), stroke: color, width: 2.2 },
          { d: onBody(ellipse(hx + 16, hy - 20, 3)), fill: '#F2603F' },
        ],
        front: [],
      };
    case 'guitar': {
      const x = side - 4;
      const low = floor - 26;
      return {
        behind: [],
        front: [
          { d: onBody(box(x - 3.4, floor - 158, 6.8, 80, 2)), fill: '#5B3726' },
          { d: onBody(box(x - 6, floor - 172, 12, 18, 3)), fill: '#3B2620' },
          { d: onBody(blob([[x, floor - 84], [x + 15, floor - 78], [x + 13, floor - 60], [x + 21, low - 12], [x + 15, floor - 4], [x, floor], [x - 15, floor - 4], [x - 21, low - 12], [x - 13, floor - 60], [x - 15, floor - 78]])), fill: color, stroke: dark, width: 1.6 },
          { d: onBody(ellipse(x, floor - 48, 7.4)), fill: '#3B2620' },
          { d: onBody(box(x - 9, floor - 24, 18, 4.4, 1)), fill: '#3B2620' },
          { d: onBody(`M${x - 1.4},${floor - 156}L${x - 1.4},${floor - 23}M${x + 1.4},${floor - 156}L${x + 1.4},${floor - 23}`), stroke: '#F5E3C4', width: 0.8 },
        ],
      };
    }
    case 'ball': {
      const x = side;
      const y = floor - 16;
      const d = onBody(ellipse(x, y, 17));
      return { behind: [], front: [{ d, fill: '#FBF7F0', stroke: '#D9CDBB', width: 1 }, { d: onBody(blob([[x - 17, y - 17, 1], [x - 2, y - 17], [x, y], [x - 13, y + 11], [x - 22, y + 2, 1]]) + blob([[x + 3, y + 18, 1], [x + 3, y + 3], [x + 14, y - 8], [x + 22, y - 2, 1], [x + 18, y + 18, 1]])), fill: color, clip: d }, { d: onBody(ellipse(x, y, 3.4)), fill: dark }] };
    }
    case 'float': {
      // La bouée passe autour de la taille.
      const y = frame.waistY + 18;
      const rx = frame.hip + 27;
      const ring = onBody(blob([[-rx, y - 4], [-(rx - 7), y - 12], [-(frame.waist + 3), y - 8], [0, y - 1], [frame.waist + 3, y - 8], [rx - 7, y - 12], [rx, y - 4], [rx - 5, y + 13], [rx * 0.55, y + 24], [0, y + 28], [-rx * 0.55, y + 24], [-(rx - 5), y + 13]]));
      return {
        behind: [{ d: onBody(blob([[-(rx - 2), y - 8], [-rx * 0.5, y - 19], [0, y - 22], [rx * 0.5, y - 19], [rx - 2, y - 8], [0, y]])), fill: dark }],
        front: [{ d: ring, fill: color }, { d: [-0.86, -0.3, 0.3, 0.86].map((k) => onBody(poly([[k * rx - 8, y - 20], [k * rx + 8, y - 20], [k * rx * 0.94 + 9, y + 36], [k * rx * 0.94 - 9, y + 36]]))).join(''), fill: '#FBF7F0', clip: ring }, { d: onBody(`M-${rx - 9},${y + 1}Q-${rx * 0.5},${y + 12} 0,${y + 15}`), stroke: '#FFFFFF', width: 2.4, opacity: 0.5 }],
      };
    }
  }
}
