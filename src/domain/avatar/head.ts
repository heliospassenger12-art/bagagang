/** Visage : contour, oreilles, yeux, cils, sourcils, nez, bouche, taches, rides. Tout est posé autour du centre de la tête. */
import { mixHex } from '../postcardPalette';
import { EYES, HAIR, LIPS, SHADOW, SKIN } from './colors';
import { blob, ellipse, flip, light, mapPath, mirrored, shade, skinShade, type AvatarShape, type Point } from './kit';
import type { AvatarLook } from './options';

/** Centre de la tête dans le dessin. */
export const HEAD_X = 120;
export const HEAD_Y = 100;

/** Pose un tracé écrit autour du centre de la tête. */
export const onHead = (d: string): string => mapPath(d, (x, y) => [x + HEAD_X, y + HEAD_Y]);
/** Le même tracé à droite et à gauche. */
export const bothSides = (d: string): string => onHead(d) + onHead(flip(d));

const INK = '#2B1B1E';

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

/** Un œil : hauteur des deux coins (intérieur, extérieur), puis les courbes du haut et du bas, pour une demi-largeur et une demi-hauteur de 1. */
interface EyeForm {
  inner: number;
  outer: number;
  top: number;
  bottom: number;
  topIn: number;
  topOut: number;
  lowIn: number;
  lowOut: number;
  /** Taille de l'iris, par rapport à la hauteur de l'œil. */
  iris: number;
}

const EYE: Record<Exclude<AvatarLook['eyes'], 'smiling' | 'wink'>, EyeForm> = {
  almond: { inner: 0.3, outer: -0.12, top: -1.5, bottom: 1.25, topIn: -0.62, topOut: 0.62, lowIn: -0.5, lowOut: 0.72, iris: 0.96 },
  round: { inner: 0.1, outer: 0.05, top: -1.62, bottom: 1.62, topIn: -0.98, topOut: 0.98, lowIn: -0.92, lowOut: 0.92, iris: 1.06 },
  wide: { inner: 0.16, outer: 0, top: -1.95, bottom: 1.7, topIn: -0.9, topOut: 0.95, lowIn: -0.8, lowOut: 0.88, iris: 1.14 },
  droopy: { inner: -0.12, outer: 0.62, top: -1.6, bottom: 1.4, topIn: -0.8, topOut: 0.86, lowIn: -0.7, lowOut: 0.6, iris: 0.96 },
  upturned: { inner: 0.5, outer: -0.66, top: -1.42, bottom: 1.32, topIn: -0.66, topOut: 0.42, lowIn: -0.42, lowOut: 0.82, iris: 0.94 },
  narrow: { inner: 0.22, outer: -0.2, top: -0.98, bottom: 0.92, topIn: -0.6, topOut: 0.6, lowIn: -0.5, lowOut: 0.66, iris: 0.88 },
  sleepy: { inner: 0.08, outer: 0.12, top: -0.55, bottom: 1.6, topIn: -0.6, topOut: 0.6, lowIn: -0.86, lowOut: 0.9, iris: 0.94 },
};

const EYE_SIZE: Record<AvatarLook['eyeSize'], number> = { small: 0.84, medium: 1, large: 1.18 };
const EYE_GAP: Record<AvatarLook['eyeGap'], number> = { close: 16, medium: 17.8, far: 19.8 };
const EYE_LINE: Record<AvatarLook['eyeHeight'], number> = { high: 0.5, medium: 3.5, low: 6.5 };

interface EyeBox {
  /** Centre de l'œil droit (le gauche est son miroir). */
  x: number;
  y: number;
  w: number;
  h: number;
}
const eyeBox = (look: AvatarLook): EyeBox => {
  const size = EYE_SIZE[look.eyeSize];
  return { x: EYE_GAP[look.eyeGap], y: EYE_LINE[look.eyeHeight], w: 9.6 * size, h: 6.9 * size };
};

const n = (value: number) => String(Math.round(value * 100) / 100);
const p = (x: number, y: number) => `${n(x)},${n(y)}`;

function eyeCurves(form: EyeForm, { x, y, w, h }: EyeBox) {
  const [inner, outer] = [p(x - w, y + form.inner * h), p(x + w, y + form.outer * h)];
  const top = `${p(x + form.topIn * w, y + form.top * h)} ${p(x + form.topOut * w, y + form.top * h)}`;
  const low = `${p(x + form.lowOut * w, y + form.bottom * h)} ${p(x + form.lowIn * w, y + form.bottom * h)}`;
  return { white: `M${inner}C${top} ${outer}C${low} ${inner}Z`, lid: `M${inner}C${top} ${outer}`, low: `M${outer}C${low} ${inner}` };
}

/** Point de la paupière du haut, `t` de 0 (nez) à 1 (tempe), avec la direction vers l'extérieur. */
function onLid(form: EyeForm, { x, y, w, h }: EyeBox, t: number) {
  const xs = [x - w, x + form.topIn * w, x + form.topOut * w, x + w];
  const ys = [y + form.inner * h, y + form.top * h, y + form.top * h, y + form.outer * h];
  const mix = (v: number[]) =>
    (1 - t) ** 3 * (v[0] as number) + 3 * (1 - t) ** 2 * t * (v[1] as number) + 3 * (1 - t) * t * t * (v[2] as number) + t ** 3 * (v[3] as number);
  return { x: mix(xs), y: mix(ys) };
}

const LASHES: Record<'fine' | 'long' | 'full', { at: readonly number[]; size: number; width: number }> = {
  fine: { at: [0.66, 0.82, 0.96], size: 3.4, width: 1.2 },
  long: { at: [0.42, 0.58, 0.74, 0.88, 0.99], size: 5, width: 1.3 },
  full: { at: [0.18, 0.32, 0.46, 0.6, 0.74, 0.87, 0.98], size: 5.6, width: 1.6 },
};

/** Un œil ouvert. `side` : 1 = à droite du dessin, −1 = à gauche. */
function openEye(look: AvatarLook, form: EyeForm, side: 1 | -1): AvatarShape[] {
  const place = (d: string) => onHead(side === 1 ? d : flip(d));
  const eye = eyeBox(look);
  const curves = eyeCurves(form, eye);
  const white = place(curves.white);
  const color = EYES[look.eyeColor];
  const r = Math.min(eye.h * form.iris, eye.w * 0.78);
  const [cx, cy] = [side * (eye.x - 0.4), eye.y + (form.top + form.bottom) * eye.h * 0.18 + (look.eyes === 'sleepy' ? 0.6 : 0)];
  const shapes: AvatarShape[] = [
    { d: white, fill: '#FFFDF8' },
    { d: onHead(ellipse(cx, cy, r)), fill: color, stroke: shade(color, 0.4), width: 0.9, clip: white },
    { d: onHead(ellipse(cx, cy + r * 0.42, r * 0.66, r * 0.44)), fill: light(color, 0.28), opacity: 0.55, clip: white },
    { d: onHead(ellipse(cx, cy, r * 0.5)), fill: '#1C1216', clip: white },
    { d: onHead(ellipse(cx - r * 0.34, cy - r * 0.38, r * 0.27)), fill: '#FFFFFF', clip: white },
    { d: onHead(ellipse(cx + r * 0.36, cy + r * 0.34, r * 0.13)), fill: '#FFFFFF', opacity: 0.8, clip: white },
    // L'ombre de la paupière sur l'œil.
    { d: place(curves.lid), stroke: INK, width: 5.4, opacity: 0.16, clip: white },
    { d: place(curves.lid), stroke: INK, width: look.lashes === 'full' ? 3 : look.lashes === 'none' ? 1.9 : 2.3 },
    { d: place(curves.low), stroke: INK, width: 0.8, opacity: 0.32 },
  ];
  if (look.lashes === 'fine' || look.lashes === 'long' || look.lashes === 'full') {
    const lash = LASHES[look.lashes];
    const d = lash.at
      .map((t) => {
        const from = onLid(form, eye, t);
        // Les cils s'ouvrent en éventail, de plus en plus vers la tempe.
        const angle = -Math.PI / 2 + (t - 0.34) * 1.7;
        const size = lash.size * (0.62 + t * 0.42);
        const tip = { x: from.x + Math.cos(angle) * size, y: from.y + Math.sin(angle) * size };
        return `M${p(from.x, from.y)}Q${p(from.x + Math.cos(angle + 0.42) * size * 0.6, from.y + Math.sin(angle + 0.42) * size * 0.6)} ${p(tip.x, tip.y)}`;
      })
      .join('');
    shapes.push({ d: place(d), stroke: INK, width: lash.width });
    if (look.lashes === 'full') {
      const lows = [0.5, 0.75].map((k) => `M${p(eye.x + eye.w * k, eye.y + eye.h * 0.86)}L${p(eye.x + eye.w * (k + 0.16), eye.y + eye.h * 1.28)}`).join('');
      shapes.push({ d: place(lows), stroke: INK, width: 1 });
    }
  }
  if (look.lashes === 'wing') {
    const end = onLid(form, eye, 1);
    shapes.push({ d: place(`M${p(end.x - 5, end.y - 2.6)}Q${p(end.x + 1, end.y - 0.4)} ${p(end.x + 5.6, end.y - 4.4)}Q${p(end.x + 2, end.y + 1.6)} ${p(end.x - 2.4, end.y + 1.2)}Z`), fill: INK });
  }
  return shapes;
}

/** Un œil fermé par le sourire : un arc. */
function happyEye(look: AvatarLook, side: 1 | -1): AvatarShape[] {
  const { x, y, w, h } = eyeBox(look);
  const place = (d: string) => onHead(side === 1 ? d : flip(d));
  const shapes: AvatarShape[] = [{ d: place(`M${p(x - w * 0.92, y + h * 0.34)}C${p(x - w * 0.55, y - h * 0.86)} ${p(x + w * 0.55, y - h * 0.86)} ${p(x + w * 0.92, y + h * 0.34)}`), stroke: INK, width: look.lashes === 'full' ? 3.4 : 2.7 }];
  if (look.lashes !== 'none') {
    const size = look.lashes === 'fine' ? 3 : 4.4;
    shapes.push({ d: place([0.62, 0.86].map((k, i) => `M${p(x + w * k, y - h * (0.24 - i * 0.42))}L${p(x + w * k + size * (0.62 + i * 0.3), y - h * (0.24 - i * 0.42) - size * (0.8 - i * 0.34))}`).join('')), stroke: INK, width: 1.3 });
  }
  return shapes;
}

/** Un œil ouvert qui cligne : la paupière descend jusqu'en bas, les cils vers le bas. */
function shutEye(look: AvatarLook, form: EyeForm, side: 1 | -1): AvatarShape[] {
  const place = (d: string) => onHead(side === 1 ? d : flip(d));
  const { x, y, w, h } = eyeBox(look);
  const curves = eyeCurves(form, eyeBox(look));
  const skin = SKIN[look.skin];
  const shapes: AvatarShape[] = [
    { d: place(curves.white), fill: look.shadow === 'none' ? skin : mixHex(skin, SHADOW[look.shadow], 0.8) },
    { d: place(curves.low), stroke: INK, width: look.lashes === 'full' ? 3 : 2.3 },
  ];
  if (look.lashes !== 'none') shapes.push({ d: place([0.5, 0.78, 1].map((k, i) => `M${p(x + w * k, y + h * (0.72 - i * 0.3))}L${p(x + w * (k + 0.14 + i * 0.08), y + h * (1.3 - i * 0.34))}`).join('')), stroke: INK, width: 1.3 });
  return shapes;
}

function eyes(look: AvatarLook, blink: boolean): AvatarShape[] {
  const skin = SKIN[look.skin];
  const eye = eyeBox(look);
  const shapes: AvatarShape[] = [];
  if (look.shadow !== 'none') {
    const { x, y, w, h } = eye;
    shapes.push({ d: bothSides(`M${p(x - w * 1.02, y + h * 0.1)}C${p(x - w * 0.8, y - h * 1.7)} ${p(x + w * 0.75, y - h * 2)} ${p(x + w * 1.28, y - h * 0.42)}C${p(x + w * 0.7, y - h * 0.5)} ${p(x - w * 0.6, y - h * 0.6)} ${p(x - w * 1.02, y + h * 0.1)}Z`), fill: SHADOW[look.shadow], opacity: 0.8 });
  }
  const form = look.eyes === 'smiling' ? null : EYE[look.eyes === 'wink' ? 'almond' : look.eyes];
  if (form && look.eyes !== 'narrow') {
    // Le pli de la paupière.
    const { x, y, w, h } = eye;
    const peak = y + form.top * h * 0.75 - 3.6;
    shapes.push({ d: bothSides(`M${p(x - w * 0.72, peak + 2.6)}Q${p(x + w * 0.1, peak - 2.2)} ${p(x + w * 0.94, peak + 3.4)}`), stroke: skinShade(skin, 0.5), width: 1.1, opacity: 0.75 });
  }
  const draw = blink ? shutEye : openEye;
  shapes.push(...(form ? draw(look, form, -1) : happyEye(look, -1)));
  shapes.push(...(form && look.eyes !== 'wink' ? draw(look, form, 1) : happyEye(look, 1)));
  return shapes;
}

// ---------------------------------------------------------------------------
// Sourcils, nez, bouche
// ---------------------------------------------------------------------------

/** Hauteurs (intérieur, sommet, extérieur), place du sommet et épaisseur. */
const BROWS: Record<AvatarLook['brows'], { inner: number; peak: number; outer: number; at: number; thick: number }> = {
  natural: { inner: 0.4, peak: -2.6, outer: 2.8, at: 0.5, thick: 3.6 },
  arched: { inner: 1.6, peak: -4.6, outer: 2.8, at: 3, thick: 3.1 },
  straight: { inner: 0.4, peak: -0.8, outer: 0.6, at: 0, thick: 3.6 },
  round: { inner: 2, peak: -4.2, outer: 2.6, at: 0, thick: 3.7 },
  bold: { inner: 0.4, peak: -2.4, outer: 2.6, at: 0.5, thick: 5.8 },
  thin: { inner: 0.8, peak: -3.6, outer: 2.8, at: 1.5, thick: 1.9 },
  angled: { inner: 3.6, peak: -2.2, outer: -0.6, at: 5, thick: 3.7 },
  mono: { inner: 0.2, peak: -2.2, outer: 2.6, at: 1, thick: 4.2 },
};
const BROW_LINE: Record<AvatarLook['browHeight'], number> = { high: -3.2, medium: 0, low: 2.8 };

export const browColorOf = (look: AvatarLook): string => {
  if (look.browColor !== 'same') return HAIR[look.browColor];
  const hair = HAIR[look.hairColor];
  // Sur des cheveux très clairs, des sourcils de la même couleur ne se verraient pas.
  return ['platinum', 'white', 'blond'].includes(look.hairColor) ? shade(hair, 0.34) : hair;
};

function brows(look: AvatarLook): AvatarShape[] {
  const { inner, peak, outer, at, thick } = BROWS[look.brows];
  const eye = eyeBox(look);
  const [x, y] = [eye.x + 0.6, eye.y - 13.6 - (EYE_SIZE[look.eyeSize] - 1) * 6 + BROW_LINE[look.browHeight]];
  const half = thick / 2;
  const points: Point[] = [[x - 10, y + inner - half * 0.8], [x + at, y + peak - half], [x + 11, y + outer], [x + at, y + peak + half], [x - 10, y + inner + half]];
  const color = browColorOf(look);
  const shapes: AvatarShape[] = [{ d: bothSides(blob(points)), fill: color }];
  if (look.brows === 'mono') shapes.push({ d: onHead(blob([[-(x - 8), y + inner - half * 0.6], [0, y + inner + 0.4], [x - 8, y + inner - half * 0.6], [x - 8, y + inner + half * 0.8], [0, y + inner + half + 0.6], [-(x - 8), y + inner + half * 0.8]])), fill: color, opacity: 0.85 });
  return shapes;
}

const NOSE: Record<AvatarLook['nose'], { line: string; side?: string }> = {
  button: { line: 'M-4.4,15.6Q0,20 4.4,15.6' },
  round: { line: 'M-6,13.6C-8,18.6 -3.4,20.6 0,20.2C3.4,20.6 8,18.6 6,13.6', side: 'M0.6,4C2,9 3.4,12 6,14C7.6,18 3.4,20.4 0,20.2Z' },
  straight: { line: 'M1.6,3.4L-3.8,15.2Q-5,19 0,19.2Q3,19.2 4.4,17.4', side: 'M1.6,3.4C3,9 5.4,13 6,16C5.4,19.4 2,19.6 -1,19.2Z' },
  wide: { line: 'M-8.6,14.4C-10.6,19.6 -5,20.6 -2.6,18.8Q0,21 2.6,18.8C5,20.6 10.6,19.6 8.6,14.4', side: 'M0.6,5C2,10 5,12.4 8.6,14.4C10.2,19 5,20.6 2.6,18.8L0,19.6Z' },
  hook: { line: 'M1,-1C-3.4,3.6 -3,7 -4.6,13.4Q-5.4,20.4 0.6,21Q4,20.6 5,17.6', side: 'M1,-1C4.4,4 4.6,12 6.4,16C6,20 3,21 0,20.8Z' },
  snub: { line: 'M-5.6,14C-7,18 -4.4,19.2 -2.6,17.8Q0,15.6 2.6,17.8C4.4,19.2 7,18 5.6,14' },
  thin: { line: 'M0.8,3L-2,15.6Q-2.4,18.6 1.4,18.4', side: 'M0.8,3C1.8,8 3,13 3.4,16C3,18.4 1.4,18.6 0,18.4Z' },
  long: { line: 'M0.4,-2L-3.8,16.6Q-4.8,21.6 0.4,21.8Q4,21.8 5,19', side: 'M0.4,-2C2.6,6 5,13 6,18C5.4,21.8 2,22 0,21.8Z' },
};
const NOSE_SIZE: Record<AvatarLook['noseSize'], number> = { small: 0.82, medium: 1, large: 1.24 };

function nose(look: AvatarLook): AvatarShape[] {
  const skin = SKIN[look.skin];
  const form = NOSE[look.nose];
  const size = NOSE_SIZE[look.noseSize];
  const scaled = (d: string) => onHead(mapPath(d, (x, y) => [x * size, 12 + (y - 12) * size]));
  const line = skinShade(skin, 0.5);
  return [
    ...(form.side ? [{ d: scaled(form.side), fill: skinShade(skin, 0.34), opacity: 0.4 }] : []),
    { d: scaled(form.line), stroke: line, width: 2 },
  ];
}

const LIP_SIZE: Record<AvatarLook['lips'], { up: number; low: number }> = { thin: { up: 1.3, low: 1.9 }, medium: { up: 2.4, low: 3.4 }, full: { up: 3.9, low: 5.2 } };

/** Bouche fermée : largeur, creux du sourire et inclinaison. */
const CLOSED: Partial<Record<AvatarLook['mouth'], { w: number; dip: number; tilt: number; plump: number }>> = {
  smile: { w: 13, dip: 7, tilt: 0, plump: 1 },
  soft: { w: 9, dip: 3.2, tilt: 0, plump: 1 },
  smirk: { w: 10, dip: 3.4, tilt: -0.24, plump: 1 },
  calm: { w: 9.4, dip: 0.5, tilt: 0, plump: 1 },
  kiss: { w: 5.4, dip: 0.6, tilt: 0, plump: 1.35 },
  tongue: { w: 12, dip: 6, tilt: 0, plump: 1 },
};

const MOUTH_Y = 30.5;

function closedMouth(look: AvatarLook, form: { w: number; dip: number; tilt: number; plump: number }): AvatarShape[] {
  const lip = lipColor(look);
  const { w, dip, tilt, plump } = form;
  const up = LIP_SIZE[look.lips].up * plump;
  const low = LIP_SIZE[look.lips].low * plump;
  const y = MOUTH_Y - dip * 0.2;
  const seam = (x: number) => y + dip * (1 - (x / w) ** 2) + x * tilt;
  const at = (k: number, dy: number, corner?: 1): Point => [w * k, seam(w * k) + dy, corner];
  const upper = blob([at(-1, 0, 1), at(-0.55, -up * 0.62), at(-0.2, -up), at(0, -up * 0.66), at(0.2, -up), at(0.55, -up * 0.62), at(1, 0, 1), at(0.5, 0.2), at(0, 0.3), at(-0.5, 0.2)]);
  const lower = blob([at(-1, 0, 1), at(-0.5, 0), at(0, 0), at(0.5, 0), at(1, 0, 1), at(0.62, low * 0.62), at(0, low), at(-0.62, low * 0.62)]);
  const line = blob([at(-1.06, -0.6), at(-0.5, 0), at(0, 0), at(0.5, 0), at(1.06, -0.6)], false);
  return [
    { d: onHead(lower), fill: lip },
    { d: onHead(upper), fill: shade(lip, 0.14) },
    { d: onHead(line), stroke: shade(lip, 0.46), width: 1.9 },
    // Un reflet sur la lèvre du bas, quand il y a du rouge à lèvres.
    ...(look.lipColor === 'natural' || look.lips === 'thin' ? [] : [{ d: onHead(blob([at(-0.3, low * 0.56), at(0, low * 0.68), at(0.3, low * 0.56)], false)), stroke: light(lip, 0.5), width: 1.1, opacity: 0.8 }]),
  ];
}

const lipColor = (look: AvatarLook): string => (look.lipColor === 'natural' ? mixHex(skinShade(SKIN[look.skin], 0.2), '#C2453C', 0.4) : LIPS[look.lipColor]);

function openMouth(look: AvatarLook, w: number, top: number, bottom: number, tongue: boolean): AvatarShape[] {
  const lip = lipColor(look);
  const y = MOUTH_Y - 2;
  const d = onHead(`M${p(-w, y)}Q${p(0, y + top)} ${p(w, y)}C${p(w * 0.92, y + bottom)} ${p(-w * 0.92, y + bottom)} ${p(-w, y)}Z`);
  const teeth = onHead(`M${p(-w * 1.1, y - 4)}L${p(w * 1.1, y - 4)}L${p(w * 0.86, y + 4)}Q${p(0, y + top + 4.6)} ${p(-w * 0.86, y + 4)}Z`);
  return [
    { d, fill: '#6A1E2B' },
    ...(tongue ? [{ d: onHead(ellipse(0, y + bottom * 0.78, w * 0.56, bottom * 0.3)), fill: '#EE7D77', clip: d }] : []),
    { d: teeth, fill: '#FFFDF8', clip: d },
    { d, stroke: lip, width: look.lips === 'full' ? 3 : look.lips === 'thin' ? 1.3 : 2.1 },
  ];
}

function mouth(look: AvatarLook): AvatarShape[] {
  const closed = CLOSED[look.mouth];
  if (look.mouth === 'grin') return openMouth(look, 13, 5, 18, true);
  if (look.mouth === 'laugh') return openMouth(look, 14.5, 4, 24, true);
  if (look.mouth === 'teeth') {
    const y = MOUTH_Y - 1.5;
    const d = onHead(`M${p(-13, y)}Q${p(0, y + 5.4)} ${p(13, y)}C${p(10.6, y + 12.6)} ${p(-10.6, y + 12.6)} ${p(-13, y)}Z`);
    return [
      { d, fill: '#FFFDF8' },
      { d: onHead(`M${p(-11, y + 3)}Q${p(0, y + 9)} ${p(11, y + 3)}`), stroke: '#D9CFC6', width: 0.9, clip: d },
      { d, stroke: lipColor(look), width: look.lips === 'full' ? 3 : look.lips === 'thin' ? 1.4 : 2.2 },
    ];
  }
  if (look.mouth === 'oh') {
    const d = onHead(ellipse(0, MOUTH_Y + 3, 5, 6.4));
    return [{ d, fill: '#6A1E2B' }, { d: onHead(ellipse(0, MOUTH_Y + 8, 3.6, 3)), fill: '#EE7D77', clip: d }, { d, stroke: lipColor(look), width: look.lips === 'full' ? 3.4 : 2.2 }];
  }
  const form = closed ?? (CLOSED.smile as { w: number; dip: number; tilt: number; plump: number });
  const shapes = closedMouth(look, form);
  if (look.mouth === 'tongue') {
    const y = MOUTH_Y + 4.8;
    shapes.push({ d: onHead(`M-2.6,${n(y)}L8,${n(y - 1.8)}C9.6,${n(y + 8)} 7.4,${n(y + 11)} 3.4,${n(y + 11)}C-0.8,${n(y + 11)} -2.6,${n(y + 7)} -2.6,${n(y)}Z`), fill: '#F0807A' });
    shapes.push({ d: onHead(`M2.8,${n(y + 1.4)}L3.4,${n(y + 6.6)}`), stroke: '#CF5D5C', width: 1.2 });
  }
  return shapes;
}

// ---------------------------------------------------------------------------
// Peau : joues, taches, rides
// ---------------------------------------------------------------------------

const FRECKLES: readonly Point[] = [[-25, 14], [-20, 17], [-15, 14.6], [25, 14], [20, 17], [15, 14.6], [-22, 21], [22, 21], [-29, 19], [29, 19], [-17, 21.4], [17, 21.4], [-4, 9], [4, 10], [0, 7], [-10, 18.6], [10, 18.6], [-26, 24.6], [26, 24.6], [-31, 12.6], [31, 12.6]];
const SPOTS: Record<Exclude<AvatarLook['spot'], 'none'>, readonly [number, number]> = { left: [-23, 25], right: [23, 25], lip: [9.6, 25.4], chin: [6.4, 42.4] };

function complexion(look: AvatarLook): AvatarShape[] {
  const skin = SKIN[look.skin];
  const mark = skinShade(skin, 0.56);
  const shapes: AvatarShape[] = [];
  if (look.blush !== 'none') {
    // Deux ronds l'un sur l'autre : le bord s'adoucit sans flou.
    const rose = { fill: mixHex(skin, '#F0472F', 0.62), opacity: look.blush === 'strong' ? 0.3 : 0.14, clip: faceOutline(look) };
    shapes.push({ d: bothSides(ellipse(26.4, 20, 8.6, 6.2)), ...rose }, { d: bothSides(ellipse(26.4, 20, 5.8, 4)), ...rose });
  }
  if (look.freckles !== 'none') {
    const count = look.freckles === 'light' ? 8 : FRECKLES.length;
    shapes.push({ d: onHead(FRECKLES.slice(0, count).map(([x, y], i) => ellipse(x, y, i % 3 ? 0.95 : 1.25)).join('')), fill: mark, opacity: 0.8 });
  }
  if (look.spot !== 'none') shapes.push({ d: onHead(ellipse(...SPOTS[look.spot], 1.6)), fill: skinShade(skin, 0.86) });
  if (look.age !== 'none') {
    shapes.push({ d: bothSides('M12.4,20.4Q17.6,25 17.4,31M29.6,9.4Q33,9.4 34.6,7.6M29.4,12Q32.6,13.4 34.8,13'), stroke: mark, width: 1.2, opacity: 0.75 });
    if (look.age === 'marked') shapes.push({ d: bothSides('M10,13Q17,17.4 24.4,12.6') + onHead('M-15,-21Q0,-24.4 15,-21M-12,-16Q0,-18.8 12,-16'), stroke: mark, width: 1.2, opacity: 0.6 });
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
export const eyesOf = eyeBox;
