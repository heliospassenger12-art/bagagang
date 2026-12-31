/** Le corps et les habits : silhouette, bras selon la pose, hauts, motifs, vestes, bas, chaussures, fauteuil. */
import { CLOTH, SKIN } from './colors';
import { chinOf, faceOutline, HEAD_SCALE, HEAD_X, HEAD_Y } from './head';
import { bend, blob, box, curls, detail, ellipse, flip, light, luma, mapPath, mirrored, poly, remember, shade, skinShade, tube, type AvatarShape, type Point } from './kit';
import type { AvatarAct } from './moves';
import type { AvatarLook } from './options';

const MID = HEAD_X;
/** Pose un tracé écrit autour de l'axe du corps (les hauteurs, elles, sont celles du dessin). */
export const onBody = remember((d) => mapPath(d, (x, y) => [x + MID, y]));
export const pairOf = (d: string): string => onBody(d) + onBody(flip(d));

interface Build {
  shoulder: number;
  chest: number;
  waist: number;
  hip: number;
  arm: number;
  leg: number;
}
const BUILDS: Record<AvatarLook['build'], Build> = {
  regular: { shoulder: 40, chest: 35, waist: 31, hip: 34, arm: 8, leg: 14 },
  slim: { shoulder: 35, chest: 30, waist: 26, hip: 29, arm: 6.8, leg: 12 },
  broad: { shoulder: 48, chest: 42, waist: 34, hip: 36, arm: 10.4, leg: 15.6 },
  curvy: { shoulder: 39, chest: 36, waist: 28.6, hip: 41, arm: 8, leg: 16.4 },
  round: { shoulder: 45, chest: 45, waist: 48, hip: 47, arm: 10.4, leg: 18 },
};
const LEGS: Record<AvatarLook['height'], number> = { short: 94, medium: 116, tall: 140 };

export interface Frame extends Build {
  /** Hauteurs : épaules, taille, hanches, entrejambe, chevilles, sol. */
  top: number;
  waistY: number;
  hipY: number;
  crotch: number;
  knee: number;
  ankle: number;
  floor: number;
  seated: boolean;
  /** Le geste du moment (`moves.ts`) : les bras le suivent. */
  act: AvatarAct;
}

export function frameOf(look: AvatarLook, act: AvatarAct = 'stand'): Frame {
  const build = BUILDS[look.build];
  const seated = look.stance === 'wheelchair';
  const crotch = 266;
  // Assis : les cuisses viennent vers nous, seuls les tibias descendent.
  const ankle = seated ? 294 + LEGS[look.height] * 0.56 : crotch + LEGS[look.height];
  return { ...build, top: 166, waistY: 224, hipY: 254, crotch, knee: seated ? 292 : crotch + LEGS[look.height] * 0.48, ankle, floor: ankle + 19, seated, act };
}

// ---------------------------------------------------------------------------
// Bras
// ---------------------------------------------------------------------------

export interface Arm {
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  hand: Point;
  /** Main ouverte (on salue) ou refermée. */
  open: boolean;
}

/** Les deux bras : à droite du dessin, puis à gauche. */
export function armsOf(look: AvatarLook, frame: Frame): { right: Arm; left: Arm } {
  const { shoulder: s, hip } = frame;
  const joint: Point = [s - frame.arm + 0.6, frame.top + 9.6];
  const make = (elbow: Point, wrist: Point, hand: Point, open = false): Arm => ({ shoulder: joint, elbow, wrist, hand, open });
  const relaxed = frame.seated ? make([s + 15, 214], [hip + 20, 246], [hip + 20, 253]) : make([s + 7, 210], [s + 5, 246], [s + 4, 254]);
  const up = make([s + 21, 194], [s + 29, 158], [s + 31, 147], true);
  const onHip = frame.seated ? relaxed : make([s + 25, 208], [hip + 6, 238], [hip - 1, 243]);
  const holding = make([s + 14, 212], [s + 17, 182], [s + 18, 174]);
  // En pleine course, un bras devant, l'autre derrière ; à la réception, les bras écartés pour l'équilibre.
  const ahead = make([s + 17, 206], [s + 9, 180], [s + 6, 171]);
  const behind = make([s + 20, 203], [s + 27, 232], [s + 29, 240]);
  const wide = make([s + 24, 200], [s + 45, 212], [s + 53, 215], true);
  const moving = {
    stand: null,
    jump: { right: up, left: up },
    land: frame.seated ? null : { right: wide, left: wide },
    runLeft: frame.seated ? null : { right: behind, left: ahead },
    runRight: frame.seated ? null : { right: ahead, left: behind },
    // Qui salue déjà lève les deux bras ; les autres saluent.
    greet: look.pose === 'wave' ? { right: up, left: up } : { right: up, left: relaxed },
  }[frame.act];
  const base = moving ?? (look.pose === 'hips' ? { right: onHip, left: onHip } : look.pose === 'wave' ? { right: up, left: relaxed } : look.pose === 'cheer' ? { right: up, left: up } : { right: relaxed, left: relaxed });
  const held = look.item === 'icecream' || look.item === 'cup' || look.item === 'map' || (look.item === 'poles' && !frame.seated);
  const left = held ? holding : base.left;
  const mirror = (arm: Arm): Arm => ({ ...arm, shoulder: [-arm.shoulder[0], arm.shoulder[1]], elbow: [-arm.elbow[0], arm.elbow[1]], wrist: [-arm.wrist[0], arm.wrist[1]], hand: [-arm.hand[0], arm.hand[1]] });
  return { right: base.right, left: mirror(left) };
}

/** Une partie du bras, de `from` à `to` (0 = épaule, 1 = poignet), comme un tube de demi-largeur donnée. */
function armTube(arm: Arm, from: number, to: number, start: number, end = start): string {
  const steps = 8;
  const line = Array.from({ length: steps + 1 }, (_, i) => bend(arm.shoulder, arm.elbow, arm.wrist, from + ((to - from) * i) / steps));
  return onBody(tube(line, line.map((_, i) => start + ((end - start) * i) / steps)));
}
/** Trait en travers du bras : bord d'une manche. */
function armRing(arm: Arm, at: number, half: number): string {
  const a = bend(arm.shoulder, arm.elbow, arm.wrist, at - 0.02);
  const b = bend(arm.shoulder, arm.elbow, arm.wrist, at + 0.02);
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [nx, ny] = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  const [x, y] = bend(arm.shoulder, arm.elbow, arm.wrist, at);
  return onBody(poly([[x + nx * half, y + ny * half], [x - nx * half, y - ny * half]], false));
}

/** Le bras nu jusque dans la main : le poignet n'a pas de trou. */
function bareArm(arm: Arm, half: number): string {
  const steps = 9;
  const line = Array.from({ length: steps + 1 }, (_, i) => bend(arm.shoulder, arm.elbow, arm.wrist, i / steps));
  return onBody(tube([...line, arm.hand], [...line.map((_, i) => half * (1 - (0.32 * i) / steps)), half * 0.62]) + ellipse(arm.shoulder[0], arm.shoulder[1], half));
}

function hand(arm: Arm, size: number, skin: string): AvatarShape[] {
  const [hx, hy] = arm.hand;
  const dx = hx - arm.wrist[0];
  const dy = hy - arm.wrist[1];
  const angle = Math.atan2(dy, dx) - Math.PI / 2;
  const inward = hx > 0 ? 1 : -1;
  const place = (d: string) => onBody(mapPath(d, (x, y) => [hx + (x * Math.cos(angle) - y * Math.sin(angle)) * size, hy + (x * Math.sin(angle) + y * Math.cos(angle)) * size]));
  const line = skinShade(skin, 0.46);
  if (arm.open) {
    // Quatre doigts écartés et le pouce ; vu de face, paume vers nous.
    const fingers = [-24, -8, 8, 24].map((deg, i) => {
      const a = ((deg - 0) * Math.PI) / 180;
      const long = [12, 14, 13.6, 11.4][i] as number;
      return tube([[Math.sin(a) * 3 + (i - 1.5) * 2.6, 3], [Math.sin(a) * long + (i - 1.5) * 2.6, 3 + Math.cos(a) * long]], [2.2, 1.9]) + ellipse(Math.sin(a) * long + (i - 1.5) * 2.6, 3 + Math.cos(a) * long, 1.95);
    });
    return [{ d: place(ellipse(0, 0, 7, 7.4)) + place(fingers.join('')) + place(tube([[inward * 5, 0], [inward * 11, 5]], [2.4, 2.1]) + ellipse(inward * 11, 5, 2.1)), fill: skin }, { d: place('M-3,1Q0,3.4 3.4,1.4'), stroke: line, width: 1, opacity: 0.6 }];
  }
  return [
    { d: place(blob([[-6, -4], [6, -4], [7, 3], [5, 10], [0, 11.6], [-5, 10], [-7, 3]])) + place(blob([[inward * -5, -3], [inward * -9, 2], [inward * -8, 7], [inward * -5.4, 6]])), fill: skin },
    { d: place('M-1.6,6L-1.4,11M2.2,6L2,10.8'), stroke: line, width: 1, opacity: 0.55 },
  ];
}

// ---------------------------------------------------------------------------
// Motifs
// ---------------------------------------------------------------------------

const flower = (x: number, y: number, r: number): string => curls(x, y, r, r, 5, r * 0.62, -90, 270);
const leaf = (x: number, y: number, size: number, turn: number): string => {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return mapPath(blob([[0, -size, 1], [size * 0.52, -size * 0.2], [0, size, 1], [-size * 0.52, -size * 0.2]]), (px, py) => [x + px * c - py * s, y + px * s + py * c]);
};
/** Quinconce couvrant tout le vêtement. */
const scatter = (step: number, bottom: number, one: (x: number, y: number, i: number) => string): string => {
  let d = '';
  let i = 0;
  for (let row = 0, y = 160; y < bottom; row += 1, y += step * 0.86) for (let x = -84 + (row % 2 ? step / 2 : 0); x <= 84; x += step, i += 1) d += one(MID + x, y, i);
  return d;
};

export const PAPER_PLANE = 'M-15,3L16,-11L3,13L-2,4.6Z';

function patternShapes(look: AvatarLook, clip: string, bottom: number, base: string): AvatarShape[] {
  if (look.pattern === 'plain') return [];
  let color = CLOTH[look.patternColor];
  // Un motif de la même couleur que le tissu ne se verrait pas.
  if (color === base) color = luma(base) > 0.5 ? shade(base, 0.34) : light(base, 0.45);
  const x = MID;
  switch (look.pattern) {
    case 'stripes': {
      let d = '';
      for (let y = 168; y < bottom; y += 10) d += box(20, y, 200, 3.4);
      return [{ d, fill: color, clip }];
    }
    case 'bands': {
      let d = '';
      for (let y = 178; y < bottom; y += 28) d += box(20, y, 200, 14);
      return [{ d, fill: color, clip }];
    }
    case 'checks': {
      let d = '';
      for (let y = 164; y < bottom; y += 16) d += box(20, y, 200, 6);
      let v = '';
      for (let k = -88; k <= 88; k += 16) v += box(x + k - 3, 140, 6, bottom - 140);
      return [{ d, fill: color, opacity: 0.55, clip }, { d: v, fill: color, opacity: 0.55, clip }];
    }
    case 'dots':
      return [{ d: scatter(15, bottom, (px, py) => ellipse(px, py, 2.7)), fill: color, clip }];
    case 'flowers':
      return [{ d: scatter(24, bottom, (px, py) => flower(px, py, 3.7)), fill: color, clip }, { d: scatter(24, bottom, (px, py) => ellipse(px, py, 2)), fill: color === CLOTH.sun ? '#FBF7F0' : CLOTH.sun, clip }];
    case 'leaves':
      return [{ d: scatter(21, bottom, (px, py, i) => leaf(px, py, 8, ((i * 47) % 180) * (Math.PI / 180))), fill: color, clip }];
    case 'plane':
      return [
        { d: mapPath(PAPER_PLANE, (px, py) => [x + 2 + px, 201 + py]), fill: color },
        { d: `M${x - 24},214Q${x - 30},206 ${x - 22},203Q${x - 16},203 ${x - 17},208`, stroke: color, width: 1.8 },
      ];
    case 'sun': {
      const rays = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI + (i * Math.PI) / 8;
        return `M${x + Math.cos(a) * 12},${209 + Math.sin(a) * 12}L${x + Math.cos(a) * 17},${209 + Math.sin(a) * 17}`;
      }).join('');
      return [{ d: `M${x - 9},209C${x - 9},197 ${x + 9},197 ${x + 9},209Z`, fill: color }, { d: `${rays}M${x - 18},213L${x + 18},213M${x - 11},217.4L${x + 11},217.4`, stroke: color, width: 2.2 }];
    }
    case 'heart':
      return [{ d: `M${x},212C${x - 20},199 ${x - 11},187 ${x},194.6C${x + 11},187 ${x + 20},199 ${x},212Z`, fill: color }];
  }
}

// ---------------------------------------------------------------------------
// Hauts
// ---------------------------------------------------------------------------

type Sleeves = 'none' | 'short' | 'rolled' | 'long';

/** Contour d'un vêtement du haut (moitié droite), de l'encolure à l'ourlet. */
function torso(frame: Frame, neck: 'crew' | 'open' | 'strap', loose: number, hem: number, flare = 0): string {
  const { shoulder, chest, waist, hip, top, waistY, hipY } = frame;
  const neckline: Point[] = neck === 'crew' ? [[0, 167.5], [8.6, 164.6], [14.4, 156.6, 1]] : neck === 'open' ? [[0, 181, 1], [15, 156, 1]] : [[0, 181], [12, 177], [17, 161, 1], [25.4, 162.4, 1]];
  const upper: Point[] = neck === 'strap' ? [[28, 176], [chest + loose * 0.4, 191]] : [[shoulder - 11, 162.4], [shoulder - 1, top + 7], [shoulder - 0.4 + loose * 0.3, 181], [chest + loose, 194]];
  const lower: Point[] =
    hem <= hipY + 8
      ? [[waist + loose, waistY], [hip + loose, hem, 1], [0, hem + 2.4]]
      : [[waist + loose, waistY], [hip + loose + flare * 0.32, hipY], [hip + loose + flare, hem, 1], [0, hem + 5]];
  return onBody(blob(mirrored([...neckline, ...upper, ...lower])));
}

interface TopForm {
  sleeves: Sleeves;
  neck: 'crew' | 'open' | 'strap';
  loose: number;
  hem: number;
  flare?: number;
}

export interface Outfit {
  frame: Frame;
  arms: { right: Arm; left: Arm };
}

function sleevePath(outfit: Outfit, kind: Sleeves, extra: number): string {
  if (kind === 'none') return '';
  const { frame, arms } = outfit;
  const end = kind === 'short' ? 0.36 : kind === 'rolled' ? 0.58 : 0.97;
  const r = frame.arm + extra;
  return [arms.right, arms.left].map((arm) => armTube(arm, 0, end, r, kind === 'long' ? r * 0.9 : r + 0.8) + onBody(ellipse(arm.shoulder[0], arm.shoulder[1], r))).join('');
}
/** La couture de l'épaule : elle détache le bras du buste. */
const armholes = ({ shoulder: s, chest }: Frame): string => pairOf(`M${s - 10.6},165C${s - 14.6},174 ${s - 14},185 ${Math.min(chest - 1, s - 8)},196`);
const sleeveRings = (outfit: Outfit, at: number, extra: number): string => [outfit.arms.right, outfit.arms.left].map((arm) => armRing(arm, at, outfit.frame.arm + extra)).join('');

function topForm(look: AvatarLook, frame: Frame): TopForm {
  const hem = frame.hipY + 4;
  switch (look.top) {
    case 'tank':
      return { sleeves: 'none', neck: 'strap', loose: 2, hem };
    case 'longSleeve':
    case 'turtleneck':
      return { sleeves: 'long', neck: 'crew', loose: 2.4, hem };
    case 'polo':
      return { sleeves: 'short', neck: 'open', loose: 2.6, hem };
    case 'shirt':
      return { sleeves: 'long', neck: 'open', loose: 3.4, hem: hem + 3 };
    case 'openShirt':
      return { sleeves: 'short', neck: 'crew', loose: 1.4, hem };
    case 'hoodie':
    case 'sweater':
      return { sleeves: 'long', neck: 'crew', loose: 5, hem };
    case 'jersey':
      return { sleeves: 'short', neck: 'open', loose: 4, hem: hem + 2 };
    case 'dress':
      return { sleeves: 'short', neck: 'crew', loose: 2, hem: frame.seated ? 288 : frame.knee - 2, flare: 17 };
    case 'longDress':
      return { sleeves: 'none', neck: 'strap', loose: 2, hem: frame.seated ? frame.ankle - 20 : frame.ankle - 10, flare: 22 };
    case 'jumpsuit':
      return { sleeves: 'short', neck: 'open', loose: 2.6, hem };
    case 'dungarees':
    case 'tee':
      return { sleeves: 'short', neck: 'crew', loose: 2.6, hem };
  }
}

function collar(color: string, spread: number): AvatarShape[] {
  const d = pairOf(blob([[0.6, 168, 1], [13.4, 154, 1], [18.4, 158, 1], [spread + 9, 172, 1], [spread, 176, 1]]));
  return [{ d, fill: light(color, 0.1), stroke: detail(color, 0.24), width: 1 }];
}

function topShapes(look: AvatarLook, outfit: Outfit): { behind: AvatarShape[]; front: AvatarShape[]; sleeves: AvatarShape[] } {
  const { frame } = outfit;
  const form = topForm(look, frame);
  const color = CLOTH[look.topColor];
  const fine = detail(color, 0.24);
  const inner = look.top === 'openShirt' ? '#FBF7F0' : color;
  const body = torso(frame, form.neck, form.loose, form.hem, form.flare);
  const extra = look.top === 'hoodie' || look.top === 'sweater' ? 4.4 : look.top === 'jersey' ? 4 : 2.8;
  const sleeve = sleevePath(outfit, form.sleeves, extra);
  const front: AvatarShape[] = [];
  const behind: AvatarShape[] = [];
  const sleeves: AvatarShape[] = [];
  const bottom = form.hem + 8;
  const long = form.sleeves === 'long';

  front.push({ d: body, fill: inner });
  if (look.top === 'openShirt') {
    // Chemise ouverte sur un tee-shirt blanc : le motif est sur la chemise.
    const panels = openPanels(frame, 4.4, form.hem + 3, 11);
    front.push({ d: panels, fill: color }, ...patternShapes(look, panels, bottom, color), ...collar(color, 13));
  } else front.push(...patternShapes(look, body, bottom, color));
  if (sleeve) {
    sleeves.push({ d: sleeve, fill: color }, ...(['plane', 'sun', 'heart', 'plain'].includes(look.pattern) ? [] : patternShapes(look, sleeve, 262, color)));
    sleeves.push({ d: sleeveRings(outfit, long ? 0.9 : 0.33, extra - 0.6), stroke: fine, width: 1.2, opacity: 0.7 }, { d: armholes(frame), stroke: fine, width: 1.2, opacity: 0.5 });
  }
  const crease = (d: string, opacity = 0.55): AvatarShape => ({ d: onBody(d), stroke: fine, width: 1.2, opacity });

  switch (look.top) {
    case 'tee':
    case 'longSleeve':
    case 'dungarees':
    case 'dress':
      front.push(crease('M-14.4,158Q-9,168.4 0,170.6Q9,168.4 14.4,158', 0.75));
      break;
    case 'turtleneck':
      front.push({ d: onBody(blob([[-14, 146, 1], [14, 146, 1], [15.6, 160], [0, 166], [-15.6, 160]])), fill: light(color, 0.08), stroke: fine, width: 1 });
      break;
    case 'polo':
      front.push(...collar(color, 7), crease('M0,176L0,198'), { d: onBody(ellipse(0, 184, 1.4) + ellipse(0, 192, 1.4)), fill: fine });
      break;
    case 'jumpsuit':
      front.push(...collar(color, 8), crease('M0,176L0,254', 0.8));
      break;
    case 'shirt':
      front.push(...collar(color, 7), crease(`M0,176L0,${form.hem + 2}`, 0.8), { d: onBody([186, 200, 214, 228, 242].map((y) => ellipse(0, y, 1.4)).join('')), fill: fine }, crease(`M12,188L${frame.chest - 9},188L${frame.chest - 9},202L12,202Z`, 0.7));
      break;
    case 'hoodie':
      behind.push({ d: onBody(blob(mirrored([[0, 140], [20, 142], [30, 154], [24, 168], [0, 172]]))), fill: shade(color, 0.16) });
      front.push(
        { d: onBody(blob([[-22, 158], [-14, 153, 1], [0, 170], [14, 153, 1], [22, 158], [15, 171], [0, 177], [-15, 171]])), fill: light(color, 0.08), stroke: fine, width: 1 },
        crease('M-6,174L-7,190M6,174L7,190', 0.95),
        { d: onBody(blob([[-20, 252, 1], [-16, 230, 1], [16, 230, 1], [20, 252, 1]])), fill: shade(color, 0.08), stroke: fine, width: 1 },
      );
      break;
    case 'sweater':
      front.push({ d: onBody(blob([[-16.4, 156, 1], [-9, 166], [0, 169], [9, 166], [16.4, 156, 1], [18.6, 161], [10, 172], [0, 175.4], [-10, 172], [-18.6, 161]])), fill: shade(color, 0.12) }, { d: ribbon(frame, 5, form.hem), fill: shade(color, 0.12), clip: body });
      break;
    case 'jersey': {
      const second = CLOTH[look.patternColor] === color ? light(color, 0.6) : CLOTH[look.patternColor];
      front.push({ d: onBody('M-15,156L0,181L15,156'), stroke: second, width: 3.4 }, crease(`M-${frame.chest + 1},196L-${frame.waist + 1},248M${frame.chest + 1},196L${frame.waist + 1},248`, 0));
      sleeves.push({ d: sleeveRings(outfit, 0.33, extra), stroke: second, width: 3.4, flat: true });
      break;
    }
    case 'openShirt':
    case 'tank':
    case 'longDress':
      break;
  }
  if (form.flare) front.push(crease(`M-${frame.waist + 1},${frame.waistY}Q0,${frame.waistY + 6} ${frame.waist + 1},${frame.waistY}`, 0.8), crease(`M-14,${frame.waistY + 14}Q-18,${(frame.waistY + form.hem) / 2} -22,${form.hem - 4}M4,${frame.waistY + 12}L5,${form.hem - 2}M18,${frame.waistY + 14}Q23,${(frame.waistY + form.hem) / 2} 27,${form.hem - 6}`, 0.4));
  else front.push(crease(`M-${frame.chest - 2},198Q-${frame.chest - 9},204 -${frame.chest - 13},203M${frame.chest - 2},198Q${frame.chest - 9},204 ${frame.chest - 13},203M-${frame.waist - 2},232Q-${frame.waist - 10},237 -${frame.waist - 16},235`, 0.4));
  if (long) sleeves.push({ d: [outfit.arms.right, outfit.arms.left].map((arm) => armRing(arm, 0.5, frame.arm * 0.5)).join(''), stroke: fine, width: 1.1, opacity: 0.45 });
  return { behind, front, sleeves };
}

/** Bande côtelée du bas d'un pull. */
const ribbon = (frame: Frame, loose: number, hem: number): string => onBody(poly([[-(frame.hip + loose + 8), hem - 8], [frame.hip + loose + 8, hem - 8], [frame.hip + loose + 8, hem + 6], [-(frame.hip + loose + 8), hem + 6]]));

/** Deux pans d'un vêtement ouvert devant ; `gap` = demi-ouverture. */
function openPanels(frame: Frame, loose: number, hem: number, gap: number): string {
  const { shoulder, chest, waist, hip, top, waistY, hipY } = frame;
  const long = hem > hipY + 10;
  return pairOf(
    blob([
      [13, 154, 1], [shoulder - 9, 160], [shoulder, top + 3], [shoulder + loose * 0.4, 180], [chest + loose, 194], [waist + loose, waistY], [hip + loose, long ? hipY : hem, long ? undefined : 1], ...(long ? ([[hip + loose + 3, hem, 1]] as Point[]) : []),
      [gap + 5, hem + 2, 1], [gap + 2, waistY], [gap + 0.6, 190], [gap - 1, 172],
    ]),
  );
}

// ---------------------------------------------------------------------------
// Vestes
// ---------------------------------------------------------------------------

function jacketShapes(look: AvatarLook, outfit: Outfit): { behind: AvatarShape[]; front: AvatarShape[]; sleeves: AvatarShape[]; hides: Sleeves } {
  const none = { behind: [], front: [], sleeves: [], hides: 'none' as Sleeves };
  if (look.jacket === 'none') return none;
  const { frame, arms } = outfit;
  const color = CLOTH[look.jacketColor];
  const fine = detail(color, 0.26);
  const puffy = look.jacket === 'puffer' || look.jacket === 'vest';
  const hem = look.jacket === 'raincoat' ? (frame.seated ? 284 : 300) : look.jacket === 'cardigan' ? 270 : look.jacket === 'denim' || puffy ? 252 : 262;
  const loose = puffy ? 10 : look.jacket === 'raincoat' ? 9 : 6.4;
  const gap = look.jacket === 'blazer' ? 9 : look.jacket === 'cardigan' ? 14 : 12.6;
  const panels = openPanels(frame, loose, hem, gap);
  const extra = puffy ? 6.4 : 3.6;
  const kind: Sleeves = look.jacket === 'vest' ? 'none' : look.jacket === 'overshirt' ? 'rolled' : 'long';
  const sleeve = sleevePath(outfit, kind, extra);
  const front: AvatarShape[] = [{ d: panels, fill: color }];
  const behind: AvatarShape[] = [];
  const sleeves: AvatarShape[] = sleeve ? [{ d: sleeve, fill: color }] : [];
  const line = (d: string, width = 1.3, opacity = 0.7): AvatarShape => ({ d: pairOf(d), stroke: fine, width, opacity, clip: panels });

  if (puffy) {
    let d = '';
    for (let y = 178; y < hem; y += 15) d += `M${gap - 4},${y}Q${(gap + frame.chest) / 2 + 4},${y + 5} ${frame.chest + 20},${y - 1}`;
    front.push(line(d, 1.6));
    if (sleeve) sleeves.push({ d: [0.16, 0.32, 0.48, 0.64, 0.8].map((at) => [arms.right, arms.left].map((arm) => armRing(arm, at, (frame.arm + extra) * (0.98 - at * 0.1))).join('')).join(''), stroke: fine, width: 1.6, opacity: 0.7, clip: sleeve });
    front.push({ d: pairOf(blob([[9, 150, 1], [18, 148], [25, 158], [17, 170], [11, 170, 1]])), fill: light(color, 0.1), stroke: fine, width: 1 });
  } else if (look.jacket === 'blazer') {
    front.push({ d: pairOf(blob([[13, 154, 1], [22, 160, 1], [24, 176, 1], [19, 180, 1], [22, 186, 1], [9, 218, 1], [8, 196]])), fill: light(color, 0.1), stroke: fine, width: 1 }, { d: onBody(ellipse(12.4, 226, 1.7)), fill: fine }, line(`M22,238L${frame.hip - 1},236`));
  } else if (look.jacket === 'cardigan') {
    front.push({ d: pairOf(`M15,155Q13,190 ${gap + 5},${hem}`), stroke: light(color, 0.18), width: 4.6 }, { d: onBody([206, 222, 238, 254].map((y) => ellipse(gap + 5, y, 1.7)).join('')), fill: fine }, line(`M23,240L${frame.hip},240L${frame.hip},258M23,240L23,262`));
  } else if (look.jacket === 'raincoat') {
    behind.push({ d: onBody(blob(mirrored([[0, 138], [24, 140], [35, 154], [28, 170], [0, 174]]))), fill: shade(color, 0.16) });
    front.push({ d: pairOf(blob([[10, 156, 1], [19, 148], [27, 156], [19, 170], [11, 176, 1]])), fill: light(color, 0.12), stroke: fine, width: 1 }, line(`M22,250L${frame.hip + 1},247M22,250L22,268L${frame.hip + 1},265`), { d: onBody([186, 204, 222, 240, 258].map((y) => ellipse(gap + 5, y, 1.8)).join('')), fill: fine });
  } else {
    // Surchemise et veste en jean : col, poches, boutons.
    front.push(
      { d: pairOf(blob([[11, 154, 1], [20, 152, 1], [28, 166, 1], [20, 176, 1], [11, 166, 1]])), fill: light(color, 0.12), stroke: fine, width: 1 },
      line(`M${gap + 7},192L${frame.chest},191L${frame.chest},208L${(gap + 7 + frame.chest) / 2},212L${gap + 7},208Z`),
      { d: onBody([184, 200, 216, 232, 248].map((y) => ellipse(gap + 4.4, y, 1.5)).join('')), fill: look.jacket === 'denim' ? '#E5AE3B' : fine },
      ...(look.jacket === 'denim' ? [line(`M${gap - 2},182L${frame.shoulder + 4},182M${gap - 2},${hem - 8}L${frame.hip + 12},${hem - 9}M${gap + 10},212L${gap + 7},${hem - 9}`)] : []),
    );
    if (kind === 'rolled') {
      // Manches retroussées, comme les voyageurs de l'accueil.
      const cuff = [arms.right, arms.left].map((arm) => armTube(arm, 0.5, 0.62, frame.arm + extra + 0.9)).join('');
      sleeves.push({ d: cuff, fill: light(color, 0.28), stroke: fine, width: 1 });
    }
  }
  if (kind === 'long') sleeves.push({ d: sleeveRings(outfit, 0.9, extra - 0.8), stroke: fine, width: 1.3, opacity: 0.8 });
  if (kind !== 'none') sleeves.push({ d: armholes(frame), stroke: fine, width: 1.2, opacity: 0.5 });
  return { behind, front, sleeves, hides: kind };
}

// ---------------------------------------------------------------------------
// Jambes, bas, chaussures
// ---------------------------------------------------------------------------

/** Axe d'une jambe (droite du dessin) : hanche, genou, cheville. */
function legLine(frame: Frame): { hip: Point; knee: Point; ankle: Point } {
  const x = frame.hip * 0.5;
  return frame.seated ? { hip: [x, 258], knee: [x + 3, 290], ankle: [x + 2, frame.ankle] } : { hip: [x, frame.crotch - 6], knee: [x + 1.4, frame.knee], ankle: [x + 2.4, frame.ankle] };
}

function bareLegs(frame: Frame): string {
  const { hip, knee, ankle } = legLine(frame);
  const r = frame.leg;
  const calf: Point = [(knee[0] + ankle[0]) / 2 + 0.8, knee[1] + (ankle[1] - knee[1]) * 0.34];
  return frame.seated
    ? pairOf(ellipse(knee[0], knee[1] - 8, r * 1.04, 17) + tube([[knee[0], knee[1] - 4], calf, ankle], [r * 0.8, r * 0.7, r * 0.46]))
    : pairOf(tube([hip, [(hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2], knee, calf, [ankle[0], ankle[1] + 4]], [r, r * 0.88, r * 0.66, r * 0.68, r * 0.44]));
}

/** Pantalon : largeur au genou et en bas, par rapport à la jambe. */
const TROUSERS: Partial<Record<AvatarLook['bottom'], { knee: number; cuff: number; end: number }>> = {
  jeans: { knee: 0.98, cuff: 0.86, end: 0 },
  chinos: { knee: 1, cuff: 0.8, end: -3 },
  joggers: { knee: 1.12, cuff: 0.74, end: -4 },
  cargo: { knee: 1.16, cuff: 1.04, end: 1 },
  leggings: { knee: 0.76, cuff: 0.56, end: -5 },
  wide: { knee: 1.18, cuff: 1.46, end: 4 },
};

function trouserPath(frame: Frame, knee: number, cuff: number, bottom: number): string {
  const { waist, hip, waistY, crotch, leg } = frame;
  const line = legLine(frame);
  const kneeY = frame.seated ? 292 : Math.min(frame.knee, bottom - 6);
  const [kx, ax] = [line.knee[0], line.ankle[0]];
  if (frame.seated) {
    return onBody(blob(mirrored([[0, waistY + 8, 1], [waist + 2, waistY + 8, 1], [hip + 3, 254], [hip + 3, 268], [kx + leg * knee + 3, 284], [kx + leg * knee, 300], [ax + leg * cuff, bottom, 1], [ax - leg * cuff, bottom, 1], [kx - leg * knee * 0.86, 302], [2.2, 280, 1], [0, 272]])));
  }
  return onBody(blob(mirrored([[0, waistY + 8, 1], [waist + 2, waistY + 8, 1], [hip + 2.4, 254], [hip + 2, crotch + 6], [kx + leg * knee, kneeY], [ax + leg * cuff, bottom, 1], [ax - leg * cuff, bottom, 1], [kx - leg * knee * 0.88, kneeY], [1.6, crotch + 7, 1], [0, crotch]])));
}

function bottomShapes(look: AvatarLook, frame: Frame): AvatarShape[] {
  const oneColor = look.top === 'jumpsuit';
  const color = CLOTH[oneColor ? look.topColor : look.bottomColor];
  const fine = detail(color, 0.24);
  const line = legLine(frame);
  const kind = look.top === 'dungarees' ? 'jeans' : oneColor ? 'chinos' : look.bottom;
  const { waist, hip, waistY, hipY } = frame;
  if (kind === 'skirt' || kind === 'longSkirt') {
    const hem = kind === 'skirt' ? (frame.seated ? 286 : frame.knee - 6) : frame.ankle - (frame.seated ? 18 : 12);
    const flare = kind === 'skirt' ? 11 : 17;
    const d = onBody(blob(mirrored([[0, waistY + 6, 1], [waist + 2, waistY + 6, 1], [hip + 3, hipY], [hip + flare, hem, 1], [0, hem + 5]])));
    return [{ d, fill: color }, { d: onBody(`M-12,${hipY + 8}Q-15,${(hipY + hem) / 2} -19,${hem - 2}M2,${hipY + 6}L3,${hem}M16,${hipY + 8}Q19,${(hipY + hem) / 2} 24,${hem - 4}`), stroke: fine, width: 1.3, opacity: 0.6 }];
  }
  if (kind === 'shorts') {
    const hem = frame.seated ? 300 : frame.knee - 12;
    const d = trouserPath(frame, 1.16, 1.2, hem);
    const x = line.ankle[0];
    return [{ d, fill: color }, { d: onBody(`M0,${hipY + 6}L0,263`) + pairOf(`M${x - frame.leg * 0.96},${hem - 5}L${x + frame.leg * 1.04},${hem - 5}M${waist - 8},${waistY + 16}Q${waist - 6},${hipY} ${hip},${hipY + 3}`), stroke: fine, width: 1.2, opacity: 0.65 }];
  }
  const form = TROUSERS[kind] ?? { knee: 1, cuff: 0.86, end: 0 };
  const bottom = frame.ankle + form.end + 2;
  const d = trouserPath(frame, form.knee, form.cuff, bottom);
  const x = line.ankle[0];
  const shapes: AvatarShape[] = [{ d, fill: color }, { d: onBody(`M0,${hipY + 4}L0,263`) + pairOf(`M${waist - 8},${waistY + 16}Q${waist - 6},${hipY} ${hip},${hipY + 3}`), stroke: fine, width: 1.2, opacity: 0.65 }];
  const kneeY = frame.seated ? 296 : frame.knee;
  if (kind !== 'leggings') shapes.push({ d: pairOf(`M${line.knee[0] - 6},${kneeY + 2}Q${line.knee[0]},${kneeY + 5} ${line.knee[0] + 7},${kneeY}`), stroke: fine, width: 1.1, opacity: 0.45 });
  if (kind === 'jeans' && look.top !== 'dungarees') shapes.push({ d: tubeCuff(x, bottom, frame.leg * form.cuff), fill: light(color, 0.32) });
  if (kind === 'joggers') shapes.push({ d: tubeCuff(x, bottom, frame.leg * form.cuff), fill: shade(color, 0.2) });
  if (kind === 'cargo') shapes.push({ d: pairOf(box(line.knee[0] + frame.leg * 0.2, kneeY - 20, frame.leg * 0.9, 17, 2)), fill: light(color, 0.1), stroke: fine, width: 1.2 });
  if (oneColor) shapes.push({ d: onBody(poly([[-(waist + 4), waistY + 4], [waist + 4, waistY + 4], [waist + 4, waistY + 12], [-(waist + 4), waistY + 12]])), fill: shade(color, 0.26) });
  return shapes;
}
/** Le plastron et les bretelles d'une salopette, posés sur le tee-shirt. */
function bibShapes(look: AvatarLook, frame: Frame): AvatarShape[] {
  const color = CLOTH[look.bottomColor];
  const fine = detail(color, 0.24);
  const { waist, hip, waistY, hipY } = frame;
  const bib = blob(mirrored([[0, 189, 1], [17, 189, 1], [18.6, 208], [waist + 3.4, waistY + 4, 1], [hip + 3.4, hipY + 4], [hip + 2.4, hipY + 10, 1], [0, hipY + 12]]));
  return [
    { d: pairOf('M14.6,194L23,160.6'), stroke: color, width: 7, flat: true },
    { d: onBody(bib), fill: color },
    { d: onBody('M-10,203L10,203L10,218L-10,218Z') + pairOf(`M${waist - 10},${waistY + 10}Q${waist - 8},${hipY - 4} ${hip + 1},${hipY - 2}`) + onBody(`M0,${hipY - 8}L0,${hipY + 11}`), stroke: fine, width: 1.2, opacity: 0.75 },
    { d: pairOf(ellipse(14, 194.6, 2.5)), fill: '#E5AE3B' },
  ];
}
const tubeCuff = (x: number, bottom: number, half: number): string => pairOf(poly([[x - half - 0.8, bottom - 7], [x + half + 0.8, bottom - 7], [x + half + 0.6, bottom + 0.6], [x - half - 0.6, bottom + 0.6]]));

const SOCKS: Record<Exclude<AvatarLook['socks'], 'none'>, string> = { white: '#FBF7F0', coral: CLOTH.coral, sun: CLOTH.sun, lagoon: CLOTH.lagoon, black: CLOTH.black };

function shoeShapes(look: AvatarLook, frame: Frame): AvatarShape[] {
  const x = legLine(frame).ankle[0];
  const y = frame.ankle;
  const skin = SKIN[look.skin];
  const color = CLOTH[look.shoesColor];
  const fine = detail(color, 0.3);
  const w = frame.leg * 0.44;
  const shapes: AvatarShape[] = [];
  const edge: Partial<AvatarShape> = luma(color) > 0.86 ? { stroke: '#D9CDBB', width: 1 } : {};
  const foot = blob([[x - w, y - 4, 1], [x + w, y - 4, 1], [x + w + 4, y + 4], [x + w + 11, y + 11], [x + w + 11, y + 17], [x + 2, y + 18.6], [x - w - 3, y + 17], [x - w - 2.4, y + 6]]);
  const shoe = (top: number, wide: number): string => blob([[x - w - wide, top, 1], [x + w + wide, top, 1], [x + w + wide + 2, y + 5], [x + w + 13, y + 10], [x + w + 14, y + 17, 1], [x - w - 4.4, y + 17, 1], [x - w - 4, y + 6]]);
  const sole = (height: number, grow: number): string => box(x - w - 5 - grow, y + 18.6 - height, w * 2 + 20 + grow * 2, height, height / 2);

  if (look.socks !== 'none' && look.shoes !== 'bare') shapes.push({ d: pairOf(blob([[x - w - 1.6, y - 15, 1], [x + w + 1.6, y - 15, 1], [x + w + 1.8, y + 6, 1], [x - w - 1.8, y + 6, 1]])), fill: SOCKS[look.socks] });
  switch (look.shoes) {
    case 'bare':
      return [{ d: pairOf(foot), fill: skin }, { d: pairOf(`M${x + w + 2},${y + 13}L${x + w + 3},${y + 17.4}M${x + w + 6},${y + 12.4}L${x + w + 7},${y + 17}`), stroke: skinShade(skin, 0.46), width: 1, opacity: 0.6 }];
    case 'flipFlops':
      return [...shapes, { d: pairOf(sole(5, 0)), fill: color }, { d: pairOf(foot), fill: skin }, { d: pairOf(`M${x - w - 2},${y + 8}Q${x + 4},${y + 8} ${x + w + 6},${y + 14}Q${x + w + 2},${y + 5} ${x + w + 1},${y + 1}`), stroke: color, width: 2.6 }];
    case 'sandals':
      return [...shapes, { d: pairOf(sole(5.4, 0.6)), fill: shade(color, 0.3) }, { d: pairOf(foot), fill: look.socks === 'none' ? skin : SOCKS[look.socks] }, { d: pairOf(`M${x - w - 2},${y + 3}L${x + w + 3},${y + 1}M${x - w - 3},${y + 11}L${x + w + 9},${y + 9}`), stroke: color, width: 4.2 }];
    case 'flats':
      return [...shapes, { d: pairOf(foot), fill: look.socks === 'none' ? skin : SOCKS[look.socks] }, { d: pairOf(blob([[x - w - 4, y + 7, 1], [x, y + 11], [x + w + 5, y + 6, 1], [x + w + 12.4, y + 12], [x + w + 11.4, y + 18.6], [x - w - 4, y + 18.6]])), fill: color }];
    case 'boots':
      return [...shapes, { d: pairOf(sole(5, 1)), fill: shade(color, 0.42) }, { d: pairOf(shoe(y - 34, 4.4)), fill: color }, { d: pairOf(poly([[x - w - 5.4, y - 36], [x + w + 5.4, y - 36], [x + w + 5.4, y - 28], [x - w - 5.4, y - 28]])), fill: light(color, 0.34) }, { d: pairOf(`M${x - 2},${y - 6}Q${x + 4},${y - 2} ${x + w + 3},${y - 4}`), stroke: fine, width: 1.2, opacity: 0.6 }];
    case 'hiking':
      return [...shapes, { d: pairOf(sole(6.4, 1.6)), fill: '#3A2A26' }, { d: pairOf(shoe(y - 12, 3.4)), fill: color }, { d: pairOf(poly([[x - w - 4.4, y - 14], [x + w + 4.4, y - 14], [x + w + 4.4, y - 7], [x - w - 4.4, y - 7]])), fill: shade(color, 0.3) }, { d: pairOf(`M${x - 1},${y - 4}L${x + w + 3},${y - 2}M${x},${y + 1}L${x + w + 5},${y + 3}M${x + 2},${y + 6}L${x + w + 8},${y + 8}`), stroke: '#F5E3C4', width: 1.6 }];
    case 'highTops':
    case 'sneakers': {
      const top = look.shoes === 'highTops' ? y - 11 : y + 0.6;
      const laces = look.shoes === 'highTops' ? `M${x - 1},${y - 5}L${x + w + 2},${y - 4}M${x},${y}L${x + w + 4},${y + 1.4}` : '';
      return [...shapes, { d: pairOf(shoe(top, 2.4)), fill: color, ...edge }, { d: pairOf(blob([[x + w + 6, y + 8.6], [x + w + 12.6, y + 11], [x + w + 13.6, y + 16], [x + w + 4, y + 16]])), fill: '#FBF7F0' }, { d: pairOf(sole(5, 0.6)), fill: '#FBF7F0', stroke: '#D9CDBB', width: 0.8 }, { d: pairOf(`${laces}M${x + 1},${y + 5}L${x + w + 6},${y + 6.6}M${x + 3},${y + 9.4}L${x + w + 7},${y + 10.6}`), stroke: '#FBF7F0', width: 1.7 }];
    }
  }
}

// ---------------------------------------------------------------------------
// Fauteuil roulant
// ---------------------------------------------------------------------------

function chair(frame: Frame): { behind: AvatarShape[]; front: AvatarShape[] } {
  const x = frame.hip + 20;
  const wheelY = 292;
  const tubeColor = '#39424C';
  return {
    behind: [
      { d: onBody(box(-(frame.hip + 11), 196, (frame.hip + 11) * 2, 84, 12)), fill: '#0A7E8C' },
      { d: pairOf(`M${frame.hip + 8},270L${frame.hip + 8},186Q${frame.hip + 8},180 ${frame.hip + 14},180`), stroke: tubeColor, width: 4.4 },
      { d: pairOf(`M${frame.hip + 13},180L${frame.hip + 20},180`), stroke: '#23272F', width: 6 },
    ],
    front: [
      { d: pairOf(`M${frame.hip + 6},276L${frame.hip * 0.9},${frame.ankle + 8}M${frame.hip + 6},282L${frame.hip + 2},${frame.ankle}`), stroke: tubeColor, width: 3.6 },
      { d: pairOf(box(frame.hip * 0.14, frame.ankle + 17, frame.hip * 0.94, 5, 2.4)), fill: tubeColor },
      { d: pairOf(ellipse(frame.hip + 3, frame.ankle + 9, 4.4, 10)), fill: '#23272F' },
      { d: pairOf(ellipse(x, wheelY, 9.4, 56)), fill: '#23272F' },
      { d: pairOf(ellipse(x, wheelY, 5.6, 49)), fill: '#5A6671' },
      { d: pairOf(ellipse(x, wheelY, 2.6, 6)), fill: '#D7DDE2' },
      { d: pairOf(ellipse(x + 3.4, wheelY, 7.4, 45)), stroke: '#C3CBD1', width: 2.2 },
    ],
  };
}

// ---------------------------------------------------------------------------

/** Cou, avec l'ombre du menton. */
function neck(look: AvatarLook, frame: Frame): AvatarShape[] {
  const skin = SKIN[look.skin];
  const d = onBody(blob(mirrored([[0, 128], [12.6, 130, 1], [12.8, 148], [16, 158], [frame.shoulder - 10, 164], [frame.shoulder - 2, 172], [frame.chest - 1, 192], [0, 196]])));
  return [{ d, fill: skin }, { d: mapPath(faceOutline(look), (x, y) => [HEAD_X + (x - HEAD_X) * 0.92, y + Math.min(10, 164 - HEAD_Y - chinOf(look) * HEAD_SCALE)]), fill: skinShade(skin, 0.42), opacity: 0.55, clip: d }];
}

export interface BodyLayers {
  /** Tout ce qui est derrière le corps (capuche, dossier du fauteuil). */
  behind: AvatarShape[];
  legs: AvatarShape[];
  /** Cou et buste, habits compris, sans les bras. */
  torso: AvatarShape[];
  arms: AvatarShape[];
  /** Devant tout : roues du fauteuil. */
  front: AvatarShape[];
}

export function bodyLayers(look: AvatarLook, frame: Frame): BodyLayers {
  const arms = armsOf(look, frame);
  const outfit: Outfit = { frame, arms };
  const skin = SKIN[look.skin];
  const top = topShapes(look, outfit);
  const jacket = jacketShapes(look, outfit);
  const seat = frame.seated ? chair(frame) : null;
  const dress = look.top === 'dress' || look.top === 'longDress';
  const bare: AvatarShape[] = [arms.right, arms.left].flatMap((arm) => [
    { d: bareArm(arm, frame.arm), fill: skin },
    ...hand(arm, frame.arm / 8 * 0.94, skin),
  ]);
  // Une veste à manches longues cache celles du dessous.
  const under = jacket.hides === 'long' ? [] : jacket.hides === 'rolled' ? [] : top.sleeves;
  const torsoSkin: AvatarShape = { d: onBody(blob(mirrored([[0, 170], [20, 166], [frame.chest - 1, 190], [frame.waist, frame.waistY, 1], [frame.waist, frame.waistY + 12, 1], [0, frame.waistY + 12]]))), fill: skin };
  return {
    behind: [...(seat?.behind ?? []), ...top.behind, ...jacket.behind],
    legs: [{ d: bareLegs(frame), fill: skin }, ...shoeShapes(look, frame), ...(dress ? [] : bottomShapes(look, frame))],
    torso: [torsoSkin, ...neck(look, frame), ...top.front, ...(look.top === 'dungarees' ? bibShapes(look, frame) : []), ...jacket.front],
    arms: [...bare, ...under, ...jacket.sleeves],
    front: seat?.front ?? [],
  };
}
