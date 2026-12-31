/** Un chemin daté : où est le voyageur à chaque instant. Il attend au premier point, et s'arrête au dernier. */
export type TrackPoint = readonly [lon: number, lat: number, metres: number, at: number];

const RAD = Math.PI / 180;
const EARTH_RADIUS = 6371008.8;

export interface Place {
  lon: number;
  lat: number;
  /** Hauteur au-dessus du sol. */
  metres: number;
}

/** Distance entre deux points, en mètres. */
export function distanceBetween(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const dLat = (b.lat - a.lat) * RAD;
  const dLon = (b.lon - a.lon) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Direction pour aller de `a` à `b`, en degrés (0 = nord). */
export function headingBetween(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const dLon = (b.lon - a.lon) * RAD;
  const y = Math.sin(dLon) * Math.cos(b.lat * RAD);
  const x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(dLon);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

export class Track {
  readonly points: readonly Place[];
  private readonly times: readonly number[];
  /** Distance parcourue à chaque point. */
  private readonly far: readonly number[];
  /** Hauteur la plus grande du chemin. */
  readonly top: number;

  constructor(points: readonly TrackPoint[]) {
    let before: number | null = null;
    this.points = points.map(([lon, lat, metres]) => {
      // De l'autre côté du Pacifique, la longitude continue au lieu de sauter de 180 à −180.
      const near: number = before === null ? lon : lon + 360 * Math.round((before - lon) / 360);
      before = near;
      return { lon: near, lat, metres };
    });
    this.times = points.map((point) => point[3]);
    const far = [0];
    for (let i = 1; i < this.points.length; i++) far.push(far[i - 1] + distanceBetween(this.points[i - 1], this.points[i]));
    this.far = far;
    this.top = Math.max(0, ...this.points.map((point) => point.metres));
  }

  get length(): number {
    return this.far[this.far.length - 1] ?? 0;
  }

  get start(): number {
    return this.times[0] ?? 0;
  }

  get end(): number {
    return this.times[this.times.length - 1] ?? 0;
  }

  /** Distance parcourue à cet instant. */
  distanceAt(ms: number): number {
    const { times, far } = this;
    if (!times.length || ms <= times[0]) return 0;
    if (ms >= times[times.length - 1]) return this.length;
    const i = indexIn(times, ms);
    const gap = times[i + 1] - times[i];
    return far[i] + (far[i + 1] - far[i]) * (gap > 0 ? (ms - times[i]) / gap : 1);
  }

  /** Il avance à cet instant (faux avant le départ, à un arrêt et à l'arrivée). */
  movingAt(ms: number): boolean {
    return this.distanceAt(ms + 1000) - this.distanceAt(ms - 1000) > 0.5;
  }

  /** Où l'on est après cette distance ; au-delà des deux bouts, on prolonge tout droit (l'arrière d'un car à la gare). */
  placeAt(distance: number): Place {
    const { points, far } = this;
    const last = points.length - 1;
    if (last < 1) return points[0] ?? { lon: 0, lat: 0, metres: 0 };
    const i = Math.max(0, Math.min(last - 1, indexIn(far, distance)));
    const gap = far[i + 1] - far[i];
    const t = gap > 0 ? (distance - far[i]) / gap : 0;
    const a = points[i];
    const b = points[i + 1];
    const inside = Math.max(0, Math.min(1, t));
    return { lon: a.lon + (b.lon - a.lon) * t, lat: a.lat + (b.lat - a.lat) * t, metres: a.metres + (b.metres - a.metres) * inside };
  }

  /** L'endroit du chemin le plus proche de ce point : à quelle distance du départ, et à combien de mètres il en est. */
  nearest(spot: { lon: number; lat: number }): { distance: number; away: number } {
    const { points, far } = this;
    const flat = Math.cos(spot.lat * RAD);
    const best = { distance: 0, away: points.length ? distanceBetween(points[0], spot) : Infinity };
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      const lon = spot.lon + 360 * Math.round((a.lon - spot.lon) / 360);
      const [x, y] = [(b.lon - a.lon) * flat, b.lat - a.lat];
      const long = x * x + y * y;
      const t = long > 0 ? Math.max(0, Math.min(1, ((lon - a.lon) * flat * x + (spot.lat - a.lat) * y) / long)) : 0;
      const away = distanceBetween({ lon: a.lon + (b.lon - a.lon) * t, lat: a.lat + (b.lat - a.lat) * t }, { lon, lat: spot.lat });
      if (away < best.away) {
        best.away = away;
        best.distance = far[i - 1] + (far[i] - far[i - 1]) * t;
      }
    }
    return best;
  }

  /** Direction du chemin autour de cette distance, lue sur `span` mètres. */
  headingAt(distance: number, span: number): number {
    const half = Math.max(1, Math.min(span / 2, this.length / 2 || 1));
    const middle = Math.max(half, Math.min(Math.max(half, this.length - half), distance));
    return headingBetween(this.placeAt(middle - half), this.placeAt(middle + half));
  }
}

/** Dernier rang dont la valeur ne dépasse pas `value`. */
function indexIn(list: readonly number[], value: number): number {
  let low = 0;
  let high = list.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (list[middle] <= value) low = middle;
    else high = middle - 1;
  }
  return low;
}
