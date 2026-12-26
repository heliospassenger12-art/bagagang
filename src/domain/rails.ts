/**
 * Les rails : par où passe un train entre deux gares.
 *
 * La SNCF publie les gares et les heures de chaque train, jamais son tracé. On le retrouve dans un petit réseau ferré
 * (`public/radar/rails.json`, fabriqué par `docs/radar/rails.py` : voies d'OpenStreetMap, gares de la SNCF, licence ODbL)
 * en prenant le chemin le plus rapide. C'est donc le tracé PROBABLE : un train détourné peut passer ailleurs.
 *
 * Chaque nœud du réseau a deux côtés : un train qui arrive par l'un repart par l'autre, il ne fait pas demi-tour sur un
 * aiguillage. Un « état » de la recherche est donc un nœud ET le côté par où le train va en repartir (2 × nœud + côté).
 *
 * Fichier PUR (aucun import React ni Expo).
 */

/** Longitude, latitude. */
export type RailPoint = [lon: number, lat: number];

export interface RailStation {
  /** Code de la gare à 8 chiffres : la fin des identifiants d'arrêt de la SNCF (« StopPoint:OCETGV INOUI-87547000 »). */
  code: string;
  name: string;
  /** Sa place sur les voies. */
  lat: number;
  lon: number;
}

export interface RailOptions {
  /**
   * Faux pour un train ordinaire : il évite les lignes à grande vitesse. Ce sont, dans les horaires de la SNCF, les familles
   * Train TER, INTERCITES, INTERCITES de nuit, TramTrain, Navette et « Train » (Paris – Bruxelles par les lignes classiques).
   * Vrai (par défaut) pour un TGV INOUI, un OUIGO, un Lyria ou un ICE.
   */
  highSpeed?: boolean;
}

export interface RailRoute {
  /** Du quai de départ au quai d'arrivée. */
  points: RailPoint[];
  /** À chaque point, les secondes depuis le départ si le train roulait tout du long à la vitesse de la ligne. */
  seconds: number[];
  km: number;
}

interface Graph {
  /** Par nœud, en degrés. */
  lat: Float64Array;
  lon: Float64Array;
  /** Par arête : l'état d'où elle part à chacun de ses deux bouts. */
  ends: Int32Array;
  /** Par arête : longueur, et durée à la vitesse de la ligne. */
  metres: Float64Array;
  seconds: Float64Array;
  /** Par arête, en secondes : ce qu'elle coûte quand on cherche le chemin d'un TGV, d'un train ordinaire (voir `AVOID`). */
  costFast: Float64Array;
  costOrdinary: Float64Array;
  /** Par arête : ses points, les deux bouts compris, dans `points` (latitude, longitude, en 1e-4 degré) à partir de `first`. */
  points: Int32Array;
  first: Int32Array;
  /** Par état : les départs possibles (2 × arête + sens), dans `exits` à partir de `exitsAt`. */
  exits: Int32Array;
  exitsAt: Int32Array;
  /** Mètres parcourus pour une seconde de coût, au mieux. */
  top: number;
}

export interface Rails {
  /** Jour du relevé (`YYYY-MM-DD`). */
  date: string;
  stations: ReadonlyMap<string, RailStation>;
  /** Nœuds de chaque gare : plusieurs quand des lignes s'y croisent sans se toucher. */
  nodes: ReadonlyMap<string, readonly number[]>;
  /** Les exceptions, « code-code », prouvées par les horaires : là, un train ordinaire prend la ligne à grande vitesse… */
  quick: ReadonlySet<string>;
  /** … et là, un TGV ne la prend pas (de Turin à Milan). */
  slow: ReadonlySet<string>;
  graph: Graph;
  /** Chemins déjà trouvés (`null` : il n'y en a pas). */
  known: Map<string, RailRoute | null>;
}

const VERSION = 1;
const UNIT = 1e4;
const RAD = Math.PI / 180;
const EARTH = 6371008.8;
/**
 * Pour choisir le chemin (les mêmes repères que dans `rails.py`). Un train ordinaire évite les lignes à grande vitesse :
 * elles lui coûtent six fois leur durée. Ailleurs, une voie à plus de 160 km/h ne lui sert pas davantage. Et pour tous,
 * chaque kilomètre coûte trois secondes de plus : à une minute près, le chemin le plus court l'emporte.
 */
const AVOID = 6;
const ORDINARY = 160 / 3.6;
const PER_METRE = 3 / 1000;
/** Mieux vaut rien qu'un détour faux. */
const MOST_DETOUR = 2.2;
const MOST_EXTRA_KM = 25;
const MOST_KNOWN = 2000;

// ---------------------------------------------------------------------------
// Lecture du fichier
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;
const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);
const isWhole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

/** Distance entre deux points (degrés), en mètres : juste pour des points voisins. */
function metresBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  return Math.hypot(lat2 - lat1, (lon2 - lon1) * Math.cos(((lat1 + lat2) / 2) * RAD)) * RAD * EARTH;
}

/** Ajoute à `out` les points d'un tracé compact, chacun donné par rapport au précédent. Faux si le texte est abîmé. */
function readLine(text: string, lat: number, lon: number, out: number[]): boolean {
  let at = 0;
  while (at < text.length) {
    for (let axis = 0; axis < 2; axis++) {
      let value = 0;
      let shift = 0;
      let byte: number;
      do {
        byte = text.charCodeAt(at++) - 63;
        // `NaN` au bout d'un texte coupé.
        if (!(byte >= 0 && byte < 64) || shift > 25) return false;
        value |= (byte & 31) << shift;
        shift += 5;
      } while (byte >= 32);
      const move = value & 1 ? ~(value >> 1) : value >> 1;
      if (axis === 0) lat += move;
      else lon += move;
    }
    out.push(lat, lon);
  }
  return true;
}

function readGraph(nodes: unknown, edges: unknown): Graph | null {
  if (!Array.isArray(nodes) || !Array.isArray(edges) || nodes.length < 4 || nodes.length % 2 || !nodes.every(isWhole)) return null;
  const count = nodes.length / 2;
  const spots = new Int32Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) spots[i] = nodes[i] + (i < 2 ? 0 : spots[i - 2]);
  const lat = new Float64Array(count);
  const lon = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    lat[i] = spots[2 * i] / UNIT;
    lon[i] = spots[2 * i + 1] / UNIT;
    if (Math.abs(lat[i]) > 85 || Math.abs(lon[i]) > 180) return null;
  }

  const ends = new Int32Array(2 * edges.length);
  const seconds = new Float64Array(edges.length);
  const metres = new Float64Array(edges.length);
  const costFast = new Float64Array(edges.length);
  const costOrdinary = new Float64Array(edges.length);
  const first = new Int32Array(edges.length + 1);
  const points: number[] = [];
  const exitsAt = new Int32Array(2 * count + 1);
  let top = 1;
  for (let i = 0; i < edges.length; i++) {
    const edge: unknown = edges[i];
    if (!Array.isArray(edge)) return null;
    const [from, to, speed, line, high] = edge as unknown[];
    if (!isWhole(from) || !isWhole(to) || from < 0 || to < 0 || from >= 2 * count || to >= 2 * count) return null;
    if (typeof speed !== 'number' || !(speed > 0 && speed < 1000) || typeof line !== 'string') return null;
    const [a, b] = [from >> 1, to >> 1];
    points.push(spots[2 * a], spots[2 * a + 1]);
    if (!readLine(line, spots[2 * a], spots[2 * a + 1], points)) return null;
    points.push(spots[2 * b], spots[2 * b + 1]);
    first[i + 1] = points.length;
    for (let k = first[i] + 2; k < points.length; k += 2) {
      metres[i] += metresBetween(points[k - 2] / UNIT, points[k - 1] / UNIT, points[k] / UNIT, points[k + 1] / UNIT);
    }
    seconds[i] = (metres[i] * 3.6) / speed;
    costFast[i] = seconds[i] + metres[i] * PER_METRE;
    costOrdinary[i] = Math.max(seconds[i], metres[i] / ORDINARY) * (high === 1 ? AVOID : 1) + metres[i] * PER_METRE;
    top = Math.max(top, 1 / (3.6 / speed + PER_METRE));
    ends[2 * i] = from;
    ends[2 * i + 1] = to;
    exitsAt[from + 1]++;
    exitsAt[to + 1]++;
  }
  for (let state = 0; state < 2 * count; state++) exitsAt[state + 1] += exitsAt[state];
  const exits = new Int32Array(2 * edges.length);
  const filled = exitsAt.slice();
  for (let exit = 0; exit < ends.length; exit++) exits[filled[ends[exit]]++] = exit;
  return { lat, lon, ends, metres, seconds, costFast, costOrdinary, points: Int32Array.from(points), first, exits, exitsAt, top };
}

/** Lit `rails.json`. `null` s'il n'a pas la forme attendue : l'app se passe alors du tracé. */
export function decodeRails(raw: unknown): Rails | null {
  if (!isRow(raw) || raw.v !== VERSION || typeof raw.date !== 'string' || !isRow(raw.stations)) return null;
  if (!Array.isArray(raw.quick) || !Array.isArray(raw.slow)) return null;
  const graph = readGraph(raw.nodes, raw.edges);
  if (!graph) return null;
  const stations = new Map<string, RailStation>();
  const nodes = new Map<string, readonly number[]>();
  for (const [code, value] of Object.entries(raw.stations)) {
    if (!Array.isArray(value)) return null;
    const [name, ...at] = value as unknown[];
    if (typeof name !== 'string' || at.length === 0 || !at.every((node): node is number => isWhole(node) && node >= 0 && node < graph.lat.length)) return null;
    stations.set(code, { code, name, lat: graph.lat[at[0]], lon: graph.lon[at[0]] });
    nodes.set(code, at);
  }
  return { date: raw.date, stations, nodes, quick: new Set(raw.quick.map(String)), slow: new Set(raw.slow.map(String)), graph, known: new Map() };
}

// ---------------------------------------------------------------------------
// Gares
// ---------------------------------------------------------------------------

export function stationByCode(rails: Rails, code: string): RailStation | null {
  return rails.stations.get(code) ?? null;
}

/** La gare la plus proche d'un point, à `maxKm` au plus. */
export function nearestStation(rails: Rails, lat: number, lon: number, maxKm: number): RailStation | null {
  let best: RailStation | null = null;
  let least = Infinity;
  for (const station of rails.stations.values()) {
    const metres = metresBetween(lat, lon, station.lat, station.lon);
    if (metres < least && metres <= maxKm * 1000) {
      least = metres;
      best = station;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Chemin
// ---------------------------------------------------------------------------

/** Tas binaire : rend toujours l'état au plus petit coût. */
class Heap {
  private readonly keys: number[] = [];
  private readonly states: number[] = [];

  get size(): number {
    return this.states.length;
  }

  push(key: number, state: number): void {
    const { keys, states } = this;
    let at = states.length;
    while (at > 0) {
      const up = (at - 1) >> 1;
      if (keys[up] <= key) break;
      keys[at] = keys[up];
      states[at] = states[up];
      at = up;
    }
    keys[at] = key;
    states[at] = state;
  }

  pop(): number {
    const { keys, states } = this;
    const found = states[0];
    const key = keys.pop() as number;
    const state = states.pop() as number;
    const size = states.length;
    if (size > 0) {
      let at = 0;
      for (;;) {
        let down = 2 * at + 1;
        if (down >= size) break;
        if (down + 1 < size && keys[down + 1] < keys[down]) down++;
        if (keys[down] >= key) break;
        keys[at] = keys[down];
        states[at] = states[down];
        at = down;
      }
      keys[at] = key;
      states[at] = state;
    }
    return found;
  }
}

/** Les arêtes à suivre (2 × arête + sens), par le chemin le plus rapide (A*). */
function search(graph: Graph, starts: readonly number[], goals: readonly number[], highSpeed: boolean): number[] | null {
  const { lat, lon, ends, exits, exitsAt } = graph;
  const cost = highSpeed ? graph.costFast : graph.costOrdinary;
  const spent = new Float64Array(2 * lat.length).fill(Infinity);
  const came = new Int32Array(2 * lat.length).fill(-1);
  const done = new Uint8Array(2 * lat.length);
  // Ce qu'il en coûtera encore, au moins : tout droit, sur la meilleure des voies (moins 5 %, pour la rondeur de la Terre).
  const left = (state: number) => {
    let least = Infinity;
    for (const goal of goals) least = Math.min(least, metresBetween(lat[state >> 1], lon[state >> 1], lat[goal], lon[goal]));
    return (least * 0.95) / graph.top;
  };
  const queue = new Heap();
  for (const node of starts) {
    for (const state of [2 * node, 2 * node + 1]) {
      spent[state] = 0;
      queue.push(left(state), state);
    }
  }
  while (queue.size > 0) {
    let state = queue.pop();
    if (done[state]) continue;
    done[state] = 1;
    if (goals.includes(state >> 1)) {
      const path: number[] = [];
      while (came[state] >= 0) {
        path.push(came[state]);
        state = ends[came[state]];
      }
      return path.reverse();
    }
    for (let i = exitsAt[state]; i < exitsAt[state + 1]; i++) {
      const exit = exits[i];
      // On arrive à l'autre bout par un côté : on en repartira par l'autre.
      const next = ends[exit ^ 1] ^ 1;
      const total = spent[state] + cost[exit >> 1];
      if (total < spent[next]) {
        spent[next] = total;
        came[next] = exit;
        queue.push(total + left(next), next);
      }
    }
  }
  return null;
}

function findRoute(rails: Rails, from: string, to: string, highSpeed: boolean): RailRoute | null {
  const [starts, goals] = [rails.nodes.get(from), rails.nodes.get(to)];
  const { graph } = rails;
  const path = starts && goals && from !== to ? search(graph, starts, goals, highSpeed) : null;
  if (!path || path.length === 0) return null;
  const points: RailPoint[] = [];
  const at: number[] = [];
  let [metres, time] = [0, 0];
  for (const exit of path) {
    const edge = exit >> 1;
    const back = (exit & 1) === 1;
    const [start, end] = [graph.first[edge], graph.first[edge + 1]];
    const pace = graph.metres[edge] > 0 ? graph.seconds[edge] / graph.metres[edge] : 0;
    for (let k = back ? end - 2 : start; back ? k >= start : k < end; k += back ? -2 : 2) {
      const [lat, lon] = [graph.points[k] / UNIT, graph.points[k + 1] / UNIT];
      const last = points[points.length - 1];
      // Le premier point d'une arête est le dernier de la précédente.
      if (last && last[0] === lon && last[1] === lat) continue;
      if (last) {
        const step = metresBetween(last[1], last[0], lat, lon);
        metres += step;
        time += step * pace;
      }
      points.push([lon, lat]);
      at.push(time);
    }
  }
  const [a, b] = [points[0], points[points.length - 1]];
  const km = metres / 1000;
  if (km > (MOST_DETOUR * metresBetween(a[1], a[0], b[1], b[0])) / 1000 + MOST_EXTRA_KM) return null;
  return { points, seconds: at, km };
}

const reversed = ({ points, seconds, km }: RailRoute): RailRoute => {
  const whole = seconds[seconds.length - 1];
  return { points: [...points].reverse(), seconds: seconds.map((time) => whole - time).reverse(), km };
};

/**
 * Le chemin le plus rapide entre deux gares, avec le temps à chaque point : de quoi avancer vite sur une ligne à grande
 * vitesse et lentement en ville. `null` : gare inconnue, pas de chemin sans changer de sens, ou un détour trop grand pour
 * être vrai.
 * Gardé en mémoire et partagé : ne pas le modifier.
 */
export function railRoute(rails: Rails, fromCode: string, toCode: string, options: RailOptions = {}): RailRoute | null {
  // Toujours cherché dans le même sens : l'aller et le retour suivent la même ligne.
  const turned = fromCode > toCode;
  const pair = turned ? `${toCode}-${fromCode}` : `${fromCode}-${toCode}`;
  const highSpeed = (options.highSpeed ?? true) ? !rails.slow.has(pair) : rails.quick.has(pair);
  const key = (a: string, b: string) => `${a}>${b}${highSpeed ? '' : ' -'}`;
  const before = rails.known.get(key(fromCode, toCode));
  if (before !== undefined) return before;
  const found = turned ? findRoute(rails, toCode, fromCode, highSpeed) : findRoute(rails, fromCode, toCode, highSpeed);
  const back = found && reversed(found);
  while (rails.known.size >= MOST_KNOWN) rails.known.delete(rails.known.keys().next().value as string);
  rails.known.set(key(fromCode, toCode), turned ? back : found);
  rails.known.set(key(toCode, fromCode), turned ? found : back);
  return turned ? back : found;
}

/** Le tracé entre deux gares (longitude, latitude), ou `null`. Voir `railRoute`. */
export function railPath(rails: Rails, fromCode: string, toCode: string, options?: RailOptions): RailPoint[] | null {
  return railRoute(rails, fromCode, toCode, options)?.points ?? null;
}
