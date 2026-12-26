/**
 * Petite géométrie des immeubles : contours, rétrécissement, toits.
 *
 * Un contour (`Ring`) est une suite plate `[x0, y0, x1, y1, …]` en mètres autour du pied de
 * l'immeuble (x vers l'est, y vers le sud), sans répéter le premier point. Le contour extérieur a
 * une aire positive, les cours intérieures une aire négative : la normale `(dy, -dx)` d'un côté
 * pointe alors toujours vers l'extérieur du bâtiment.
 */
export type Ring = number[];

/** Double de l'aire signée. */
export function area2(ring: Ring): number {
  let sum = 0;
  const n = ring.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) sum += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
  return sum;
}

export function perimeter(ring: Ring): number {
  let sum = 0;
  const n = ring.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) sum += Math.hypot(ring[i] - ring[j], ring[i + 1] - ring[j + 1]);
  return sum;
}

export function reversed(ring: Ring): Ring {
  const out: Ring = [];
  for (let i = ring.length - 2; i >= 0; i -= 2) out.push(ring[i], ring[i + 1]);
  return out;
}

/** Enlève les points en double et ceux qui sont (presque) sur une ligne droite. */
export function tidy(ring: Ring, tolerance: number): Ring {
  let points = ring;
  for (let pass = 0; pass < 3; pass++) {
    const out: Ring = [];
    const n = points.length;
    for (let i = 0; i < n; i += 2) {
      const px = out.length ? out[out.length - 2] : points[n - 2];
      const py = out.length ? out[out.length - 1] : points[n - 1];
      const x = points[i];
      const y = points[i + 1];
      const qx = points[(i + 2) % n];
      const qy = points[(i + 3) % n];
      const dx = qx - px;
      const dy = qy - py;
      const length = Math.hypot(dx, dy);
      const away = length > 1e-6 ? Math.abs((x - px) * dy - (y - py) * dx) / length : Math.hypot(x - px, y - py);
      const near = Math.hypot(x - px, y - py);
      if (away < tolerance || near < tolerance * 0.5) continue;
      out.push(x, y);
    }
    if (out.length === points.length) return points;
    points = out;
    if (points.length < 6) return points;
  }
  return points;
}

function crosses(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): boolean {
  const side = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (qx - px) * (ry - py) - (qy - py) * (rx - px);
  const d1 = side(cx, cy, dx, dy, ax, ay);
  const d2 = side(cx, cy, dx, dy, bx, by);
  const d3 = side(ax, ay, bx, by, cx, cy);
  const d4 = side(ax, ay, bx, by, dx, dy);
  return d1 > 0 !== d2 > 0 && d3 > 0 !== d4 > 0;
}

/** Vrai si deux côtés d'un même contour, ou de deux contours, se croisent. */
export function tangled(rings: readonly Ring[]): boolean {
  const edges: number[][] = [];
  rings.forEach((ring, r) => {
    const n = ring.length;
    for (let i = 0; i < n; i += 2) edges.push([ring[i], ring[i + 1], ring[(i + 2) % n], ring[(i + 3) % n], r, i / 2, n / 2]);
  });
  for (let i = 0; i < edges.length; i++) {
    const a = edges[i];
    for (let j = i + 1; j < edges.length; j++) {
      const b = edges[j];
      if (a[4] === b[4]) {
        const gap = Math.abs(a[5] - b[5]);
        if (gap <= 1 || gap === a[6] - 1) continue;
      }
      if (crosses(a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3])) return true;
    }
  }
  return false;
}

/**
 * Le même contour, rentré de `distance` mètres (négatif : agrandi). `null` quand le résultat
 * serait impossible (angle trop aigu, côté retourné).
 */
export function inset(ring: Ring, distance: number): Ring | null {
  const n = ring.length;
  const out: Ring = new Array<number>(n);
  for (let i = 0; i < n; i += 2) {
    const px = ring[(i - 2 + n) % n];
    const py = ring[(i - 1 + n) % n];
    const x = ring[i];
    const y = ring[i + 1];
    const qx = ring[(i + 2) % n];
    const qy = ring[(i + 3) % n];
    const l0 = Math.hypot(x - px, y - py);
    const l1 = Math.hypot(qx - x, qy - y);
    if (l0 < 1e-6 || l1 < 1e-6) return null;
    // Normales vers l'intérieur des deux côtés qui se touchent en ce point.
    const ax = -(y - py) / l0;
    const ay = (x - px) / l0;
    const bx = -(qy - y) / l1;
    const by = (qx - x) / l1;
    const facing = 1 + ax * bx + ay * by;
    if (facing < 0.25) return null;
    out[i] = x + ((ax + bx) * distance) / facing;
    out[i + 1] = y + ((ay + by) * distance) / facing;
  }
  for (let i = 0; i < n; i += 2) {
    const k = (i + 2) % n;
    const dx = ring[k] - ring[i];
    const dy = ring[k + 1] - ring[i + 1];
    const ex = out[k] - out[i];
    const ey = out[k + 1] - out[i + 1];
    if (dx * ex + dy * ey < 0.04 * (dx * dx + dy * dy)) return null;
  }
  return out;
}

export function contains(ring: Ring, x: number, y: number): boolean {
  let inside = false;
  const n = ring.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    if (ring[i + 1] > y !== ring[j + 1] > y && x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) inside = !inside;
  }
  return inside;
}

/** Coupe un contour au rectangle donné (Sutherland-Hodgman). Peut renvoyer un contour vide. */
export function clip(ring: Ring, minX: number, minY: number, maxX: number, maxY: number): Ring {
  const cut = (points: Ring, axis: 0 | 1, limit: number, keepAbove: boolean): Ring => {
    const out: Ring = [];
    const n = points.length;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n;
      const a = points[i + axis];
      const b = points[j + axis];
      const inA = keepAbove ? a >= limit : a <= limit;
      const inB = keepAbove ? b >= limit : b <= limit;
      if (inA) out.push(points[i], points[i + 1]);
      if (inA !== inB) {
        const t = (limit - a) / (b - a);
        out.push(axis === 0 ? limit : points[i] + (points[j] - points[i]) * t, axis === 1 ? limit : points[i + 1] + (points[j + 1] - points[i + 1]) * t);
      }
    }
    return out;
  };
  let out = cut(ring, 0, minX, true);
  if (out.length) out = cut(out, 0, maxX, false);
  if (out.length) out = cut(out, 1, minY, true);
  if (out.length) out = cut(out, 1, maxY, false);
  return out;
}

/**
 * À qui est ce bâtiment ? Une tuile voisine le contient peut-être aussi : il ne doit être dessiné
 * qu'une fois. `low` / `high` : son étendue sur un axe ; `size` : taille de la tuile ; `before` /
 * `after` : débord fourni de chaque côté (au-delà, le dessin d'origine est coupé).
 */
export function ownership(low: number, high: number, size: number, before: number, after: number): 'mine' | 'other' | 'cut' {
  const cutLow = low <= -before + 1;
  const cutHigh = high >= size + after - 1;
  if (cutLow && cutHigh) return 'cut';
  if (cutLow) return high <= before ? 'other' : 'cut';
  if (cutHigh) return low >= size - after ? 'other' : 'cut';
  const middle = (low + high) / 2;
  return middle >= 0 && middle < size ? 'mine' : 'other';
}
