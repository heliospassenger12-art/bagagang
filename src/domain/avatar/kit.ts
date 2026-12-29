/**
 * Outils de dessin de l'avatar : points, courbes, couleurs. Aucun composant ici : le dessin est une liste de tracés,
 * affichée par `src/ui/AvatarFigure.tsx` (ou écrite en SVG pour un document).
 */
import { mixHex } from '../postcardPalette';

export interface AvatarShape {
  /** Tracé SVG, en coordonnées absolues du dessin. */
  d: string;
  fill?: string;
  stroke?: string;
  /** Épaisseur du trait. */
  width?: number;
  opacity?: number;
  /** Ne montrer que ce qui est dans ce tracé. */
  clip?: string;
  /** Bout du trait coupé net (rond par défaut). */
  flat?: true;
  /** Une deuxième découpe, commune à des tracés qui se suivent (les passagers de l'avion en papier). */
  within?: string;
}

/** Les tracés qui se suivent et partagent la même découpe (`within`), ensemble : elle n'est posée qu'une fois. */
export function groupsOf(shapes: readonly AvatarShape[]): { within?: string; shapes: AvatarShape[] }[] {
  const groups: { within?: string; shapes: AvatarShape[] }[] = [];
  for (const shape of shapes) {
    const last = groups.at(-1);
    if (last && last.within === shape.within) last.shapes.push(shape);
    else groups.push({ within: shape.within, shapes: [shape] });
  }
  return groups;
}

export type Point = readonly [x: number, y: number, corner?: 1];

const round = (value: number) => Math.round(value * 100) / 100;
const pair = (x: number, y: number) => `${round(x)},${round(y)}`;

/** Tous les contours fermés tournent dans le même sens : deux morceaux qui se recouvrent font une seule forme, sans trou. */
function clockwise(points: readonly Point[]): readonly Point[] {
  const area = points.reduce((sum, point, i) => {
    const next = points[(i + 1) % points.length] as Point;
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0);
  return area < 0 ? [...points].reverse() : points;
}

/** Courbe souple passant par tous les points (`1` en troisième = un angle vif). */
export function blob(path: readonly Point[], closed = true): string {
  const points = closed ? clockwise(path) : path;
  const n = points.length;
  const at = (index: number) => points[closed ? (index + n) % n : Math.min(n - 1, Math.max(0, index))] as Point;
  let d = `M${pair(at(0)[0], at(0)[1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const [before, from, to, after] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const start = from[2] ? [(to[0] - from[0]) / 3, (to[1] - from[1]) / 3] : [(to[0] - before[0]) / 6, (to[1] - before[1]) / 6];
    const end = to[2] ? [(to[0] - from[0]) / 3, (to[1] - from[1]) / 3] : [(after[0] - from[0]) / 6, (after[1] - from[1]) / 6];
    d += `C${pair(from[0] + (start[0] as number), from[1] + (start[1] as number))} ${pair(to[0] - (end[0] as number), to[1] - (end[1] as number))} ${pair(to[0], to[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** Contour symétrique : on ne donne que la moitié droite, de haut en bas. */
export function mirrored(right: readonly Point[]): Point[] {
  const left = [...right].reverse().filter((point) => point[0] !== 0).map((point): Point => [-point[0], point[1], point[2]]);
  return [...right, ...left];
}

/** Déplace des points. */
export const move = (points: readonly Point[], dx: number, dy: number): Point[] => points.map((point): Point => [point[0] + dx, point[1] + dy, point[2]]);

/** Ellipse, en quatre courbes (pas d'arc : les coordonnées restent de simples couples). */
export function ellipse(cx: number, cy: number, rx: number, ry = rx): string {
  const k = 0.5523;
  return `M${pair(cx, cy - ry)}C${pair(cx + rx * k, cy - ry)} ${pair(cx + rx, cy - ry * k)} ${pair(cx + rx, cy)}C${pair(cx + rx, cy + ry * k)} ${pair(cx + rx * k, cy + ry)} ${pair(cx, cy + ry)}C${pair(cx - rx * k, cy + ry)} ${pair(cx - rx, cy + ry * k)} ${pair(cx - rx, cy)}C${pair(cx - rx, cy - ry * k)} ${pair(cx - rx * k, cy - ry)} ${pair(cx, cy - ry)}Z`;
}

/** Rectangle aux coins ronds. */
export function box(x: number, y: number, w: number, h: number, r = 0): string {
  const c = Math.min(r, w / 2, h / 2);
  if (c <= 0) return `M${pair(x, y)}L${pair(x + w, y)}L${pair(x + w, y + h)}L${pair(x, y + h)}Z`;
  return `M${pair(x + c, y)}L${pair(x + w - c, y)}Q${pair(x + w, y)} ${pair(x + w, y + c)}L${pair(x + w, y + h - c)}Q${pair(x + w, y + h)} ${pair(x + w - c, y + h)}L${pair(x + c, y + h)}Q${pair(x, y + h)} ${pair(x, y + h - c)}L${pair(x, y + c)}Q${pair(x, y)} ${pair(x + c, y)}Z`;
}

/** Lignes droites d'un point à l'autre. */
export const poly = (points: readonly Point[], closed = true): string => `M${(closed ? clockwise(points) : points).map((point) => pair(point[0], point[1])).join('L')}${closed ? 'Z' : ''}`;

/** Ronds posés le long d'une ellipse (cheveux bouclés, laine, fleurs), de `from` à `to` en degrés (0 = à droite, 90 = en bas). */
export function curls(cx: number, cy: number, rx: number, ry: number, count: number, radius: number, from = 0, to = 360): string {
  let d = '';
  const steps = to - from >= 360 ? count : count - 1;
  for (let i = 0; i < count; i += 1) {
    const angle = ((from + ((to - from) * i) / Math.max(1, steps)) * Math.PI) / 180;
    // Un rond sur deux est un peu plus gros : le bord n'a pas l'air tracé au compas.
    d += ellipse(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry, radius * (i % 2 ? 1 : 1.16));
  }
  return d;
}

/** Point d'une courbe qui part de `from`, passe par `by` et arrive à `to` (un bras, une jambe pliée). */
export function bend(from: Point, by: Point, to: Point, t: number): Point {
  const cx = 2 * by[0] - (from[0] + to[0]) / 2;
  const cy = 2 * by[1] - (from[1] + to[1]) / 2;
  return [(1 - t) ** 2 * from[0] + 2 * (1 - t) * t * cx + t * t * to[0], (1 - t) ** 2 * from[1] + 2 * (1 - t) * t * cy + t * t * to[1]];
}

/** Un tube autour d'une ligne (bras, manche, jambe), avec sa demi-largeur à chaque point ; bouts coupés net. */
export function tube(line: readonly Point[], radii: readonly number[]): string {
  const left: Point[] = [];
  const right: Point[] = [];
  line.forEach((point, i) => {
    const before = line[Math.max(0, i - 1)] as Point;
    const after = line[Math.min(line.length - 1, i + 1)] as Point;
    const length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    const [nx, ny] = [-(after[1] - before[1]) / length, (after[0] - before[0]) / length];
    const r = radii[Math.min(i, radii.length - 1)] as number;
    const corner = i === 0 || i === line.length - 1 ? 1 : undefined;
    left.push([point[0] + nx * r, point[1] + ny * r, corner]);
    right.push([point[0] - nx * r, point[1] - ny * r, corner]);
  });
  return blob([...left, ...right.reverse()]);
}

/** Transforme chaque couple « x,y » d'un tracé. */
export const mapPath = (d: string, change: (x: number, y: number) => readonly [number, number]): string =>
  d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => pair(...change(Number(x), Number(y))));

/**
 * Garde en mémoire ce qui est déjà calculé pour un tracé : d'une vignette à l'autre, presque tous les morceaux sont les mêmes.
 * La mémoire se vide toute seule quand elle est pleine.
 */
export function remember<T = string>(make: (d: string) => T, most = 600): (d: string) => T {
  const known = new Map<string, T>();
  return (d) => {
    const before = known.get(d);
    if (before !== undefined) return before;
    if (known.size >= most) known.clear();
    const made = make(d);
    known.set(d, made);
    return made;
  };
}

/** Le rectangle qui contient tous les points d'un tracé : gauche, haut, droite, bas. */
export const boundsOf = remember((d): readonly [number, number, number, number] => {
  let [left, up, right, down] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [, px, py] of d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) {
    left = Math.min(left, Number(px));
    right = Math.max(right, Number(px));
    up = Math.min(up, Number(py));
    down = Math.max(down, Number(py));
  }
  return [left, up, right, down];
});

/** Le même tracé, de l'autre côté de l'axe (x → −x), parcouru à l'envers pour garder le sens de rotation. */
export const flip = remember((d) =>
  (d.match(/M[^M]*/g) ?? [])
    .map((part) => {
      const closed = part.endsWith('Z');
      const steps = [...part.matchAll(/([MLQC])([^MLQCZ]*)/g)].map(([, kind, text]) => ({
        kind: kind as string,
        points: [...(text as string).matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map(([, x, y]) => pair(-Number(x), Number(y))),
      }));
      const last = steps.at(-1)?.points.at(-1);
      if (!last) return part;
      let back = `M${last}`;
      for (let i = steps.length - 1; i > 0; i -= 1) {
        const { kind, points } = steps[i] as { kind: string; points: string[] };
        const to = (steps[i - 1] as { points: string[] }).points.at(-1) as string;
        back += `${kind}${[...points.slice(0, -1).reverse(), to].join(' ')}`;
      }
      return closed ? `${back}Z` : back;
    })
    .join(''),
);

/** Une ombre chaude (jamais du gris sale) : la même couleur, plus profonde. */
export const shade = (color: string, amount = 0.18): string => mixHex(color, '#3A1420', amount);
/** L'ombre de la peau : plus chaude sur une peau claire, plus profonde sur une peau foncée (jamais grise ni violette). */
export const skinShade = (skin: string, amount = 0.2): string => mixHex(skin, luma(skin) > 0.52 ? '#B04A26' : '#2A0D0A', amount);
export const light = (color: string, amount = 0.2): string => mixHex(color, '#FFFFFF', amount);

/** Clarté perçue, de 0 (noir) à 1 (blanc). */
export function luma(color: string): number {
  const value = parseInt(color.slice(1), 16);
  return (((value >> 16) & 255) * 0.299 + ((value >> 8) & 255) * 0.587 + (value & 255) * 0.114) / 255;
}

/** Trait de détail lisible sur une couleur : plus clair sur le foncé, plus foncé sur le clair. */
export const detail = (color: string, amount = 0.2): string => (luma(color) < 0.3 ? light(color, amount) : shade(color, amount));
