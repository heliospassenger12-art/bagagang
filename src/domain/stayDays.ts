/**
 * Ranger les visites par journée : ce qui est proche se fait ensemble, dans un ordre qui évite les allers-retours ; un
 * quartier trop riche pour un jour déborde sur le suivant. Logique PURE, testée dans stayDays.test.ts.
 *
 * On part d'un premier rangement (`draftProgram` : les envies les plus demandées d'abord), puis on déplace ou échange des
 * visites tant que le séjour y gagne. Ce qui compte, en minutes : le trajet de la journée (du logement au logement), la météo,
 * l'équilibre entre les jours, deux visites du même genre, et l'heure d'un café, d'un glacier ou d'un marché.
 */
import { haversineMeters, type GeoPoint } from './itinerary';
import { travelMinutes } from './rides';

const MINUTE = 60_000;
const STEP = 30 * MINUTE;
const GAP = 30 * MINUTE;

export interface DaySpan {
  start: number;
  end: number;
}

export interface StayItem {
  key: string;
  /** 0 : la plus demandée. S'il n'y a pas de place pour tout, ce sont les dernières qui attendent. */
  rank: number;
  point: GeoPoint | null;
  minutes: number;
  outdoor: boolean | null;
  kind: string | null;
  /** Dans quel moment, par ordre de préférence. */
  moments: readonly StayMoment[];
  /** Ouvert à cet instant ? Absent : toujours. */
  open?: (at: number) => boolean;
}
export type StayMoment = 'morning' | 'afternoon' | 'evening';

export interface StayDay {
  /** Matin, après-midi, soirée (instants). */
  windows: Readonly<Record<StayMoment, DaySpan>>;
  /** Ce qui ne bouge pas (battement compris). */
  busy: readonly DaySpan[];
  notBefore: number | null;
  notAfter: number | null;
  /** Déjà prévu et placé sur la carte : on arrive à `from`, on repart de `to`. */
  anchors: readonly { start: number; from: GeoPoint; to: GeoPoint }[];
  /** D'où l'on part le matin et où l'on rentre le soir. */
  base: GeoPoint | null;
  /** 0 (tempête) à 3 (grand soleil). */
  weather: number;
}

export interface PlacedItem<T extends StayItem> {
  item: T;
  start: number;
}

/** Une visite dans une autre ville que celle du jour (road trip) : à faire un autre jour. */
export function outOfReach(bases: readonly (GeoPoint | null)[], day: number, point: GeoPoint | null): boolean {
  const base = bases[day];
  if (!base || !point) return false;
  const far = haversineMeters(base, point);
  return far > 40_000 && bases.some((other) => other !== null && haversineMeters(other, point) < far - 30_000);
}

/** Les jours où l'on est assez près d'un lieu pour y aller. `arriving` : ce matin-là, on est encore dans une autre ville. */
export function daysNear(bases: readonly (GeoPoint | null)[], point: GeoPoint): { day: number; arriving: boolean }[] {
  return bases.flatMap((_, day) => (outOfReach(bases, day, point) ? [] : [{ day, arriving: day > 0 && outOfReach(bases, day - 1, point) }]));
}

/** Pose les visites d'une journée dans cet ordre ; `null` si elles n'y tiennent pas. */
function schedule<T extends StayItem>(day: StayDay, order: readonly T[]): PlacedItem<T>[] | null {
  const out: PlacedItem<T>[] = [];
  let free = day.notBefore ?? -Infinity;
  let last: GeoPoint | null = null;
  for (const item of order) {
    const length = item.minutes * MINUTE;
    // Le temps d'y aller, au moins une demi-heure.
    const gap = last && item.point ? Math.max(GAP, Math.min(4, Math.ceil(travelMinutes(last, item.point) / 30)) * STEP) : GAP;
    const from = out.length > 0 ? free + gap : free;
    let start: number | null = null;
    for (const moment of item.moments) {
      const range = day.windows[moment];
      for (let at = range.start; at + length <= range.end && start === null; at += STEP) {
        if (at < from || (day.notAfter !== null && at + length > day.notAfter)) continue;
        if (item.open && !item.open(at)) continue;
        if (!day.busy.some((span) => at < span.end && span.start < at + length)) start = at;
      }
      if (start !== null) break;
    }
    if (start === null) return null;
    out.push({ item, start });
    free = start + length;
    last = item.point ?? last;
  }
  return out;
}

/** Heure de la journée d'un début, en heures depuis 9 h 30 (le début du matin). */
const hoursIn = (day: StayDay, at: number) => (at - day.windows.morning.start) / (60 * MINUTE);

/** Un café juste avant le déjeuner, une glace le matin, un marché l'après-midi : possible, mais bizarre. */
function oddHour(day: StayDay, { item, start }: PlacedItem<StayItem>): number {
  const hour = 9.5 + hoursIn(day, start);
  if (item.kind === 'cafe') return hour >= 11 && hour < 15 ? 25 : 0;
  if (item.kind === 'gelateria') return hour < 14 ? 20 : 0;
  if (item.kind === 'market') return hour >= 13 ? 20 : 0;
  return 0;
}

/** Au-delà de deux visites de deux heures, la journée se charge : on préfère partager avec un autre jour. */
const FULL_DAY = 2;

function dayCost(day: StayDay, placed: readonly PlacedItem<StayItem>[]): number {
  let cost = 0;
  const stops = [
    ...day.anchors,
    ...placed.flatMap(({ item, start }) => (item.point ? [{ start, from: item.point, to: item.point }] : [])),
  ].sort((a, b) => a.start - b.start);
  if (stops.length > 0) {
    let at = day.base;
    for (const stop of stops) {
      // Le premier et le dernier trajet comptent moins : l'heure en est libre.
      if (at) cost += travelMinutes(at, stop.from) * (at === day.base ? 0.5 : 1);
      at = stop.to;
    }
    if (at && day.base) cost += travelMinutes(at, day.base) * 0.5;
  }
  let load = 0;
  const kinds = new Map<string, number>();
  for (const one of placed) {
    const { item } = one;
    load += Math.max(0.5, item.minutes / 120);
    if (item.outdoor === true) cost += (3 - day.weather) * 20;
    if (item.outdoor === false) cost += day.weather * 7;
    cost += oddHour(day, one);
    if (item.kind) {
      const again = kinds.get(item.kind) ?? 0;
      cost += again * 8;
      kinds.set(item.kind, again + 1);
    }
  }
  const over = Math.max(0, load - FULL_DAY);
  return cost + 20 * over + 6 * over * over;
}

/** Essais au plus : une poignée de millisecondes même pour un long séjour. */
const MAX_TRIES = 30_000;

/**
 * Le meilleur rangement trouvé en partant de `first` (les visites de chaque jour, dans l'ordre). Chaque visite de `first`
 * qui ne tient nulle part ressort dans `left`, avec celles de `waiting` (déjà sans place) qui n'en trouvent toujours pas.
 */
export function arrangeStay<T extends StayItem>(days: readonly StayDay[], first: readonly (readonly T[])[], waiting: readonly T[] = []): { days: PlacedItem<T>[][]; left: T[] } {
  const bases = days.map((day) => day.base);
  let tries = 0;
  const known = new Map<string, { placed: PlacedItem<T>[]; cost: number } | null>();
  const look = (index: number, order: readonly T[]) => {
    const key = `${index}|${order.map((item) => item.key).join('|')}`;
    const seen = known.get(key);
    if (seen !== undefined) return seen;
    tries += 1;
    const allowed = order.every((item) => !outOfReach(bases, index, item.point));
    const placed = allowed ? schedule(days[index], order) : null;
    const answer = placed && { placed, cost: dayCost(days[index], placed) };
    known.set(key, answer);
    return answer;
  };
  const costOf = (index: number, order: readonly T[]) => look(index, order)?.cost ?? Infinity;

  /** Met une visite à la meilleure place de tout le séjour. */
  const insert = (orders: T[][], item: T): boolean => {
    let best: { day: number; order: T[]; extra: number } | null = null;
    orders.forEach((order, day) => {
      const now = costOf(day, order);
      for (let at = 0; at <= order.length; at += 1) {
        const next = [...order.slice(0, at), item, ...order.slice(at)];
        const extra = costOf(day, next) - now;
        if (extra < (best?.extra ?? Infinity)) best = { day, order: next, extra };
      }
    });
    if (!best) return false;
    orders[(best as { day: number }).day] = (best as { order: T[] }).order;
    return true;
  };

  const improve = (orders: T[][]) => {
    for (let better = true; better && tries < MAX_TRIES; ) {
      better = false;
      // Déplacer une visite, le même jour ou un autre.
      for (let a = 0; a < orders.length; a += 1) {
        for (let i = 0; i < orders[a].length; i += 1) {
          const item = orders[a][i];
          const without = orders[a].filter((one) => one !== item);
          let best = { gain: 0.5, day: -1, order: [] as T[] };
          for (let b = 0; b < orders.length; b += 1) {
            const base = b === a ? without : orders[b];
            const before = b === a ? costOf(a, orders[a]) : costOf(a, orders[a]) + costOf(b, orders[b]);
            const rest = b === a ? 0 : costOf(a, without);
            for (let at = 0; at <= base.length; at += 1) {
              const next = [...base.slice(0, at), item, ...base.slice(at)];
              const gain = before - rest - costOf(b, next);
              if (gain > best.gain) best = { gain, day: b, order: next };
            }
          }
          if (best.day < 0) continue;
          if (best.day !== a) orders[a] = without;
          orders[best.day] = best.order;
          better = true;
        }
      }
      // Échanger deux visites de deux jours.
      for (let a = 0; a < orders.length; a += 1) {
        for (let b = a + 1; b < orders.length; b += 1) {
          for (let i = 0; i < orders[a].length; i += 1) {
            for (let j = 0; j < orders[b].length; j += 1) {
              const one = orders[a].map((item, at) => (at === i ? orders[b][j] : item));
              const two = orders[b].map((item, at) => (at === j ? orders[a][i] : item));
              if (costOf(a, orders[a]) + costOf(b, orders[b]) - costOf(a, one) - costOf(b, two) <= 0.5) continue;
              orders[a] = one;
              orders[b] = two;
              better = true;
            }
          }
        }
      }
    }
    return orders;
  };

  const settle = (start: readonly (readonly T[])[]) => {
    const out: T[] = [...waiting];
    const orders = start.map((order, day) => {
      let kept = [...order];
      while (kept.length > 0 && look(day, kept) === null) {
        const last = kept.reduce((worst, item) => (item.rank > worst.rank ? item : worst));
        kept = kept.filter((item) => item !== last);
        out.push(last);
      }
      return kept;
    });
    const left = out.sort((a, b) => a.rank - b.rank).filter((item) => !insert(orders, item));
    improve(orders);
    const still = left.filter((item) => !insert(orders, item));
    // À trajet égal, la plus demandée d'abord.
    orders.forEach((order, day) => {
      const ranked = [...order].sort((x, y) => x.rank - y.rank);
      if (costOf(day, ranked) <= costOf(day, order) + 0.01) orders[day] = ranked;
    });
    return { orders, left: still, cost: orders.reduce((sum, order, day) => sum + costOf(day, order), 0) };
  };

  // À nombre égal, mieux vaut laisser de côté les moins demandées.
  const missed = (left: readonly T[]) => Math.min(...left.map((item) => item.rank), Number.MAX_SAFE_INTEGER);
  // Deux départs : le premier rangement, et un tour des quartiers de proche en proche. On garde le meilleur.
  const all = first.flat();
  const starts = [settle(first)];
  if (all.filter((item) => item.point).length >= 3 && days.length > 1) starts.push(settle(byNeighbourhood(days, all)));
  const best = starts.sort((a, b) => a.left.length - b.left.length || missed(b.left) - missed(a.left) || a.cost - b.cost)[0];
  return { days: best.orders.map((order, day) => look(day, order)?.placed ?? []), left: best.left };
}

/** Fait le tour des lieux de proche en proche, et coupe ce tour en journées de même longueur. */
function byNeighbourhood<T extends StayItem>(days: readonly StayDay[], items: readonly T[]): T[][] {
  const placed = items.filter((item) => item.point);
  const base = days.find((day) => day.base)?.base ?? placed[0].point;
  const rest = [...placed];
  const tour: T[] = [];
  // On commence par le plus loin : ses voisins le suivent, au lieu de finir seuls.
  let at = base as GeoPoint;
  let farthest = true;
  while (rest.length > 0) {
    const far = (item: T) => haversineMeters(at, item.point as GeoPoint) * (farthest ? -1 : 1);
    const next = rest.reduce((best, item) => (far(item) < far(best) ? item : best));
    farthest = false;
    rest.splice(rest.indexOf(next), 1);
    tour.push(next);
    at = next.point as GeoPoint;
  }
  tour.push(...items.filter((item) => !item.point));
  const share = tour.reduce((sum, item) => sum + item.minutes, 0) / days.length;
  const out: T[][] = days.map(() => []);
  let spent = 0;
  for (const item of tour) {
    out[Math.min(days.length - 1, Math.floor((spent + item.minutes / 2) / share))].push(item);
    spent += item.minutes;
  }
  return out;
}
