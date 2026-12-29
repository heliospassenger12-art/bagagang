/** Coiffures et barbes. Chaque coiffure est faite d'une partie derrière la tête et d'une partie devant le front. */
import { mixHex } from '../postcardPalette';
import { HAIR, SKIN } from './colors';
import { chinOf, faceOutline, faceWidthAt, onHead } from './head';
import { blob, curls, detail, ellipse, flip, light, mapPath, mirrored, poly, shade, skinShade, type AvatarShape, type Point } from './kit';
import type { AvatarLook } from './options';

interface Strand {
  d: string;
  width: number;
}

interface HairForm {
  /** Derrière la tête (et derrière le corps). */
  back?: string;
  backStrands?: readonly Strand[];
  /** Devant le front, et devant les épaules pour les cheveux longs. */
  front?: string;
  frontStrands?: readonly Strand[];
  /** Cheveux rasés : la peau se voit à travers. */
  shaved?: string;
  /** Mèches dessinées d'un trait fin. */
  lines?: string;
  /** Élastiques. */
  ties?: string;
  /** Les pointes colorées : tout ce qui est plus bas que cette hauteur, ou le dessus de la coiffure. */
  tips: number | 'top';
}

const pairOf = (d: string): string => d + flip(d);

/** Cheveux tirés en arrière : raie au milieu ou non. */
const TIGHT = blob(mirrored([[0, -57], [24, -53], [40, -38], [45, -18], [43, 1, 1], [38, 4, 1], [35.4, -12], [25, -28], [11, -34], [0, -35.5]]));
const PARTED = blob(mirrored([[0, -57.5], [24, -53.5], [40, -38.5], [45, -18], [43, 2, 1], [38, 5, 1], [36.6, -9], [30, -21], [15, -31], [0, -41, 1]]));
const TIGHT_LINES = 'M-33,-18Q-27,-42 -5,-55M-19,-31Q-14,-46 -2,-56M33,-18Q27,-42 5,-55M19,-31Q14,-46 2,-56';
const PARTED_LINES = 'M0,-41L0,-57M-10,-36Q-24,-34 -39,-12M10,-36Q24,-34 39,-12M-8,-46Q-28,-44 -42,-18M8,-46Q28,-44 42,-18';

const SHORT_SIDES: readonly Point[] = [[43, 3, 1], [37.6, 4.4, 1]];
/** Contour d'une coupe courte : bord extérieur de gauche à droite, puis la ligne du front de droite à gauche. */
const cut = (outer: readonly Point[], hairline: readonly Point[]): string =>
  blob([[-43, 3, 1], ...outer, ...SHORT_SIDES, ...hairline, [-37.6, 4.4, 1]]);

const ROUND_TOP: readonly Point[] = [[-46.5, -14], [-44, -34], [-32, -52], [-10, -60], [14, -60], [34, -52], [45, -34], [46.5, -14]];

/** Une tresse : des maillons qui se chevauchent, de plus en plus fins. */
function braid(x: number, y: number, links: number, size: number, lean: number): { d: string; lines: string; end: readonly [number, number] } {
  let d = '';
  let lines = '';
  const step = size * 1.42;
  for (let i = 0; i < links; i += 1) {
    const s = size * (1 - i * 0.045);
    const cx = x + lean * i;
    const cy = y + step * i;
    d += blob([[cx - s, cy - s * 0.7], [cx, cy - s * 0.2], [cx + s, cy - s * 0.7], [cx + s * 0.94, cy + s * 0.5], [cx, cy + s * 1.36], [cx - s * 0.94, cy + s * 0.5]]);
    lines += `M${cx - s * 0.86},${cy + s * 0.34}L${cx},${cy + s * 0.98}L${cx + s * 0.86},${cy + s * 0.34}`;
  }
  return { d, lines, end: [x + lean * links, y + step * links - size * 0.4] };
}

function braids(x: number, y: number, links: number, size: number, lean: number) {
  const one = braid(x, y, links, size, lean);
  const [ex, ey] = one.end;
  const tuft = blob([[ex - 3.4, ey], [ex + 3.4, ey], [ex + 5.4, ey + 9], [ex, ey + 16], [ex - 5, ey + 9]]);
  return { d: one.d + tuft, lines: one.lines, tie: ellipse(ex, ey, 4.6, 3) };
}

/** Des mèches épaisses (locks) ou fines (tresses), du sommet du crâne vers le bas. */
function strands(count: number, width: number, bottom: number, spread: number, front: boolean): Strand[] {
  return Array.from({ length: count }, (_, i) => {
    const k = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const end = bottom - Math.abs(k) * 6 + (i % 3) * 5;
    if (front) {
      // De chaque côté du visage, jamais devant les yeux.
      const side = k < 0 ? -1 : 1;
      const far = 37 + Math.abs(k) * spread;
      return { d: `M${side * (4 + Math.abs(k) * 24)},${-54 + Math.abs(k) * 12}C${side * (far - 2)},${-46 + Math.abs(k) * 16} ${side * (far + 3)},-10 ${side * (far + 2)},${end}`, width };
    }
    return { d: `M${k * 34},-20C${k * (42 + spread)},0 ${k * (46 + spread)},20 ${k * (44 + spread)},${end}`, width };
  });
}

const BANGS_LONG: readonly Point[] = [[39, 30], [39.4, 4], [37, -10, 1], [20, -12.6], [0, -13.6]];

function longSides(bottom: number, wave: number): Point[] {
  // Bord extérieur, de la tempe droite vers le bas ; `wave` = largeur des ondulations.
  const points: Point[] = [];
  for (let y = 6, i = 0; y < bottom - 6; y += 17, i += 1) points.push([53 + (y / bottom) * 4 + (i % 2 ? wave : -wave * 0.4), y]);
  return points;
}

const LONG_BACK = (bottom: number, wave: number): string => blob(mirrored([[0, -60], [28, -55], [45, -37], [51.5, -12], ...longSides(bottom, wave), [54, bottom], [40, bottom + 8], [0, bottom + 7]]));

/** Deux rideaux de cheveux de chaque côté du visage, séparés par une raie en `part`. */
function curtains(bottom: number, wave: number, part: number): string {
  const right = longSides(bottom, wave);
  const inner: Point[] = [];
  for (let y = bottom - 10, i = 0; y > 12; y -= 19, i += 1) inner.push([38.6 + (i % 2 ? wave * 0.6 : 0), y]);
  return blob([
    [part - 6, -58], [part + 14, -60], [28, -55], [45, -37], [51.5, -12], ...right, [54, bottom], [44, bottom + 5], [37, bottom - 4, 1], ...inner, [38.6, 3], [34.6, -11], [21, -26], [part + 4, -39], [part, -46, 1],
    [part - 5, -38], [-26, -24], [-36, -9], [-38.6, 4], ...[...inner].reverse().map(([x, y]): Point => [-x, y]), [-37, bottom - 4, 1], [-44, bottom + 5], [-54, bottom], ...[...right].reverse().map(([x, y]): Point => [-x, y]), [-51.5, -12], [-45, -37], [-28, -55],
  ]);
}
const curtainLines = (bottom: number): string => {
  const low = Math.min(bottom - 14, 74);
  return `M8,-52Q34,-44 44,-8Q48,${low * 0.4} 47,${low}M-10,-52Q-34,-44 -44,-8Q-48,${low * 0.4} -47,${low}M4,-44Q24,-36 38,-12M-8,-44Q-24,-36 -38,-12`;
};

const sideCurls = (bottom: number, reach: number, radius: number): string => {
  let d = '';
  for (let y = -14, i = 0; y < bottom; y += radius * 1.24, i += 1) {
    const x = 44 + reach * Math.sin(Math.min(1, (y + 24) / 60) * 1.5) + (i % 2 ? 3 : -2);
    d += ellipse(x, y, radius) + ellipse(-x, y, radius) + ellipse(x - radius * 1.1, y + 4, radius * 0.94) + ellipse(-(x - radius * 1.1), y + 4, radius * 0.94);
  }
  return d;
};

const HAIR_FORMS: Record<AvatarLook['hair'], () => HairForm> = {
  bald: () => ({ tips: 'top' }),
  shaved: () => ({ shaved: blob(mirrored([[0, -48.4], [23, -44.4], [38, -28], [41, -8], [40, 5, 1], [37, 5, 1], [35.6, -10], [29, -23], [14, -29.5], [0, -31]])), tips: 'top' }),
  balding: () => ({ front: pairOf(blob([[37.4, 7, 1], [44, 6, 1], [48, -7], [46, -21], [39, -31.6], [34.6, -25], [36.4, -10]])), lines: 'M-9,-45Q-4,-55 7,-52M-3,-46Q2,-53 12,-49M42,-24Q45,-12 43,0M-42,-24Q-45,-12 -43,0', tips: 'top' }),
  short: () => ({
    front: cut(ROUND_TOP, [[36.4, -9], [31, -20], [18, -27], [2, -24.6], [-15, -29], [-30, -21], [-36.4, -9]]),
    lines: 'M-24,-52Q-8,-46 -2,-30M0,-57Q14,-48 17,-32M26,-52Q36,-40 37,-22M-38,-38Q-32,-32 -31,-24',
    tips: 'top',
  }),
  side: () => ({
    front: cut([[-46, -12], [-45, -30], [-35, -47], [-20, -56], [6, -63], [30, -57], [45.4, -39], [47, -14]], [[37.2, -5], [33, -14], [20, -18.4], [2, -23], [-12, -33], [-19, -45, 1], [-27, -31], [-35.4, -14]]),
    lines: 'M-18,-46Q8,-52 30,-38M-14,-39Q10,-40 35,-20M-24,-50Q-37,-38 -41,-16',
    tips: 'top',
  }),
  crop: () => ({
    front: cut(ROUND_TOP, [[36.4, -8], [33, -17, 1], [25, -13.4, 1], [19, -19, 1], [10, -14, 1], [3, -19.4, 1], [-6, -14, 1], [-13, -19, 1], [-22, -13.6, 1], [-33, -17, 1], [-36.4, -8]]),
    lines: 'M-20,-50Q-20,-34 -14,-22M-2,-55Q-2,-38 3,-22M16,-54Q20,-38 19,-22M30,-48Q35,-36 33,-20',
    tips: 'top',
  }),
  quiff: () => ({
    front: cut([[-46, -14], [-44, -32], [-38, -48], [-32, -64], [-12, -75], [14, -76], [35, -67], [45, -50], [46.4, -30], [46.4, -14]], [[35.8, -10], [28, -24], [12, -31], [-8, -30], [-26, -25], [-35.8, -10]]),
    lines: 'M-27,-28C-26,-50 -10,-65 14,-67M-13,-31C-10,-49 6,-59 29,-58M5,-32C9,-45 20,-50 39,-47',
    tips: 'top',
  }),
  fade: () => ({
    shaved: pairOf(blob([[37.6, 4.4, 1], [42.6, 3, 1], [43.6, -12], [41.4, -28], [35, -38], [30, -27], [35.6, -11]])),
    front: blob([[-38, -28, 1], [-39.4, -46], [-27, -62], [-4, -67.6], [20, -66.6], [36, -54], [39.6, -38], [37, -27, 1], [26, -26], [8, -31], [-10, -30], [-26, -25]]),
    lines: 'M-25,-52Q-16,-40 -14,-31M-4,-60Q4,-46 4,-32M18,-59Q26,-46 24,-28',
    tips: 'top',
  }),
  spiky: () => ({
    front: cut(
      [[-46, -14], [-51, -29, 1], [-43, -35], [-46, -54, 1], [-32, -50], [-29, -69, 1], [-15, -58], [-5, -78, 1], [6, -60], [21, -74, 1], [24, -56], [42, -61, 1], [39, -44], [52, -40, 1], [45.6, -26], [46, -14]],
      [[35.8, -10], [31, -21, 1], [23, -18, 1], [16, -28, 1], [6, -21, 1], [-1, -29, 1], [-10, -21, 1], [-17, -28, 1], [-26, -18, 1], [-31, -21, 1], [-35.8, -10]],
    ),
    tips: 'top',
  }),
  curlyShort: () => ({
    back: ellipse(0, -14, 46, 42),
    front: cut(ROUND_TOP, [[36.4, -8], [30, -20], [0, -27], [-30, -20], [-36.4, -8]]) + curls(0, -19, 42, 38, 13, 10, 172, 368) + curls(0, -27, 27, 5, 6, 7.4, 180, 360) + curls(0, -40, 26, 12, 6, 11, 180, 360),
    lines: 'M-26,-44Q-20,-50 -15,-44Q-14,-39 -19,-38M2,-52Q9,-57 13,-50Q13,-45 7,-45M24,-38Q31,-42 34,-35Q33,-30 28,-31M-6,-32Q0,-36 4,-31',
    tips: 'top',
  }),
  afroShort: () => ({
    back: ellipse(0, -18, 52, 48),
    front: blob(mirrored([[0, -66], [26, -61], [46, -42], [53, -18], [50, 2], [44, 10], [38, 6, 1], [36.4, -9], [29, -23], [14, -29.5], [0, -31]])) + curls(0, -18, 48.6, 45, 21, 7.4, 158, 382),
    lines: 'M-30,-44Q-26,-49 -22,-45M-6,-54Q-2,-59 2,-55M20,-50Q25,-54 28,-49M36,-32Q41,-35 43,-30M-43,-28Q-39,-33 -36,-28',
    tips: 'top',
  }),
  afro: () => ({
    back: ellipse(0, -28, 66, 60) + curls(0, -28, 63, 56, 26, 9.4),
    front: blob(mirrored([[0, -88], [36, -80], [61, -56], [69, -24], [62, 6], [50, 19], [41, 14], [37.6, 2], [35.8, -10], [28, -23], [14, -29.5], [0, -31]])) + curls(0, -28, 63, 56, 23, 9.4, 146, 394),
    lines: 'M-42,-52Q-37,-58 -32,-53M-10,-70Q-4,-76 1,-71M26,-62Q32,-67 36,-61M46,-34Q52,-38 54,-32M-56,-26Q-51,-32 -47,-27M-20,-46Q-15,-51 -11,-46M12,-46Q18,-50 21,-45',
    tips: 'top',
  }),
  pixie: () => ({
    front: blob([[-40, 15, 1], [-45, 6], [-47, -12], [-46, -32], [-34, -51], [-12, -60], [14, -60], [35, -52], [46, -34], [47.6, -12], [45, 8], [40, 17, 1], [38, 2], [35, -5], [24, -12], [6, -19], [-10, -29], [-20, -43, 1], [-30, -26], [-36.6, -8], [-38, 4]]),
    lines: 'M-18,-45Q8,-46 32,-22M-14,-51Q16,-52 40,-24M-26,-46Q-38,-34 -42,-8',
    tips: 'top',
  }),
  bowl: () => ({ front: blob(mirrored([[0, -61], [26, -56], [45, -38], [50.4, -14], [49, 8, 1], [41, 3], [37.6, -10, 1], [20, -12], [0, -12.6]])), lines: 'M0,-60Q-3,-36 -2,-15M-16,-57Q-26,-38 -24,-14M16,-57Q26,-38 24,-14M-30,-50Q-44,-32 -44,-4M30,-50Q44,-32 44,-4', tips: -22 }),
  mullet: () => ({
    back: blob(mirrored([[0, -40], [38, -24], [46, 6], [51, 36], [47, 58], [30, 64], [0, 62]])),
    front: cut(ROUND_TOP, [[36.4, -9], [30, -20], [18, -24], [4, -20], [-14, -26], [-30, -20], [-36.4, -9]]),
    lines: 'M-24,-52Q-10,-44 -6,-28M0,-57Q12,-46 14,-27M26,-52Q36,-40 37,-22',
    tips: 34,
  }),
  mohawk: () => ({
    shaved: blob(mirrored([[0, -48.4], [23, -44.4], [38, -28], [41, -8], [40, 5, 1], [37, 5, 1], [35.6, -10], [29, -23], [14, -29.5], [0, -31]])),
    front: blob([[-11, -33], [-15, -52], [-19, -70, 1], [-10, -72], [-8, -90, 1], [2, -80], [12, -92, 1], [13, -74], [21, -72, 1], [16, -52], [11, -33], [0, -30]]),
    lines: 'M-5,-36Q-8,-56 -4,-78M5,-36Q8,-56 8,-80',
    tips: 'top',
  }),
  bob: () => ({
    back: blob(mirrored([[0, -60], [28, -54], [46, -34], [52, -4], [53.6, 24], [48, 42], [30, 47], [0, 46]])),
    front: blob([[-50, 40], [-54, 22], [-52, -8], [-45, -35], [-29, -54], [-6, -61], [22, -58], [43, -40], [51.6, -12], [54, 18], [50, 40], [41, 43, 1], [38.4, 24], [38.6, 5], [35, -10], [22, -24], [-2, -36], [-11, -45, 1], [-21, -33], [-34, -15], [-38.6, 5], [-38.4, 24], [-41, 43, 1]]),
    lines: 'M-9,-46Q20,-46 42,-10Q47,12 46,32M-13,-46Q-34,-36 -44,-8Q-47,12 -46,32M-4,-42Q18,-38 36,-14',
    tips: 16,
  }),
  bobFringe: () => ({
    back: blob(mirrored([[0, -60], [28, -54], [46, -34], [52, -4], [53.6, 24], [48, 42], [30, 47], [0, 46]])),
    front: blob(mirrored([[0, -61], [28, -55], [45, -37], [51.6, -12], [54, 18], [50, 40], [41, 43, 1], ...BANGS_LONG])),
    lines: 'M0,-59Q-2,-36 -1,-16M-14,-57Q-21,-38 -20,-15M14,-57Q21,-38 20,-15M-28,-51Q-44,-28 -46,30M28,-51Q44,-28 46,30',
    tips: 16,
  }),
  wavyMid: () => ({ back: LONG_BACK(56, 5), front: curtains(54, 5, -9), lines: curtainLines(60), tips: 30 }),
  curlyMid: () => ({
    back: ellipse(0, -8, 54, 50) + sideCurls(42, 11, 11),
    front: blob([[-46, 30], [-50, 0], [-46, -32], [-29, -53], [-6, -61], [22, -58], [43, -40], [50, -10], [48, 30], [40, 24], [38.4, 4], [33, -12], [18, -25], [-4, -36], [-10, -43, 1], [-20, -32], [-33, -15], [-38.4, 4], [-40, 24]]) + sideCurls(36, 8, 9.6) + curls(0, -22, 42, 38, 13, 9, 176, 364),
    lines: 'M44,-6Q52,-8 52,0Q48,4 45,1M-44,-6Q-52,-8 -52,0Q-48,4 -45,1M46,18Q54,17 53,25M-46,18Q-54,17 -53,25M-22,-48Q-16,-54 -11,-49M16,-51Q22,-55 26,-50',
    tips: 18,
  }),
  long: () => ({ back: LONG_BACK(98, 0), front: curtains(92, 0, -4), lines: curtainLines(98), tips: 58 }),
  longFringe: () => ({
    back: LONG_BACK(98, 0),
    front: blob(mirrored([[0, -61], [28, -55], [45, -37], [51.6, -12], ...longSides(92, 0), [54, 92], [44, 97], [37, 88, 1], [38.6, 60], ...BANGS_LONG])),
    lines: 'M0,-59Q-2,-36 -1,-16M-14,-57Q-21,-38 -20,-15M14,-57Q21,-38 20,-15M-28,-51Q-45,-24 -47,72M28,-51Q45,-24 47,72',
    tips: 58,
  }),
  longWavy: () => ({ back: LONG_BACK(96, 6), front: curtains(88, 6, 10), lines: curtainLines(94), tips: 52 }),
  longCurly: () => ({
    back: ellipse(0, -8, 56, 52) + blob(mirrored([[0, -20], [50, 0], [56, 60], [40, 92], [0, 90]])) + sideCurls(88, 16, 12.4),
    front: blob([[-50, 60], [-52, 0], [-47, -32], [-29, -54], [-4, -62], [24, -58], [44, -40], [52, -8], [50, 60], [42, 52], [38.4, 4], [33, -12], [20, -26], [4, -38], [0, -45, 1], [-6, -38], [-20, -28], [-33, -14], [-38.4, 4], [-42, 52]]) + sideCurls(74, 12, 10.6) + curls(0, -22, 43, 38, 13, 9.6, 176, 364),
    lines: 'M46,-4Q55,-6 55,2Q50,7 47,3M-46,-4Q-55,-6 -55,2Q-50,7 -47,3M50,24Q59,23 58,32M-50,24Q-59,23 -58,32M50,50Q59,49 58,58M-50,50Q-59,49 -58,58M-22,-49Q-16,-55 -11,-50M16,-52Q22,-56 26,-51',
    tips: 46,
  }),
  bun: () => ({ back: ellipse(0, -66, 17.5, 15.5), front: TIGHT, lines: `${TIGHT_LINES}M-11,-70Q-2,-79 10,-72M-12,-62Q0,-70 13,-63`, ties: blob([[-10, -56], [0, -58.4], [10, -56], [9, -52.6], [0, -55], [-9, -52.6]]), tips: 'top' }),
  lowBun: () => ({ back: ellipse(43, 31, 15, 14), front: blob([[-43, 4, 1], [-46, -14], [-43, -34], [-29, -52], [-8, -58.6], [16, -57], [36, -46], [46, -24], [46, 6], [43, 14, 1], [38.4, 4], [35, -10], [23, -23], [2, -34], [-14, -44, 1], [-24, -31], [-35, -13], [-38.4, 4, 1]]), lines: 'M-12,-45Q18,-44 42,-10M-10,-51Q24,-50 44,-14M-18,-47Q-34,-36 -42,-12M36,24Q44,20 52,27M34,33Q43,28 54,35', tips: 24 }),
  pony: () => ({
    back: blob([[-2, -50], [12, -66], [36, -70], [56, -56], [66, -28], [68, 6], [62, 34], [54, 50, 1], [50, 28], [47, 0], [40, -24], [22, -40]]),
    front: TIGHT,
    lines: `${TIGHT_LINES}M24,-62Q50,-52 58,-10Q60,14 56,38M34,-54Q50,-34 53,0`,
    ties: blob([[8, -60], [16, -66], [23, -60], [16, -51]]),
    tips: 4,
  }),
  pigtails: () => ({
    back: pairOf(blob([[38, -20], [50, -28], [66, -18], [74, 8], [72, 36], [62, 60, 1], [56, 38], [50, 16], [42, 0]])),
    front: PARTED,
    lines: `${PARTED_LINES}M52,-18Q66,4 64,40M-52,-18Q-66,4 -64,40`,
    ties: pairOf(ellipse(46, -13, 6, 7)),
    tips: 24,
  }),
  braids: () => {
    const right = braids(45, 14, 8, 8, 0.5);
    return { front: PARTED + pairOf(right.d), lines: PARTED_LINES + pairOf(right.lines), ties: pairOf(right.tie), tips: 76 };
  },
  sideBraid: () => {
    const one = braids(43, 20, 7, 11, 0.6);
    return {
      back: ellipse(30, 18, 18, 18),
      front: blob([[-43, 4, 1], [-46, -14], [-43, -34], [-29, -52], [-8, -59.6], [16, -58], [37, -46], [48, -22], [52, 6], [48, 24], [38, 24, 1], [38.6, 4], [35, -10], [23, -22], [2, -33], [-14, -44, 1], [-24, -31], [-35, -13], [-38.4, 4, 1]]) + one.d,
      lines: `M-12,-45Q18,-44 42,-8M-10,-51Q26,-50 47,-8M-18,-47Q-34,-36 -42,-12${one.lines}`,
      ties: one.tie,
      tips: 84,
    };
  },
  cornrows: () => ({
    backStrands: strands(9, 5.6, 62, 0, false),
    front: TIGHT,
    lines: 'M0,-35L0,-57M-9,-34Q-10,-48 -6,-57M9,-34Q10,-48 6,-57M-18,-31Q-21,-46 -14,-56M18,-31Q21,-46 14,-56M-26,-26Q-31,-40 -23,-53M26,-26Q31,-40 23,-53M-32,-18Q-39,-30 -33,-46M32,-18Q39,-30 33,-46M-36,-9Q-43,-18 -41,-34M36,-9Q43,-18 41,-34',
    tips: 34,
  }),
  locs: () => ({ backStrands: strands(9, 10, 44, 2, false), front: PARTED, frontStrands: strands(10, 9, 36, 12, true), tips: 18 }),
  boxBraids: () => ({ backStrands: strands(15, 6, 96, 6, false), front: PARTED, frontStrands: strands(14, 5, 88, 14, true), lines: PARTED_LINES, tips: 60 }),
  puffs: () => ({ back: pairOf(ellipse(35, -51, 21) + curls(35, -51, 19, 19, 12, 6.4)), front: PARTED, lines: `${PARTED_LINES}M26,-58Q31,-63 36,-58M40,-48Q45,-52 48,-47M-26,-58Q-31,-63 -36,-58M-40,-48Q-45,-52 -48,-47`, ties: pairOf(ellipse(25, -40, 5.4, 6.4)), tips: 'top' }),
};

/** Au-dessus de cette ligne, un chapeau posé cache les cheveux ; sur les côtés, ils sont aplatis par le bord. */
const UNDER_HAT = onHead(blob([[-120, 14], [-66, -10], [-46, -31], [0, -36], [46, -31], [66, -10], [120, 14], [120, 320, 1], [-120, 320, 1]]));

/** Bord irrégulier : des pointes colorées ne s'arrêtent pas sur une ligne droite. */
const tipsZone = (from: number, top: boolean): string => {
  const edge = Array.from({ length: 27 }, (_, i): Point => [-104 + i * 8, from + (i % 2 ? 4.4 : -4.4)]);
  return onHead(poly(top ? [...edge, [110, -160], [-110, -160]] : [...edge, [110, 260], [-110, 260]]));
};

export interface HairLayers {
  back: AvatarShape[];
  front: AvatarShape[];
  /** Ombre des cheveux sur le front, à poser sur la peau. */
  shadow: AvatarShape[];
}

/** `under` : un chapeau aplatit le dessus ; `hidden` : un foulard ou un turban cache tout. */
export function hairLayers(look: AvatarLook, under: boolean): HairLayers {
  const form = HAIR_FORMS[look.hair]();
  const color = HAIR[look.hairColor];
  const fine = detail(color, 0.2);
  const tips = look.hairTips === 'none' ? null : HAIR[look.hairTips];
  const clip = under ? { clip: UNDER_HAT } : {};
  const zone = form.tips === 'top' ? tipsZone(-46, true) : tipsZone(form.tips, false);
  const showTips = tips !== null && !(under && form.tips === 'top');

  const filled = (d: string | undefined, fill: string): AvatarShape[] =>
    d ? [{ d: onHead(d), fill, ...clip }, ...(showTips ? [{ d: onHead(d), fill: fill === color ? (tips as string) : shade(tips as string, 0.16), clip: zone }] : [])] : [];
  const strandShapes = (list: readonly Strand[] | undefined, base: string): AvatarShape[] =>
    (list ?? []).flatMap((one, i) => [
      { d: onHead(one.d), stroke: i % 2 ? base : shade(base, 0.2), width: one.width, ...clip },
      ...(showTips ? [{ d: onHead(one.d), stroke: i % 2 ? (tips as string) : shade(tips as string, 0.14), width: one.width, clip: zone }] : []),
    ]);

  const behind = shade(color, 0.16);
  return {
    back: [...filled(form.back, behind), ...strandShapes(form.backStrands, behind)],
    front: [
      // Une couleur pleine, et non transparente : au bord de la tête, on verrait le décor à travers.
      ...(form.shaved ? [{ d: onHead(form.shaved), fill: mixHex(SKIN[look.skin], color, 0.42), clip: under ? UNDER_HAT : faceOutline(look, 1.4) }] : []),
      ...strandShapes(form.frontStrands, color),
      ...filled(form.front, color),
      ...(form.lines ? [{ d: onHead(form.lines), stroke: fine, width: 1.3, opacity: 0.62, ...clip }] : []),
      ...(form.ties ? [{ d: onHead(form.ties), fill: '#F2603F', ...clip }] : []),
      ...((look.hair === 'bald' || look.hair === 'balding') && !under ? [{ d: onHead('M-22,-36Q-10,-43 4,-42'), stroke: light(SKIN[look.skin], 0.55), width: 3, opacity: 0.6 }] : []),
    ],
    shadow: form.front && !form.frontStrands ? [{ d: mapPath(onHead(form.front), (x, y) => [x, y + 3]), fill: skinShade(SKIN[look.skin], 0.42), opacity: 0.42, clip: faceOutline(look) }] : [],
  };
}

// ---------------------------------------------------------------------------
// Barbe et moustache
// ---------------------------------------------------------------------------

/** La barbe suit la mâchoire de chaque visage : bord extérieur sur le contour, bord intérieur sous les joues. */
function beardShape(look: AvatarLook, grow: number, drop: number, cheek: number): string {
  const chin = chinOf(look);
  const side = (y: number, more: number): Point => [faceWidthAt(look, y) + more, y];
  return onHead(
    blob(
      mirrored([
        [0, 19.6], [7, 20], [15.4, 23], [22, cheek], [29, cheek - 9], [34, cheek - 18], [faceWidthAt(look, 4) - 3.4, 4, 1], [faceWidthAt(look, 4) + 0.6, 3, 1],
        side(14, grow * 0.4), side(26, grow * 0.8), side(36, grow), [faceWidthAt(look, 42) * 0.86 + grow, chin - 3 + drop * 0.5], [faceWidthAt(look, 45) * 0.5, chin - 1 + drop * 0.9], [0, chin + drop],
      ]),
    ),
  );
}
/** La moustache se pose entre le nez et le sourire. */
const MOUSTACHE = blob([[0, 21], [5.6, 18.8], [12.4, 20.4], [18.4, 26.4, 1], [11, 27.2], [4, 26.6], [0, 25.6], [-4, 26.6], [-11, 27.2], [-18.4, 26.4, 1], [-12.4, 20.4], [-5.6, 18.8]]);
const HANDLEBAR = blob([[0, 21], [6, 18.8], [13, 21], [19.6, 23.4], [24.6, 18, 1], [24.4, 24.4], [17.6, 28.4], [9, 27.4], [3, 26.4], [0, 25.6], [-3, 26.4], [-9, 27.4], [-17.6, 28.4], [-24.4, 24.4], [-24.6, 18, 1], [-19.6, 23.4], [-13, 21], [-6, 18.8]]);

export function beard(look: AvatarLook): AvatarShape[] {
  if (look.beard === 'none') return [];
  const color = look.beardColor === 'same' ? (look.hairColor === 'platinum' ? shade(HAIR.platinum, 0.16) : HAIR[look.hairColor]) : HAIR[look.beardColor];
  const fine = detail(color, 0.18);
  const chin = chinOf(look);
  if (look.beard === 'moustache') return [{ d: onHead(MOUSTACHE), fill: color }];
  if (look.beard === 'handlebar') return [{ d: onHead(HANDLEBAR), fill: color }];
  if (look.beard === 'stubble') return [{ d: beardShape(look, 0.2, 0.3, 27), fill: color, opacity: 0.3 }];
  if (look.beard === 'goatee') {
    return [{ d: onHead(blob([[-18.6, 28], [-13, 21.4], [0, 19.8], [13, 21.4], [18.6, 28], [17.4, 39], [11.6, chin], [0, chin + 3.4], [-11.6, chin], [-17.4, 39]])), fill: color }];
  }
  const long = look.beard === 'long';
  const d = beardShape(look, long ? 4.2 : look.beard === 'full' ? 3.6 : 2.4, long ? 34 : look.beard === 'full' ? 12 : 2.6, look.beard === 'short' ? 28 : 25);
  const low = chin + (long ? 24 : 4);
  return [{ d, fill: color }, { d: onHead(`M-14,40Q-12,${low - 6} -6,${low}M0,43L0,${low + 2}M14,40Q12,${low - 6} 6,${low}`), stroke: fine, width: 1.2, opacity: look.beard === 'short' ? 0 : 0.5 }];
}
