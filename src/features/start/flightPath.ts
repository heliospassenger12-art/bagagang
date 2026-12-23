/**
 * Le trajet de l'avion en papier sur l'écran des premiers choix : une courbe qui passe par chaque scène, puis se pose à
 * côté du lien du tutoriel. Calcul pur (testé) : l'écran n'a plus qu'à lire la position d'un instant donné.
 */
export interface Point {
  x: number;
  y: number;
}

export interface Flight {
  xs: number[];
  ys: number[];
  /** Direction en degrés (0 = vers la droite), continue d'un point à l'autre : jamais de demi-tour brusque. */
  headings: number[];
  /** Part du trajet (0 à 1) où l'avion passe par chaque point demandé. */
  stops: number[];
}

const PER_LEG = 24;

function spline(a: number, b: number, c: number, d: number, t: number): number {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

/** Courbe douce (Catmull-Rom) par tous les points, redécoupée en pas égaux : l'avion garde une vitesse régulière. */
export function planFlight(points: readonly Point[], samples = 96): Flight {
  const at = (index: number) => points[Math.max(0, Math.min(points.length - 1, index))] as Point;
  const raw: Point[] = [];
  const marks: number[] = [];
  for (let leg = 0; leg < points.length - 1; leg += 1) {
    marks.push(raw.length);
    for (let step = 0; step < PER_LEG; step += 1) {
      const t = step / PER_LEG;
      raw.push({
        x: spline(at(leg - 1).x, at(leg).x, at(leg + 1).x, at(leg + 2).x, t),
        y: spline(at(leg - 1).y, at(leg).y, at(leg + 1).y, at(leg + 2).y, t),
      });
    }
  }
  marks.push(raw.length);
  raw.push(at(points.length - 1));
  const lengths = [0];
  for (let i = 1; i < raw.length; i += 1) {
    const a = raw[i - 1] as Point;
    const b = raw[i] as Point;
    lengths.push((lengths[i - 1] as number) + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = lengths[lengths.length - 1] || 1;
  const xs: number[] = [];
  const ys: number[] = [];
  let cursor = 0;
  for (let i = 0; i <= samples; i += 1) {
    const target = (total * i) / samples;
    while (cursor < raw.length - 2 && (lengths[cursor + 1] as number) < target) cursor += 1;
    const from = lengths[cursor] as number;
    const span = (lengths[cursor + 1] as number) - from || 1;
    const k = Math.min(1, Math.max(0, (target - from) / span));
    const a = raw[cursor] as Point;
    const b = raw[cursor + 1] as Point;
    xs.push(a.x + (b.x - a.x) * k);
    ys.push(a.y + (b.y - a.y) * k);
  }
  const headings: number[] = [];
  for (let i = 0; i <= samples; i += 1) {
    const a = Math.max(0, i - 1);
    const b = Math.min(samples, i + 1);
    let angle = (Math.atan2((ys[b] as number) - (ys[a] as number), (xs[b] as number) - (xs[a] as number)) * 180) / Math.PI;
    const before = headings[i - 1];
    if (before !== undefined) {
      while (angle - before > 180) angle -= 360;
      while (angle - before < -180) angle += 360;
    }
    headings.push(angle);
  }
  return { xs, ys, headings, stops: marks.map((mark) => (lengths[mark] as number) / total) };
}

/** Avancée de l'avion : il s'élance, file, puis ralentit pour se poser. */
export function flightEase(t: number): number {
  'worklet';
  const p = Math.min(1, Math.max(0, t));
  return p < 0.4 ? 1.25 * p * p + 0.45 * p : 1 - 0.62 * Math.pow((1 - p) / 0.6, 1.7583);
}

/** Moment (0 à 1) où l'avion a parcouru `part` du trajet : c'est là que la scène se réveille. */
export function timeAt(part: number): number {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i += 1) {
    const middle = (low + high) / 2;
    if (flightEase(middle) < part) low = middle;
    else high = middle;
  }
  return high;
}

/** Fil pointillé : le même trajet, en tracé SVG. */
export function flightThread(flight: Flight): string {
  return flight.xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(flight.ys[i] as number).toFixed(1)}`).join(' ');
}
