/**
 * Visage : contour, oreilles, yeux, cils, sourcils, nez, bouche, taches, rides. Tout est posé autour du centre de la tête.
 *
 * Décision du propriétaire (29/12/2026) : les yeux et le sourire sont ceux des personnages de BagaGang, sur les pochettes de
 * l'accueil. De petits ovales foncés (ou deux arcs qui rient), un nez d'un seul trait, un grand sourire simple. JAMAIS de blanc
 * autour de l'œil, d'iris clair, de gros cils ni de lèvres dessinées : le premier essai faisait peur.
 */
import { mixHex } from '../postcardPalette';
import { EYES, HAIR, INK, LIPS, SHADOW, SKIN } from './colors';
import { blob, ellipse, flip, luma, mapPath, mirrored, remember, shade, skinShade, tube, type AvatarShape, type Point } from './kit';
import type { AvatarLook } from './options';

/** Centre de la tête dans le dessin. */
export const HEAD_X = 120;
export const HEAD_Y = 109;
/** La tête s'écrit en grand (demi-largeur 40) et se pose plus petite : les proportions des voyageurs, jamais une grosse tête. */
export const HEAD_SCALE = 0.74;

/** Pose un tracé écrit autour du centre de la tête. */
export const onHead = remember((d) => mapPath(d, (x, y) => [x * HEAD_SCALE + HEAD_X, y * HEAD_SCALE + HEAD_Y]));
/** Le même calcul pour un cadre : x, y, largeur, hauteur. */
export const frameOnHead = (x: number, y: number, w: number, h = w): readonly [number, number, number, number] => [x * HEAD_SCALE + HEAD_X, y * HEAD_SCALE + HEAD_Y, w * HEAD_SCALE, h * HEAD_SCALE];
/** Les traits rapetissent avec la tête. */
export const headLines = (shapes: readonly AvatarShape[]): AvatarShape[] => shapes.map((shape) => (shape.width === undefined ? shape : { ...shape, width: Math.round(shape.width * HEAD_SCALE * 100) / 100 }));
/** Le même tracé à droite et à gauche. */
export const bothSides = (d: string): string => onHead(d) + onHead(flip(d));

/** Moitié droite de chaque forme de visage, du sommet au menton. Le haut du crâne est le même pour tous : coiffures et chapeaux s'y posent. */
const FACE: Record<AvatarLook['face'], readonly Point[]> = {
  oval: [[0, -47], [23, -43], [37, -27], [40, -4], [37.4, 15], [29, 33], [15.5, 45.4], [0, 50]],
  round: [[0, -47], [23, -43], [37, -27], [42, -3], [41, 16], [33, 33], [18, 44], [0, 47.6]],
  square: [[0, -47], [23, -43], [37, -27], [40.5, -4], [40.4, 17], [36, 34], [21, 46], [0, 49]],
  heart: [[0, -47], [23, -43], [38, -27], [41.4, -6], [37, 13], [26.4, 31], [13, 44.4], [0, 49.6]],
  long: [[0, -47], [23, -43], [36.5, -27], [38.8, -4], [36.6, 19], [28.6, 39], [15, 51], [0, 55.4]],
  diamond: [[0, -47], [22, -43], [35.6, -27], [41.8, -4], [37.4, 13], [25, 33], [11, 47], [0, 52]],
  full: [[0, -47], [23, -43], [38, -27], [43.6, -2], [45, 18], [38, 36], [21, 46.6], [0, 50]],
};

/** Contour du visage, agrandi de `grow` points (barbe, foulard). */
export function faceOutline(look: AvatarLook, grow = 0): string {
  const points = FACE[look.face].map(([x, y]): Point => {
    const far = Math.hypot(x, y) || 1;
    return [x + (x / far) * grow, y + (y / far) * grow];
  });
  return onHead(blob(mirrored(points)));
}

/** Demi-largeur du visage à une hauteur donnée : la barbe suit la mâchoire. */
export function faceWidthAt(look: AvatarLook, y: number): number {
  const points = FACE[look.face];
  for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1] as Point, points[i] as Point];
    if (y <= b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1);
  }
  return 0;
}
export const chinOf = (look: AvatarLook): number => (FACE[look.face].at(-1) as Point)[1];

// ---------------------------------------------------------------------------
// Yeux
// ---------------------------------------------------------------------------

/** Un œil : un petit ovale plein. `tilt` : penché, en degrés (vers l'extérieur) ; `cheek` : la joue remonte, le bas est caché. */
interface EyeForm {
  rx: number;
  ry: number;
  tilt?: number;
  cheek?: true;
  shine?: true;
}
const EYE: Record<Exclude<AvatarLook['eyes'], 'smiling' | 'calm' | 'wink'>, EyeForm> = {
  oval: { rx: 4.6, ry: 7.4 },
  round: { rx: 5.5, ry: 5.9 },
  dot: { rx: 3.7, ry: 4 },
  big: { rx: 5.9, ry: 8.9 },
  bright: { rx: 5.5, ry: 8, shine: true },
  upturned: { rx: 4.7, ry: 7.2, tilt: 9 },
  droopy: { rx: 4.7, ry: 7.2, tilt: -12 },
  cheeky: { rx: 6, ry: 7.4, cheek: true },
};

const EYE_SIZE: Record<AvatarLook['eyeSize'], number> = { small: 0.84, medium: 1, large: 1.18 };
const EYE_GAP: Record<AvatarLook['eyeGap'], number> = { close: 14.6, medium: 16.6, far: 18.8 };
const EYE_LINE: Record<AvatarLook['eyeHeight'], number> = { high: -1.6, medium: 1.6, low: 4.8 };

interface EyeSpot {
  /** Centre de l'œil droit (le gauche est son miroir) et taille. */
  x: number;
  y: number;
  k: number;
}
const eyeSpot = (look: AvatarLook): EyeSpot => ({ x: EYE_GAP[look.eyeGap], y: EYE_LINE[look.eyeHeight], k: EYE_SIZE[look.eyeSize] });

/** Sur une peau foncée, l'encre se fonce aussi : les yeux et le sourire se voient toujours. */
const inkOn = (look: AvatarLook): string => (luma(SKIN[look.skin]) < 0.34 ? '#08171E' : INK);

const n = (value: number) => String(Math.round(value * 100) / 100);
const p = (x: number, y: number) => `${n(x)},${n(y)}`;

/** Le même tracé, penché autour d'un point. */
const lean = (d: string, cx: number, cy: number, degrees: number): string => {
  const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return mapPath(d, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
};

/** Un petit cil qui part du bord de l'œil, vers le haut et l'extérieur. `turn` : 0 = droit vers le haut, 90 = vers la tempe. */
function lash(x: number, y: number, rx: number, ry: number, turn: number, size: number): string {
  const a = (turn * Math.PI) / 180;
  const [sx, sy] = [x + Math.sin(a) * rx * 0.86, y - Math.cos(a) * ry * 0.92];
  const [tx, ty] = [sx + Math.sin(a) * size, sy - Math.cos(a) * size * 0.8 - size * 0.24];
  return `M${p(sx, sy)}Q${p(sx + Math.sin(a) * size * 0.62, sy - Math.cos(a) * size * 0.3)} ${p(tx, ty)}`;
}
const LASHES: Record<'fine' | 'long', readonly number[]> = { fine: [58], long: [26, 50, 76] };

/** Un œil ouvert : un seul ovale plein et foncé, comme sur les pochettes. */
function openEye(look: AvatarLook, form: EyeForm, place: (d: string) => string): AvatarShape[] {
  const { x, y, k } = eyeSpot(look);
  const [rx, ry] = [form.rx * k, form.ry * k];
  const turned = (d: string) => place(form.tilt ? lean(d, x, y, form.tilt) : d);
  const ink = inkOn(look);
  const shapes: AvatarShape[] = [];
  const oval = form.cheek
    ? place(`M${p(x - rx, y + ry * 0.42)}C${p(x - rx * 1.06, y - ry * 1.2)} ${p(x + rx * 1.06, y - ry * 1.2)} ${p(x + rx, y + ry * 0.42)}Q${p(x, y - ry * 0.08)} ${p(x - rx, y + ry * 0.42)}Z`)
    : turned(ellipse(x, y, rx, ry));
  shapes.push({ d: oval, fill: look.eyeColor === 'dark' ? ink : EYES[look.eyeColor] });
  if (form.shine) shapes.push({ d: place(ellipse(x - rx * 0.26, y - ry * 0.4, rx * 0.3)), fill: '#FFFFFF' });
  if (look.lashes === 'fine' || look.lashes === 'long') shapes.push({ d: turned(LASHES[look.lashes].map((turn) => lash(x, y, rx, ry, turn, 4.4 * k)).join('')), stroke: ink, width: 1.7 });
  if (look.lashes === 'wing') shapes.push({ d: turned(`M${p(x + rx * 0.5, y - ry * 0.84)}Q${p(x + rx * 1.1, y - ry * 0.7)} ${p(x + rx + 5 * k, y - ry * 0.98)}Q${p(x + rx * 1.36, y - ry * 0.36)} ${p(x + rx * 0.94, y - ry * 0.2)}Z`), fill: ink });
  return shapes;
}

/** Un œil fermé : l'arc du rire (`up`) ou celui du calme, comme sur les pochettes. */
function shutEye(look: AvatarLook, up: boolean, place: (d: string) => string): AvatarShape[] {
  const { x, y, k } = eyeSpot(look);
  const [w, h] = [8.2 * k, (up ? -8.6 : 6.4) * k];
  const base = y + (up ? 3 : 0.4);
  const shapes: AvatarShape[] = [{ d: place(`M${p(x - w, base)}C${p(x - w * 0.62, base + h)} ${p(x + w * 0.62, base + h)} ${p(x + w, base)}`), stroke: inkOn(look), width: 3 }];
  if (look.lashes === 'none') return shapes;
  // Les cils suivent l'arc : vers le haut quand on rit, vers le bas quand on ferme les yeux.
  const way = up ? -1 : 1;
  const ends = look.lashes === 'fine' ? [1] : look.lashes === 'long' ? [0.5, 0.78, 1] : [1];
  const size = (look.lashes === 'wing' ? 5.4 : 3.8) * k;
  shapes.push({ d: place(ends.map((t) => { const sy = base + h * 0.75 * (1 - t * t); return `M${p(x + w * t, sy)}L${p(x + w * t + size * (0.5 + t * 0.5), sy + (up ? way * size * (1.1 - t * 0.6) : size * (1 - t * 0.6)))}`; }).join('')), stroke: inkOn(look), width: look.lashes === 'wing' ? 2.6 : 1.8 });
  return shapes;
}

function eyes(look: AvatarLook, blink: boolean): AvatarShape[] {
  const right = (d: string) => onHead(d);
  const left = (d: string) => onHead(flip(d));
  const shapes: AvatarShape[] = [];
  const { x, y, k } = eyeSpot(look);
  if (look.shadow !== 'none') {
    // Un voile de couleur sur la paupière, sans contour : un croissant au-dessus de l'œil ouvert, une ombre douce sur l'œil fermé.
    const shut = blink || look.eyes === 'smiling' || look.eyes === 'calm';
    const { rx, ry } = EYE[look.eyes === 'smiling' || look.eyes === 'calm' || look.eyes === 'wink' ? 'oval' : look.eyes];
    const lid = shut ? ellipse(x, y - 1.6 * k, 8 * k, 4.8 * k) : ellipse(x, y - 2.6 * k, (rx + 2.4) * k, (ry + 1.8) * k);
    shapes.push({ d: bothSides(lid), fill: SHADOW[look.shadow], opacity: 0.55 });
  }
  if (look.eyes === 'smiling' || look.eyes === 'calm') return [...shapes, ...shutEye(look, look.eyes === 'smiling', left), ...shutEye(look, look.eyes === 'smiling', right)];
  const form = EYE[look.eyes === 'wink' ? 'oval' : look.eyes];
  const one = (place: (d: string) => string) => (blink ? shutEye(look, false, place) : openEye(look, form, place));
  return [...shapes, ...one(left), ...(look.eyes === 'wink' ? shutEye(look, true, right) : one(right))];
}

// ---------------------------------------------------------------------------
// Sourcils, nez, bouche
// ---------------------------------------------------------------------------

/** Un trait de pinceau : une ligne de largeur variable, aux bouts ronds. */
const brush = (line: readonly Point[], radii: readonly number[]): string => {
  const [first, last] = [line[0] as Point, line.at(-1) as Point];
  return tube(line, radii) + ellipse(first[0], first[1], radii[0] as number) + ellipse(last[0], last[1], radii.at(-1) as number);
};

/** Sourcil droit, du nez vers la tempe : hauteurs, et demi-épaisseur à chaque point. Il descend vers la tempe : l'air est toujours gentil. */
const BROWS: Record<AvatarLook['brows'], { y: readonly [number, number, number, number]; r: readonly [number, number, number, number]; long?: number }> = {
  natural: { y: [-1.8, -3.3, -1.9, 3.2], r: [2.1, 2.7, 2.4, 1] },
  arched: { y: [-1.4, -4, -3.2, 3.4], r: [1.7, 2.3, 2.1, 0.9] },
  straight: { y: [-0.8, -1.4, -0.8, 1.4], r: [2.1, 2.5, 2.3, 1.4] },
  round: { y: [0.4, -2.8, -2.4, 3], r: [1.6, 2.3, 2.3, 1.6] },
  bold: { y: [-1.6, -2.9, -1.4, 3.2], r: [3, 3.8, 3.4, 1.5] },
  thin: { y: [-1, -3, -2, 2.8], r: [1, 1.3, 1.2, 0.7] },
  short: { y: [-1, -2.2, -1.2, 1.6], r: [2.1, 2.7, 2.5, 1.7], long: 0.68 },
  mono: { y: [-1, -2.6, -1.6, 3], r: [2.2, 2.7, 2.4, 1] },
};
const BROW_LINE: Record<AvatarLook['browHeight'], number> = { high: -3, medium: 0, low: 3 };
/** Du centre de l'œil au sourcil. */
const BROW_UP = 18;

export const browColorOf = (look: AvatarLook): string => {
  if (look.browColor !== 'same') return HAIR[look.browColor];
  const hair = HAIR[look.hairColor];
  // Sur des cheveux très clairs, des sourcils de la même couleur ne se verraient pas.
  return ['platinum', 'white', 'blond'].includes(look.hairColor) ? shade(hair, 0.34) : hair;
};

function brows(look: AvatarLook): AvatarShape[] {
  const { y: heights, r, long = 1 } = BROWS[look.brows];
  const eye = eyeSpot(look);
  const [x, y] = [eye.x + 0.6, eye.y - BROW_UP * (0.62 + eye.k * 0.38) + BROW_LINE[look.browHeight]];
  const line = ([-6.6, -1.6, 4, 10.6] as const).map((dx, i): Point => [x + dx * long, y + (heights[i] as number)]);
  const color = browColorOf(look);
  const shapes: AvatarShape[] = [{ d: bothSides(brush(line, r)), fill: color }];
  if (look.brows === 'mono') shapes.push({ d: onHead(brush([[-(x - 5), y - 1.4], [0, y + 0.9], [x - 5, y - 1.4]], [2.3, 1.7, 2.3])), fill: color });
  return shapes;
}

/** Le nez : un seul trait fin, un peu plus foncé que la peau. */
const NOSE: Record<AvatarLook['nose'], string> = {
  soft: 'M2,4.6C3.4,9 6.4,12.4 5.6,15.2C4.8,18 0.4,18.2 -3.2,16.6',
  button: 'M-4.2,14Q0,18.6 4.2,14',
  round: 'M-5.6,12.6C-7.4,17.8 -3.4,19.4 0,18C3.4,19.4 7.4,17.8 5.6,12.6',
  wide: 'M-8.4,14C-8.8,18.6 -4.4,18.8 -2.4,17Q0,18.8 2.4,17C4.4,18.8 8.8,18.6 8.4,14',
  hook: 'M1,0C5.4,2.6 5,7.6 6.8,11.6C8.6,16 5,19.4 -2.8,17.8',
  snub: 'M2.6,7.4C3,10.6 5.8,11.6 5.2,14.2C4.6,16.8 0,16.8 -2.4,14.8',
  thin: 'M2.2,3L3.8,14.2Q3.4,17.4 -0.8,16.8',
  long: 'M1.8,-1C3.4,7 7,13.8 6.2,17.2C5.4,20.4 0.6,20.8 -3.2,18.8',
};
const NOSE_SIZE: Record<AvatarLook['noseSize'], number> = { small: 0.8, medium: 1, large: 1.24 };

function nose(look: AvatarLook): AvatarShape[] {
  const size = NOSE_SIZE[look.noseSize];
  return [{ d: onHead(mapPath(NOSE[look.nose], (x, y) => [x * size, 12 + (y - 12) * size])), stroke: skinShade(SKIN[look.skin], 0.62), width: 2.3 }];
}

const MOUTH_SIZE: Record<AvatarLook['mouthSize'], number> = { small: 0.82, medium: 1, large: 1.18 };
/** Hauteur des coins de la bouche ; elle descend un peu pour laisser la place d'une moustache. */
const mouthLine = (look: AvatarLook): number => (look.beard === 'none' || look.beard === 'stubble' ? 23 : 26);

/** Le sourire des pochettes : une demi-lune, les dents en haut, la langue en bas. `w` : demi-largeur, `deep` : profondeur. */
function openMouth(look: AvatarLook, w: number, deep: number, onlyTeeth = false): AvatarShape[] {
  const y = mouthLine(look);
  const dip = w * 0.24;
  const d = onHead(`M${p(-w, y)}Q${p(0, y + dip * 2)} ${p(w, y)}C${p(w * 0.94, y + deep * 0.72)} ${p(w * 0.5, y + deep)} ${p(0, y + deep)}C${p(-w * 0.5, y + deep)} ${p(-w * 0.94, y + deep * 0.72)} ${p(-w, y)}Z`);
  const edge = look.lipColor === 'natural' ? { stroke: skinShade(SKIN[look.skin], 0.8), width: 1.7 } : { stroke: LIPS[look.lipColor], width: 2.7 };
  if (onlyTeeth) return [{ d, fill: '#FFFFFF' }, { d, ...edge }];
  const teeth = onHead(`M${p(-w * 1.05, y - 2)}L${p(w * 1.05, y - 2)}L${p(w * 0.86, y + deep * 0.3)}Q${p(0, y + dip * 2 + deep * 0.36)} ${p(-w * 0.86, y + deep * 0.3)}Z`);
  return [
    { d, fill: MOUTH.inside },
    { d: onHead(ellipse(0, y + deep * 1.02, w * 0.62, deep * 0.36)), fill: MOUTH.tongue, clip: d },
    { d: teeth, fill: '#FFFFFF', clip: d },
    { d, ...edge },
  ];
}

/** Une bouche fermée : un seul trait courbe, comme sur les petits voyageurs. */
function closedMouth(look: AvatarLook, line: string): AvatarShape[] {
  const d = onHead(line);
  // Dans une barbe, un peu de peau autour du trait : sinon le sourire disparaît.
  const bearded = look.beard === 'goatee' || look.beard === 'short' || look.beard === 'full' || look.beard === 'long';
  return [...(bearded ? [{ d, stroke: skinShade(SKIN[look.skin], 0.14), width: 8 }] : []), ...(look.lipColor === 'natural' ? [] : [{ d, stroke: LIPS[look.lipColor], width: 5.4 }]), { d, stroke: look.lipColor === 'natural' ? inkOn(look) : shade(LIPS[look.lipColor], 0.5), width: look.lipColor === 'natural' ? 2.9 : 1.8 }];
}

function mouth(look: AvatarLook): AvatarShape[] {
  const k = MOUTH_SIZE[look.mouthSize];
  const y = mouthLine(look);
  switch (look.mouth) {
    case 'smile':
      return openMouth(look, 14.6 * k, 17.6 * k);
    case 'laugh':
      return openMouth(look, 16.8 * k, 22.4 * k);
    case 'teeth':
      return openMouth(look, 13.6 * k, 12.4 * k, true);
    case 'soft':
      return closedMouth(look, `M${p(-9.6 * k, y + 2)}Q${p(0, y + 2 + 13 * k)} ${p(9.6 * k, y + 2)}`);
    case 'smirk':
      return closedMouth(look, `M${p(-7.6 * k, y + 6.4)}Q${p(3.4 * k, y + 6.4 + 6 * k)} ${p(9.8 * k, y + 1.4)}`);
    case 'calm':
      return closedMouth(look, `M${p(-6.4 * k, y + 6)}Q${p(0, y + 6 + 4 * k)} ${p(6.4 * k, y + 6)}`);
    case 'tongue': {
      const top = y + 6.6 * k;
      return [
        { d: onHead(`M${p(-1 * k, top)}L${p(8.6 * k, top - 2.6 * k)}C${p(10.8 * k, top + 6 * k)} ${p(9 * k, top + 10.4 * k)} ${p(5 * k, top + 10.4 * k)}C${p(1 * k, top + 10.4 * k)} ${p(-1.2 * k, top + 6 * k)} ${p(-1 * k, top)}Z`), fill: MOUTH.tongue },
        ...closedMouth(look, `M${p(-11 * k, y)}Q${p(0, y + 14 * k)} ${p(11 * k, y)}`),
      ];
    }
    case 'oh': {
      const d = onHead(ellipse(0, y + 8, 5 * k, 6.4 * k));
      return [{ d, fill: MOUTH.inside }, { d: onHead(ellipse(0, y + 8 + 6 * k, 4.4 * k, 3.6 * k)), fill: MOUTH.tongue, clip: d }, ...(look.lipColor === 'natural' ? [] : [{ d, stroke: LIPS[look.lipColor], width: 3 }])];
    }
  }
}
const MOUTH = { inside: '#3A2027', tongue: '#DE6A4E' };

// ---------------------------------------------------------------------------
// Peau : joues, taches, rides
// ---------------------------------------------------------------------------

const FRECKLES: readonly Point[] = [[-25, 14], [-20, 17], [-15, 14.6], [25, 14], [20, 17], [15, 14.6], [-22, 21], [22, 21], [-29, 19], [29, 19], [-17, 21.4], [17, 21.4], [-4, 9], [4, 10], [0, 7], [-10, 18.6], [10, 18.6], [-26, 24.6], [26, 24.6], [-31, 12.6], [31, 12.6]];
const SPOTS: Record<Exclude<AvatarLook['spot'], 'none'>, readonly [number, number]> = { left: [-25, 24], right: [25, 24], lip: [13.6, 18.4], chin: [8, 45] };

function complexion(look: AvatarLook): AvatarShape[] {
  const skin = SKIN[look.skin];
  const mark = skinShade(skin, 0.56);
  const shapes: AvatarShape[] = [];
  if (look.blush !== 'none') {
    // Trois ronds l'un sur l'autre : le bord s'adoucit sans flou.
    const rose = { fill: mixHex(skin, '#F0472F', 0.62), opacity: look.blush === 'strong' ? 0.22 : 0.085, clip: faceOutline(look) };
    shapes.push(...[9.4, 7, 4.6].map((r): AvatarShape => ({ d: bothSides(ellipse(27, 17, r, r * 0.7)), ...rose })));
  }
  if (look.freckles !== 'none') {
    const count = look.freckles === 'light' ? 8 : FRECKLES.length;
    shapes.push({ d: onHead(FRECKLES.slice(0, count).map(([x, y], i) => ellipse(x, y, i % 3 ? 0.95 : 1.25)).join('')), fill: mark, opacity: 0.8 });
  }
  if (look.spot !== 'none') shapes.push({ d: onHead(ellipse(...SPOTS[look.spot], 1.6)), fill: skinShade(skin, 0.86) });
  if (look.age !== 'none') {
    // Des plis de sourire, jamais des rides creusées.
    shapes.push({ d: bothSides('M26,0.4Q28.4,-0.2 29.8,-1.8M26.2,3.6Q28.6,4.2 30.4,3.8'), stroke: mark, width: 1.5, opacity: 0.65 });
    if (look.age === 'marked') shapes.push({ d: bothSides('M11,14.6Q16.6,18.6 23,14.6') + onHead('M-13,-24Q0,-27 13,-24'), stroke: mark, width: 1.5, opacity: 0.5 });
  }
  return shapes;
}

// ---------------------------------------------------------------------------

const EAR: Record<AvatarLook['ears'], number> = { small: 0.82, medium: 1, large: 1.3 };

export function ears(look: AvatarLook): AvatarShape[] {
  const skin = SKIN[look.skin];
  const k = EAR[look.ears];
  const x = faceWidthAt(look, 8) + 1.6 * k;
  return [
    { d: bothSides(ellipse(x, 8, 6.4 * k, 9.4 * k)), fill: skin },
    { d: bothSides(`M${p(x + 0.4 * k, 8 - 5 * k)}Q${p(x + 4.6 * k, 8 - 3 * k)} ${p(x + 2.6 * k, 8 + 1 * k)}Q${p(x + 1.4 * k, 8 + 3.4 * k)} ${p(x + 1.8 * k, 8 + 5 * k)}`), stroke: skinShade(skin, 0.44), width: 1.4 },
  ];
}

/** Où pend une boucle d'oreille. */
export const earLobe = (look: AvatarLook): readonly [number, number] => [faceWidthAt(look, 8) + 2.8 * EAR[look.ears], 8 + 8.4 * EAR[look.ears]];

/** La peau du visage, sans les traits. */
export function faceBase(look: AvatarLook): AvatarShape[] {
  return [{ d: faceOutline(look), fill: SKIN[look.skin] }, ...complexion(look)];
}
/** `blink` : les yeux fermés, le temps d'un clignement. */
export const features = (look: AvatarLook, blink = false): AvatarShape[] => [...nose(look), ...eyes(look, blink), ...brows(look)];
export const mouthOf = mouth;
/** Hauteur et place des yeux : les lunettes s'y posent. */
export const eyesOf = eyeSpot;
