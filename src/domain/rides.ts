/**
 * Aller d'un endroit à un autre dans une ville : à pied, ou avec quelle ligne (« Métro 1 », « Bus 68 »), où monter, où
 * descendre. Logique PURE, testée dans rides.test.ts.
 *
 * Les lignes et leurs arrêts, dans l'ordre, viennent d'OpenStreetMap (préparés par `scripts/stay/trajets.mjs`, sinon
 * demandés autour des seuls endroits du séjour). Ni horaires ni prix : on ne dit JAMAIS à quelle heure passe un bus.
 * Les durées calculées ici servent à trier ; seule la marche est montrée, avec « ≈ ».
 */
import { accessOf, decodeAccess, encodeAccess, type Access } from './access';
import { haversineMeters, isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import type { LiveKind } from './liveTransit';
import { walkingMinutes } from './transport';

export interface RideStop extends GeoPoint {
  name: string;
  /** Accès en fauteuil roulant, tel qu'OpenStreetMap l'écrit. Absent : on ne sait pas. */
  wheelchair?: Access;
}

/** Une ligne dans UN sens : ses arrêts dans l'ordre (places dans `RideNetwork.stops`). */
export interface RideLine {
  kind: LiveKind;
  /** « 1 », « T3a », « 68 ». */
  name: string;
  color: string | null;
  to: string;
  stops: readonly number[];
}

export interface RideNetwork {
  stops: readonly RideStop[];
  lines: readonly RideLine[];
}

/** Un bout de trajet dans un véhicule. */
export interface RideLeg {
  line: RideLine;
  from: RideStop;
  to: RideStop;
  /** Nombre d'arrêts jusqu'à la descente. */
  count: number;
}

export type RideOption =
  | { kind: 'walk'; minutes: number }
  /** `before`, `after` : marche jusqu'à l'arrêt, puis jusqu'au lieu. `legs` : un véhicule, ou deux avec un changement. */
  | { kind: 'transit'; legs: readonly RideLeg[]; before: number; after: number; score: number }
  /** Trop loin à pied, et aucune ligne connue. */
  | { kind: 'car' };

/** Seulement la marche : tant que les lignes ne sont pas lues, on ne dit pas qu'il n'y en a pas. */
export function walkOnly(from: GeoPoint, to: GeoPoint): RideOption[] {
  const minutes = walkingMinutes(haversineMeters(from, to));
  return minutes <= WALK_MAX_MIN ? [{ kind: 'walk', minutes }] : [];
}

const KINDS: readonly LiveKind[] = ['metro', 'tram', 'train', 'funicular', 'cable', 'bus', 'boat'];
const KIND_OF: Record<string, LiveKind> = { subway: 'metro', light_rail: 'tram', monorail: 'metro', tram: 'tram', funicular: 'funicular', trolleybus: 'bus', bus: 'bus', ferry: 'boat' };
const ROUTES = Object.keys(KIND_OF).join('|');

/** Vitesse moyenne (mètres par minute) et attente moyenne : pour comparer deux façons d'y aller, jamais montrées. */
const SPEED: Record<LiveKind, number> = { metro: 480, tram: 290, train: 700, funicular: 200, cable: 250, bus: 250, boat: 220 };
const WAIT: Record<LiveKind, number> = { metro: 3, tram: 5, train: 8, funicular: 6, cable: 6, bus: 8, boat: 14 };
const CHANGE = 4;
/** Marche au plus jusqu'à un arrêt, à vol d'oiseau. */
const REACH_M: Record<LiveKind, number> = { metro: 900, tram: 700, train: 900, funicular: 600, cable: 700, bus: 550, boat: 700 };
const MAX_REACH = Math.max(...Object.values(REACH_M));
const CHANGE_M = 220;
/** Au-delà, on ne propose plus la marche. */
const WALK_MAX_MIN = 45;
/** En dessous, marcher suffit : un bus n'y ferait rien gagner. */
const WALK_ENOUGH_MIN = 12;
/** On propose encore une ligne un peu plus lente que la marche : jambes fatiguées, pluie, poussette. */
const SLOWER_MIN = 6;
export const MAX_TRANSIT_OPTIONS = 3;

/** Minutes estimées entre deux points, tous moyens confondus : pour ranger les journées, jamais montrées. */
export function travelMinutes(from: GeoPoint, to: GeoPoint): number {
  const meters = haversineMeters(from, to);
  const km = meters / 1000;
  const ride = km <= 15 ? 12 + km * 3.75 : 68 + (km - 15) * 1.3;
  return Math.min((meters * 1.25) / 80, ride);
}

// ---------------------------------------------------------------------------
// Lire un réseau
// ---------------------------------------------------------------------------

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const hex = (value: unknown) => {
  const raw = text(value, 9);
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(raw);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toUpperCase();
  return /^#[0-9a-f]{6}$/i.test(raw) ? raw.toUpperCase() : null;
};

/** Le fichier d'une ville : arrêts `[nom, lat, lon, accès]` (« A », « P », « N », `access.ts` ; absent : on ne sait pas) et lignes `[genre, numéro, couleur, direction, arrêts]`. */
export function packRides(network: RideNetwork): unknown {
  return {
    version: 1,
    stops: network.stops.map((stop) => [stop.name, Math.round(stop.latitude * 1e5), Math.round(stop.longitude * 1e5), ...(stop.wheelchair ? [encodeAccess({ wheelchair: stop.wheelchair })] : [])]),
    lines: network.lines.map((line) => [KINDS.indexOf(line.kind), line.name, line.color ?? '', line.to, line.stops]),
  };
}

const stopAccess = (code: string): Pick<RideStop, 'wheelchair'> => {
  const { wheelchair } = decodeAccess(code);
  return wheelchair ? { wheelchair } : {};
};

/** Relit ce fichier ; `null` s'il n'a pas la forme prévue. Une ligne abîmée est laissée de côté. */
export function readRides(file: unknown): RideNetwork | null {
  const raw = file as { version?: unknown; stops?: unknown; lines?: unknown } | null;
  if (!raw || raw.version !== 1 || !Array.isArray(raw.stops) || !Array.isArray(raw.lines)) return null;
  const stops: RideStop[] = [];
  for (const row of raw.stops as unknown[]) {
    if (!Array.isArray(row)) return null;
    const stop = { name: text(row[0], 60), latitude: Number(row[1]) / 1e5, longitude: Number(row[2]) / 1e5, ...stopAccess(text(row[3], 2)) };
    if (!isValidLatitude(stop.latitude) || !isValidLongitude(stop.longitude)) return null;
    stops.push(stop);
  }
  const lines: RideLine[] = [];
  for (const row of raw.lines as unknown[]) {
    if (!Array.isArray(row) || !Array.isArray(row[4])) continue;
    const kind = KINDS[row[0] as number];
    const calls = row[4] as unknown[];
    if (!kind || calls.length < 2 || !calls.every((at) => Number.isInteger(at) && (at as number) >= 0 && (at as number) < stops.length)) continue;
    lines.push({ kind, name: text(row[1], 12), color: hex(row[2]), to: text(row[3], 60), stops: calls as number[] });
  }
  return { stops, lines };
}

/** Deux réseaux en un ; une ligne présente dans les deux n'est écrite qu'une fois. */
export function mergeRides(a: RideNetwork, b: RideNetwork): RideNetwork {
  const shift = a.stops.length;
  const stops = [...a.stops, ...b.stops];
  return withUsedStops({ stops, lines: withoutParts([...a.lines, ...b.lines.map((line) => ({ ...line, stops: line.stops.map((at) => at + shift) }))], stops) });
}

// ---------------------------------------------------------------------------
// OpenStreetMap
// ---------------------------------------------------------------------------

/** Toutes les lignes d'une ville (préparées d'avance, jamais demandées par l'app). */
export function cityRidesQuery(center: GeoPoint, radiusKm: number): string {
  const around = `(around:${Math.round(radiusKm * 1000)},${center.latitude.toFixed(3)},${center.longitude.toFixed(3)})`;
  return `[out:json][timeout:180];node["public_transport"]${around}->.a;node["highway"="bus_stop"]${around}->.b;(.a;.b;)->.s;rel(bn.s)["type"="route"]["route"~"^(${ROUTES})$"]->.r;.r out body;node(r.r);out body;`;
}

/** Endroits demandés au plus à la fois. */
export const MAX_RIDE_POINTS = 30;

/** Un endroit public part arrondi à ~100 m ; un logement (`home`) à ~1 km, avec un cercle plus large. */
export interface RidePoint extends GeoPoint {
  home?: boolean;
}

export const roundRidePoint = ({ latitude, longitude, home }: RidePoint) => `${latitude.toFixed(home ? 2 : 3)},${longitude.toFixed(home ? 2 : 3)}`;

/** Seulement les lignes qui passent près des endroits du séjour. */
export function spotRidesQuery(points: readonly RidePoint[]): string {
  const circles = [...new Set(points.slice(0, MAX_RIDE_POINTS).map((point) => `(around:${point.home ? 1200 : 650},${roundRidePoint(point)})`))].sort();
  const nodes = circles.map((circle) => `node["public_transport"]${circle};node["highway"="bus_stop"]${circle};`).join('');
  return `[out:json][timeout:25];(${nodes})->.s;rel(bn.s)["type"="route"]["route"~"^(${ROUTES})$"]->.r;.r out body 400;node(r.r);out body;`;
}

/** Cars de nuit, scolaires, à la demande ou d'un pays à l'autre : on ne les prend pas pour aller au musée. */
function everyday(tags: Record<string, unknown>): boolean {
  const said = (key: string) => String(tags[key] ?? '').toLowerCase();
  if (said('by_night') === 'only' || said('school') === 'yes' || said('school_bus') === 'yes' || said('hail_and_ride') === 'only') return false;
  if (/school|night|long_distance|on_demand|tourism/.test(`${said('service')} ${said('bus')}`)) return false;
  if (said('tourism') || /^(yes|only)$/.test(said('on_demand'))) return false;
  return !/flixbus|blablacar|eurolines|scolaire|noctilien|night bus|sightseeing/.test(`${said('network')} ${said('operator')} ${said('name')}`);
}

/** Lit la réponse : une ligne par sens. Sans numéro, sans arrêts placés, disparue ou en travaux : laissée de côté. */
export function ridesFromOverpass(json: unknown): RideNetwork {
  const elements = (json as { elements?: unknown } | null)?.elements;
  if (!Array.isArray(elements)) return { stops: [], lines: [] };
  const nodes = new Map<number, RideStop>();
  for (const element of elements) {
    const node = element as { type?: unknown; id?: unknown; lat?: unknown; lon?: unknown; tags?: Record<string, unknown> } | null;
    if (node?.type !== 'node' || typeof node.id !== 'number' || !isValidLatitude(node.lat as number) || !isValidLongitude(node.lon as number)) continue;
    const name = text(node.tags?.name, 60);
    const { wheelchair } = accessOf({ wheelchair: text(node.tags?.wheelchair, 12) });
    if (name) nodes.set(node.id, { name, latitude: node.lat as number, longitude: node.lon as number, ...(wheelchair ? { wheelchair } : {}) });
  }
  const places = new Map<number, number>();
  const stops: RideStop[] = [];
  const place = (id: number) => {
    const known = places.get(id);
    if (known !== undefined) return known;
    places.set(id, stops.length);
    stops.push(nodes.get(id) as RideStop);
    return stops.length - 1;
  };
  const seen = new Set<string>();
  const lines: RideLine[] = [];
  for (const element of elements) {
    const relation = element as { type?: unknown; tags?: Record<string, unknown>; members?: unknown } | null;
    const tags = relation?.tags;
    const kind = KIND_OF[String(tags?.route)];
    if (relation?.type !== 'relation' || !tags || !kind || !Array.isArray(relation.members) || !everyday(tags)) continue;
    const members = relation.members as { type?: unknown; ref?: unknown; role?: unknown }[];
    const calls = (role: RegExp) => members.filter((one) => one?.type === 'node' && nodes.has(one.ref as number) && role.test(String(one.role ?? ''))).map((one) => one.ref as number);
    const onRoad = calls(/^stop/);
    const onPlatform = calls(/^platform/);
    // Certaines lignes n'ont que quelques arrêts sur la chaussée : on garde la liste la plus complète.
    const ids = (onRoad.length >= onPlatform.length ? onRoad : onPlatform).filter((id, i, all) => i === 0 || nodes.get(id)?.name !== nodes.get(all[i - 1])?.name);
    const name = text(tags.ref, 12) || (kind === 'bus' ? '' : text(tags.name, 40));
    if (ids.length < 2 || !name) continue;
    const key = `${kind}|${name}|${ids.join(',')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push({ kind, name, color: hex(tags.colour), to: text(tags.to, 60) || (nodes.get(ids[ids.length - 1]) as RideStop).name, stops: ids.map(place) });
  }
  return { stops, lines: withoutParts(lines, stops) };
}

/** Une ligne est souvent écrite plusieurs fois (services partiels) : un parcours contenu dans un autre n'apprend rien. */
function withoutParts(lines: readonly RideLine[], stops: readonly RideStop[]): RideLine[] {
  const path = (line: RideLine) => `|${line.stops.map((at) => stops[at].name).join('|')}|`;
  const kept = new Map<string, string[]>();
  return [...lines].sort((a, b) => b.stops.length - a.stops.length).filter((line) => {
    const key = `${line.kind} ${line.name}`;
    const longer = kept.get(key) ?? [];
    if (longer.some((one) => one.includes(path(line)))) return false;
    kept.set(key, [...longer, path(line)]);
    return true;
  });
}

/** Ce qui sert à ces endroits : les lignes qui passent à côté, écrites une seule fois. C'est ce que l'on garde sur le téléphone. */
export function ridesNear(network: RideNetwork, points: readonly GeoPoint[]): RideNetwork {
  const close = network.stops.map((stop) => points.some((point) => haversineMeters(point, stop) <= MAX_REACH));
  return withUsedStops({ stops: network.stops, lines: withoutParts(network.lines.filter((line) => line.stops.some((at) => close[at])), network.stops) });
}

function withUsedStops({ stops, lines }: RideNetwork): RideNetwork {
  const places = new Map([...new Set(lines.flatMap((line) => line.stops))].map((at, index) => [at, index]));
  return { stops: [...places.keys()].map((at) => stops[at]), lines: lines.map((line) => ({ ...line, stops: line.stops.map((at) => places.get(at) as number) })) };
}

/** Seulement ce qui est à moins de `km` du centre : une ligne de car n'a pas à traîner ses arrêts de l'autre bout du département. */
export function trimRides(network: RideNetwork, center: GeoPoint, km: number): RideNetwork {
  const close = network.stops.map((stop) => haversineMeters(center, stop) <= km * 1000);
  const lines = network.lines.map((line) => ({ ...line, stops: line.stops.filter((at) => close[at]) })).filter((line) => line.stops.length > 1);
  return withUsedStops({ stops: network.stops, lines: withoutParts(lines, network.stops) });
}

// ---------------------------------------------------------------------------
// Chercher
// ---------------------------------------------------------------------------

/** Les arrêts rangés par petits carrés, pour retrouver vite ceux d'à côté. */
class Nearby {
  private readonly cells = new Map<string, number[]>();
  constructor(private readonly stops: readonly RideStop[], used: Iterable<number>) {
    for (const at of new Set(used)) {
      const key = this.key(Math.floor(stops[at].latitude / STEP), Math.floor(stops[at].longitude / STEP));
      const cell = this.cells.get(key);
      if (cell) cell.push(at);
      else this.cells.set(key, [at]);
    }
  }
  private key(a: number, b: number) {
    return `${a}:${b}`;
  }
  /** `[arrêt, mètres]` autour d'un point. */
  around(point: GeoPoint, meters: number): [number, number][] {
    const out: [number, number][] = [];
    const lat = Math.floor(point.latitude / STEP);
    const lon = Math.floor(point.longitude / STEP);
    const rows = Math.ceil(meters / (111_000 * STEP));
    const columns = Math.ceil(meters / (111_000 * STEP * Math.max(0.2, Math.cos((point.latitude * Math.PI) / 180))));
    for (let a = lat - rows; a <= lat + rows; a += 1) {
      for (let b = lon - columns; b <= lon + columns; b += 1) {
        for (const at of this.cells.get(this.key(a, b)) ?? []) {
          const far = haversineMeters(point, this.stops[at]);
          if (far <= meters) out.push([at, far]);
        }
      }
    }
    return out;
  }
}
const STEP = 0.004;

interface Ride {
  line: number;
  /** Places de montée et de descente dans `line.stops`. */
  on: number;
  off: number;
  /** Minutes jusque-là : marche, attente, trajet. */
  cost: number;
}

const walk = (meters: number) => (meters * 1.25) / 80;

/**
 * Un réseau prêt à répondre. Fabriqué une fois, interrogé pour chaque trajet du séjour. `needsAccess` : quelqu'un est à mobilité
 * réduite ; on ne monte, ne descend ni ne change jamais à un arrêt qui se dit inaccessible en fauteuil.
 */
export function rideFinder(network: RideNetwork, needsAccess = false): (from: GeoPoint, to: GeoPoint) => RideOption[] {
  const { stops, lines } = network;
  const usable = (at: number) => !needsAccess || stops[at].wheelchair !== 'no';
  const near = new Nearby(stops, lines.flatMap((line) => line.stops).filter(usable));
  // Distance parcourue depuis le premier arrêt de chaque ligne.
  const along = lines.map(({ stops: calls }) => {
    const out = [0];
    for (let i = 1; i < calls.length; i += 1) out.push(out[i - 1] + haversineMeters(stops[calls[i - 1]], stops[calls[i]]) * 1.2);
    return out;
  });
  const callsAt = new Map<number, [number, number][]>();
  lines.forEach((line, index) => line.stops.forEach((at, i) => {
    const list = callsAt.get(at);
    if (list) list.push([index, i]);
    else callsAt.set(at, [[index, i]]);
  }));
  const ride = (line: number, on: number, off: number) => (along[line][off] - along[line][on]) / SPEED[lines[line].kind] + (off - on) * 0.35;

  /** Par ligne : les arrêts où l'on peut monter (ou descendre) à pied depuis ce point, et la marche. */
  const doors = (point: GeoPoint) => {
    const out = new Map<number, Map<number, number>>();
    for (const [at, meters] of near.around(point, MAX_REACH)) {
      for (const [line, i] of callsAt.get(at) ?? []) {
        if (meters > REACH_M[lines[line].kind]) continue;
        const list = out.get(line) ?? new Map<number, number>();
        list.set(i, walk(meters));
        out.set(line, list);
      }
    }
    return out;
  };

  const legOf = ({ line, on, off }: Ride): RideLeg => ({ line: lines[line], from: stops[lines[line].stops[on]], to: stops[lines[line].stops[off]], count: off - on });

  return (from, to) => {
    const minutes = walkingMinutes(haversineMeters(from, to));
    if (minutes <= WALK_ENOUGH_MIN) return [{ kind: 'walk', minutes }];
    const out = doors(from);
    const back = doors(to);
    const found: { rides: Ride[]; score: number }[] = [];

    // Sans changement.
    for (const [line, ons] of out) {
      const offs = back.get(line);
      if (!offs) continue;
      let best: Ride | null = null;
      for (const [on, before] of ons) {
        for (const [off, after] of offs) {
          if (off <= on) continue;
          const cost = before + WAIT[lines[line].kind] + ride(line, on, off) + after;
          if (!best || cost < best.cost) best = { line, on, off, cost };
        }
      }
      if (best) found.push({ rides: [best], score: best.cost });
    }

    // Un changement : où mène la première ligne, d'où part la seconde.
    const reached = new Map<number, Ride>();
    for (const [line, ons] of out) {
      const calls = lines[line].stops;
      let on = -1;
      let start = Infinity;
      for (let i = 0; i < calls.length; i += 1) {
        if (on >= 0) {
          const cost = start + ride(line, on, i);
          const known = reached.get(calls[i]);
          if (usable(calls[i]) && (!known || cost < known.cost)) reached.set(calls[i], { line, on, off: i, cost });
        }
        const before = ons.get(i);
        if (before !== undefined && (on < 0 || before + WAIT[lines[line].kind] < start + ride(line, on, i))) {
          on = i;
          start = before + WAIT[lines[line].kind];
        }
      }
    }
    if (reached.size > 0 && back.size > 0) {
      const platforms = new Nearby(stops, reached.keys());
      const direct = Math.min(...found.map((one) => one.score));
      for (const [line, offs] of back) {
        const calls = lines[line].stops;
        const last = Math.max(...offs.keys());
        let best: { rides: Ride[]; score: number } | null = null;
        for (let on = 0; on < last; on += 1) {
          if (!usable(calls[on])) continue;
          let end: { off: number; cost: number } | null = null;
          for (const [off, after] of offs) {
            if (off <= on) continue;
            const cost = ride(line, on, off) + after;
            if (!end || cost < end.cost) end = { off, cost };
          }
          if (!end) continue;
          for (const [at, meters] of platforms.around(stops[calls[on]], CHANGE_M)) {
            const first = reached.get(at) as Ride;
            // Changer pour la même ligne n'est pas un changement.
            if (lines[first.line].name === lines[line].name && lines[first.line].kind === lines[line].kind) continue;
            const score = first.cost + CHANGE + walk(meters) + WAIT[lines[line].kind] + end.cost;
            if (!best || score < best.score) best = { rides: [first, { line, on, off: end.off, cost: end.cost }], score };
          }
        }
        // Un changement doit vraiment faire gagner du temps sur une ligne directe.
        if (best && best.score < direct - 6) found.push(best);
      }
    }

    found.sort((a, b) => a.score - b.score);
    const kept: RideOption[] = [];
    const signs = new Set<string>();
    for (const { rides, score } of found) {
      // Une ligne nettement plus lente que la marche, ou que la meilleure, encombre.
      if (kept.length >= MAX_TRANSIT_OPTIONS || score > minutes + SLOWER_MIN || score > found[0].score * 1.6 + 5) break;
      const legs = rides.map(legOf);
      const sign = legs.map(({ line }) => `${line.kind} ${line.name}`).join('>');
      if (signs.has(sign)) continue;
      signs.add(sign);
      const before = walkingMinutes(haversineMeters(from, legs[0].from));
      const after = walkingMinutes(haversineMeters(legs[legs.length - 1].to, to));
      // Marcher presque autant pour ne faire qu'un arrêt n'a pas de sens.
      if (before + after > minutes * 0.6) continue;
      kept.push({ kind: 'transit', legs, before, after, score });
    }
    const onFoot: RideOption[] = minutes <= WALK_MAX_MIN ? [{ kind: 'walk', minutes }] : [];
    // À moins de vingt-cinq minutes, la marche d'abord : c'est aussi la visite.
    const all = minutes <= 25 ? [...onFoot, ...kept] : [...kept, ...onFoot];
    return kept.length === 0 && minutes > 30 ? [...all, { kind: 'car' }] : all;
  };
}

/** Ce qu'on sait des arrêts où l'on monte et descend : tous accessibles, l'un d'eux en partie, ou on ne sait pas pour au moins un. */
export function legAccess({ from, to }: RideLeg): Access | 'unknown' {
  const known = [from.wheelchair, to.wheelchair];
  return known.includes('no') ? 'no' : known.includes(undefined) ? 'unknown' : known.includes('limited') ? 'limited' : 'yes';
}

export const NO_RIDES: RideNetwork = { stops: [], lines: [] };
