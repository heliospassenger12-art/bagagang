/**
 * Les avatars du gang dans l'avion en papier des pochettes, à la place des voyageurs dessinés (haut de l'accueil).
 * L'avion reprend, point par point, celui de l'illustration (`start/ideas-gens.webp`, 800 sur 741) : l'un peut remplacer l'autre.
 */
import { drawAvatar, forSize, type AvatarDrawing } from './draw';
import { boundsOf, mapPath, poly, type AvatarShape, type Point } from './kit';
import type { AvatarLook } from './options';

/** Au-delà, les visages seraient trop petits. */
export const FLIGHT_SEATS = 4;

/** Le bord blanc d'un autocollant. */
const EDGE = 18;
const PAPER = '#FFFDF8';

const LEFT: Point = [14, 452];
const NOSE: Point = [786, 256];
const FOLD: Point = [153, 536];
const KEEL: Point = [175, 714];
const REAR: Point = [224, 583];
const HEEL: Point = [295, 638];
const TIP: Point = [413, 727];

/** Hauteur du bord de l'aile avant : les passagers en sortent. */
const rim = (x: number): number => REAR[1] + ((x - REAR[0]) / (NOSE[0] - REAR[0])) * (NOSE[1] - REAR[1]);

const BACK: readonly AvatarShape[] = [
  { d: poly([LEFT, FOLD, NOSE]), fill: '#FFF1E1' },
  { d: poly([LEFT, [236, 466], [150, 474]]), fill: '#E9DAC6' },
  { d: poly([FOLD, KEEL, REAR, NOSE]), fill: '#DDCEBA' },
  { d: poly([[470, 440], REAR, NOSE]), fill: '#C9BAA6' },
];
const FRONT: readonly AvatarShape[] = [
  { d: poly([KEEL, REAR, HEEL]), fill: '#B3A696' },
  { d: poly([REAR, [262, 657], HEEL]), fill: '#C6B9A8' },
  { d: poly([REAR, TIP, NOSE]), fill: '#FFF4E6' },
  { d: poly([[342, 672], TIP, NOSE]), fill: '#F7E7D2' },
];

/** Qui s'assied où, de l'avant à l'arrière, et à quelle taille. */
const SEATS: Readonly<Record<number, { at: readonly number[]; size: number }>> = {
  1: { at: [424], size: 2.5 },
  2: { at: [528, 328], size: 2.15 },
  3: { at: [574, 434, 298], size: 1.8 },
  4: { at: [604, 496, 388, 282], size: 1.5 },
};
/** Penchés en arrière, comme l'avion qui monte. */
const LEAN = -0.15;
/** Hauteur du buste au ras de l'aile. */
const CHEST = 210;

/** Points d'écran par unité de ce dessin, là où il est montré : les traits invisibles à cette taille ne sont pas dessinés. */
const SHOWN = 0.3;

const tenth = (value: number): number => Math.round(value * 10) / 10;

interface Passenger {
  shapes: AvatarShape[];
  /** Ce qui dessine sa silhouette : tout sauf les traits du visage. */
  outline: AvatarShape[];
}

function seated(look: AvatarLook, x: number, size: number, front: boolean): Passenger {
  const [c, s] = [Math.cos(LEAN) * size, Math.sin(LEAN) * size];
  const y = rim(x) + 4;
  const put = (d: string): string => mapPath(d, (px, py) => [tenth(x + (px - 120) * c - (py - CHEST) * s), tenth(y + (px - 120) * s + (py - CHEST) * c)]);
  // Les morceaux entièrement cachés par l'aile (jambes, bas des motifs) ne sont pas dessinés.
  const seen = (d: string, width = 0): string =>
    (put(d).match(/M[^M]*/g) ?? [])
      .filter((part) => {
        const [left, up, right] = boundsOf(part);
        return up - width < Math.max(rim(left), rim(right)) + EDGE * 2;
      })
      .join('');
  const shapes: AvatarShape[] = [];
  const outline: AvatarShape[] = [];
  // Rien dans les mains : elles sont derrière l'aile. Celui de devant salue.
  for (const shape of forSize(drawAvatar({ ...look, item: 'none', pose: front ? 'wave' : 'relaxed' }).shapes, size * SHOWN)) {
    const width = shape.width === undefined ? undefined : tenth(shape.width * size);
    const d = seen(shape.d, width);
    if (!d) continue;
    const placed: AvatarShape = { ...shape, d, ...(shape.clip ? { clip: put(shape.clip) } : {}), ...(width === undefined ? {} : { width }) };
    shapes.push(placed);
    const [left, up, right, down] = boundsOf(shape.d);
    if (!(left > 90 && right < 150 && up > 62 && down < 138)) outline.push(placed);
  }
  return { shapes, outline };
}

/** Le bord blanc derrière un dessin, comme un autocollant découpé. */
export function stickerEdge(shapes: readonly AvatarShape[], edge: number): AvatarShape[] {
  const solid = shapes.filter(({ clip, opacity = 1 }) => clip === undefined && opacity > 0.9);
  const lines = solid.filter(({ fill, stroke }) => !fill && stroke);
  return [
    { d: solid.filter(({ fill }) => fill).map(({ d }) => d).join(''), fill: PAPER, stroke: PAPER, width: edge * 2 },
    ...lines.map(({ d, width = 1 }): AvatarShape => ({ d, stroke: PAPER, width: width + edge * 2 })),
  ];
}

/** Tout ce qui dépasse au-dessus de l'aile avant ; `under` : un peu plus bas, pour le bord blanc. */
const above = (under: number): string => poly([[-300, -900], [1100, -900], [1100, rim(1100) + under], [REAR[0], REAR[1] + under], [120, 650 + under], [-300, 900]]);

/** Le gang en vol. `looks` : du plus près du nez de l'avion au plus loin ; quatre au plus. */
export function drawFlight(looks: readonly AvatarLook[]): AvatarDrawing {
  const aboard = looks.slice(0, FLIGHT_SEATS);
  const plan = SEATS[aboard.length] ?? { at: [], size: 1 };
  // De l'avant vers l'arrière : celui de derrière, plus près de nous, passe devant.
  const people = aboard.map((look, index) => seated(look, plan.at[index] as number, plan.size, index === 0));
  const [cut, low] = [above(3), above(EDGE)];
  const top = Math.floor(Math.min(NOSE[1], ...people.flatMap(({ shapes }) => shapes.map(({ d }) => boundsOf(d)[1]))) - EDGE);
  return {
    shapes: [
      ...stickerEdge([...BACK, ...FRONT], EDGE),
      ...people.flatMap(({ outline }) => stickerEdge(outline, EDGE)).map((shape) => ({ ...shape, within: low })),
      ...BACK,
      ...people.flatMap(({ shapes }) => shapes).map((shape) => ({ ...shape, within: cut })),
      ...FRONT,
    ],
    view: [LEFT[0] - EDGE, top, NOSE[0] - LEFT[0] + EDGE * 2, TIP[1] + EDGE - top],
  };
}
