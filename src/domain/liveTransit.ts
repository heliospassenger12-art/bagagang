/**
 * Les lignes d'une ville, et « En direct » : où sont ses bus, trams et bateaux, d'après ce que le réseau publie.
 *
 * Deux sources seulement : le PLAN (lignes, tracés, arrêts ; fichier du réseau mis en forme par
 * `docs/transports/direct/gen.py`, ou OpenStreetMap par `osm.py`) et le flux de POSITIONS. On ne devance jamais un
 * véhicule : entre deux positions reçues, il avance le long de son tracé, puis il attend la suivante.
 */
import type { ReportedEnd, ReportedVehicle, VehicleFeed } from './gtfsRealtime';

export type LiveKind = 'bus' | 'tram' | 'metro' | 'train' | 'funicular' | 'cable' | 'boat';
export type LonLat = readonly [number, number];

export interface LiveStop {
  /** Place dans la liste du plan. */
  index: number;
  name: string;
  lat: number;
  lon: number;
  /** Quais de cet arrêt (un par sens, en général) : ce sont eux que le réseau cite. */
  quays: readonly string[];
}

/** Un chemin d'une ligne : un sens, un tracé, ses arrêts dans l'ordre. */
export interface LiveWay {
  id: string;
  dir: 0 | 1;
  /** Destination affichée. */
  to: string;
  /** Vide si la source dessine le trajet sans donner ses arrêts. */
  stops: readonly number[];
  shape: string;
  /** Les autres morceaux d'un tracé que la source laisse troué : le trou reste un trou. */
  more?: readonly string[];
  /** La source ne dit pas par quelles rues il passe : son tracé relie les arrêts tout droit. */
  straight?: boolean;
}

export interface LiveLine {
  id: string;
  /** Nom court : « A », « 27 ». */
  name: string;
  title: string;
  kind: LiveKind;
  color: string;
  textColor: string;
  /** Du chemin le plus fréquent au plus rare. */
  ways: readonly LiveWay[];
}

export interface LivePlan {
  network: string;
  /** Jour du relevé, et dernier jour couvert (`YYYY-MM-DD`). */
  date: string;
  until: string | null;
  /** Vrai : le réseau couvre toute une région, et le plan n'en garde que la ville. */
  partial: boolean;
  stops: readonly LiveStop[];
  lines: readonly LiveLine[];
  lineById: ReadonlyMap<string, LiveLine>;
  /** La ligne de chaque course, pour un réseau qui ne dit pas celle de ses véhicules. */
  lineOfTrip: ReadonlyMap<string, string>;
  stopByQuay: ReadonlyMap<string, number>;
  /** Récrit un nom crié en capitales (voir `speller`). */
  spell: (text: string) => string;
}

/** Tous les genres de transport, dans l'ordre où on les cherche. */
export const LIVE_KINDS: readonly LiveKind[] = ['metro', 'tram', 'train', 'funicular', 'cable', 'bus', 'boat'];
/** Couleur d'une ligne que son réseau n'a pas coloriée : une par genre (texte blanc). */
const PLAIN: Record<LiveKind, string> = { metro: '#6A4C93', tram: '#0A7583', train: '#4A6572', funicular: '#B0413E', cable: '#96560F', bus: '#4A6572', boat: '#2563A8' };
const hex = (value: unknown, fallback: string) => (typeof value === 'string' && /^#[0-9A-F]{6}$/i.test(value) ? value : fallback);

/** Un mot : lettres (accents compris) et chiffres. */
const WORD = /[A-Za-zÀ-ÖØ-öø-ÿŒœ0-9]+/g;
const SMALL = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'au', 'aux', 'en', 'sur', 'sous']);
/** Sigles qu'un réseau tout en capitales ne distingue pas des mots. */
const INITIALS = new Set(['SNCF', 'TGV', 'ZA', 'ZI', 'ZAC', 'CHU', 'CHR', 'IUT', 'CFA', 'INRA', 'EDF', 'MJC', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'XIII', 'XXIII',
  // Malaisie : métros, écoles, quartiers, universités
  'LRT', 'MRT', 'BRT', 'KTM', 'KL', 'KLCC', 'SK', 'SMK', 'SJK', 'PPR', 'USJ', 'UITM', 'UTAR', 'USM', 'TTDI']);
/** Un quartier et son numéro (« SS22 », « USJ1 ») ; « 1ER » n'en est pas un. */
const BLOCK = /^[A-Z]{1,4}\d+$/;
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const sameText = (a: string, b: string) => plain(a) === plain(b);

/**
 * Les afficheurs des bus écrivent tout en capitales, sans accents. « LA CITE DU VIN » devient « La Cité du Vin » :
 * chaque mot reprend l'écriture que les arrêts du MÊME réseau lui donnent, sinon une simple majuscule. Rien n'est ajouté.
 */
export function speller(names: readonly string[]): (text: string) => string {
  const counts = new Map<string, Map<string, number>>();
  for (const name of names) {
    // Un nom tout en capitales (« MECA ») est un sigle : il apprend aussi quelque chose.
    for (const word of name.match(WORD) ?? []) {
      if (word.length < 2) continue;
      const forms = counts.get(plain(word)) ?? new Map<string, number>();
      forms.set(word, (forms.get(word) ?? 0) + 1);
      counts.set(plain(word), forms);
    }
  }
  const known = new Map([...counts].map(([key, forms]) => [key, [...forms].sort((a, b) => b[1] - a[1])[0][0]]));
  return (text) =>
    text.replace(WORD, (word, at: number) => {
      if (word !== word.toUpperCase() || word === word.toLowerCase()) return word;
      if (word.length === 1) return at > 0 && /^[DL]['’]/.test(text.slice(at)) ? word.toLowerCase() : word;
      const small = word.toLowerCase();
      if (SMALL.has(small)) return at > 0 ? small : word[0] + small.slice(1);
      return known.get(plain(word)) ?? (INITIALS.has(word) || BLOCK.test(word) ? word : word[0] + small.slice(1));
    });
}

/** Lit le fichier d'un plan. Lève une erreur s'il n'a pas la forme prévue. */
export function readPlan(file: unknown): LivePlan {
  const raw = file as { version?: unknown; network?: unknown; source?: unknown; date?: unknown; until?: unknown; partial?: unknown; stops?: unknown; lines?: unknown } | null;
  if (!raw || raw.version !== 1 || !Array.isArray(raw.stops) || !Array.isArray(raw.lines)) throw new Error('plan: fichier inattendu');
  const named = raw.stops as [string, number, number, string[]][];
  // Un réseau qui écrit TOUS ses arrêts en capitales (Valence) n'apprend rien sur l'écriture d'un mot : simples majuscules.
  const shouted = !raw.source && named.filter(([name]) => name === name.toUpperCase()).length > named.length * 0.7;
  const spell = speller(shouted ? [] : named.map(([name]) => name));
  const stops = named.map(([name, lat, lon, quays], index) => ({ index, name: shouted ? spell(name) : name, lat: lat / 1e5, lon: lon / 1e5, quays }));
  // Un plan venu d'OpenStreetMap est déjà bien écrit : « RER A » et « TGM » sont des sigles, pas des cris.
  // De même un réseau qui n'écrit aucune destination en capitales (Prague) : « Ústřední dílny DP » reste ainsi.
  const cried = (raw.lines as { ways: { to: string }[] }[]).some(({ ways }) => ways.some(({ to }) => to.length > 5 && to === to.toUpperCase()));
  const written = raw.source || (raw.partial && !cried) ? (text: string) => text : spell;
  const lines = (raw.lines as Record<string, unknown>[]).map((line): LiveLine => {
    const id = String(line.id);
    const kind = LIVE_KINDS.find((one) => one === line.kind) ?? 'bus';
    const color = hex(line.color, PLAIN[kind]);
    return {
      id,
      name: String(line.name),
      title: written(String(line.title ?? '')),
      kind,
      color,
      // Couleur du texte donnée par le réseau : on la garde tant qu'elle se lit. Sinon, blanc si le contraste est franc.
      textColor: line.text ? readable(color, hex(line.text, '#FFFFFF')) : readable(color, '#FFFFFF', 3),
      ways: (line.ways as { dir: number; to: string; shape: string; stops: number[]; more?: string[]; straight?: 1 }[]).map(({ dir, to, stops: calls, shape, more, straight }, i) => ({
        id: `${id}/${i}`,
        dir: dir === 1 ? 1 : 0,
        to: written(to),
        stops: calls,
        shape,
        ...(more ? { more } : {}),
        ...(straight ? { straight: true } : {}),
      })),
    };
  });
  const until = typeof raw.until === 'string' && /^\d{8}$/.test(raw.until) ? raw.until.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3') : null;
  return {
    network: String(raw.network),
    date: String(raw.date),
    until,
    partial: !!raw.partial,
    stops,
    lines,
    lineById: new Map(lines.map((line) => [line.id, line])),
    lineOfTrip: new Map((raw.lines as { id: unknown; runs?: string[] }[]).flatMap(({ id, runs }) => (runs ?? []).map((trip) => [trip, String(id)] as const))),
    stopByQuay: new Map(stops.flatMap((stop) => stop.quays.map((quay) => [quay, stop.index] as const))),
    spell,
  };
}

/** Le texte du réseau, sauf s'il ne se lirait pas sur la couleur de la ligne. */
export function readable(color: string, text: string, least = 2.2): string {
  const light = (value: string) => {
    const part = (at: number) => {
      const c = parseInt(value.slice(at, at + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * part(1) + 0.7152 * part(3) + 0.0722 * part(5);
  };
  const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const back = light(color);
  if (contrast(back, light(text)) >= least) return text;
  return contrast(back, 1) >= contrast(back, light('#17343D')) ? '#FFFFFF' : '#17343D';
}

/** Ce qui est peint sur un véhicule : le numéro et les couleurs de sa ligne. */
export type LineLook = Pick<LiveLine, 'name' | 'color' | 'textColor' | 'kind'>;
/** Une ligne absente du plan (renfort, navette) garde le numéro donné par le réseau, sans couleur inventée. */
export const lookOf = (line: LiveLine | null, name?: string | null): LineLook => line ?? { name: name || '?', color: PLAIN.bus, textColor: '#FFFFFF', kind: 'bus' };

/** Les genres de transport de cette ville. */
export const kindsOf = (plan: LivePlan): LiveKind[] => LIVE_KINDS.filter((kind) => plan.lines.some((line) => line.kind === kind));

const mains = new WeakMap<LiveLine, readonly LiveWay[]>();
/**
 * Les chemins qui suffisent à dessiner une ligne : les plus empruntés d'abord, puis seulement ceux qui passent entre
 * deux arrêts pas encore reliés (une branche). L'aller et le retour par la même rue ne comptent qu'une fois.
 */
export function mainWays(line: LiveLine): readonly LiveWay[] {
  const known = mains.get(line);
  if (known) return known;
  const linked = new Set<string>();
  const ways = line.ways.filter(({ stops }) => {
    let fresh = 0;
    for (let i = 1; i < stops.length; i++) {
      const key = stops[i - 1] < stops[i] ? `${stops[i - 1]}-${stops[i]}` : `${stops[i]}-${stops[i - 1]}`;
      if (!linked.has(key)) fresh++;
      linked.add(key);
    }
    return fresh > 0 || stops.length < 2;
  });
  mains.set(line, ways);
  return ways;
}

/** Ces arrêts se suivent-ils déjà ainsi sur ce chemin, quitte à en sauter ? */
const within = (stops: readonly number[], way: readonly number[]): boolean => way.reduce((met, stop) => (stop === stops[met] ? met + 1 : met), 0) === stops.length;

/**
 * Les directions à proposer d'une ligne : le retour, ou un direct qui saute des arrêts, n'en est pas une de plus. Un
 * chemin dont la source ne donne pas les arrêts se dessine, mais il n'y a rien à en lister : il ne compte que si la ligne
 * n'en a pas d'autre.
 */
export function branchesOf(line: LiveLine): readonly LiveWay[] {
  const ways = mainWays(line);
  const listed: LiveWay[] = [];
  for (const way of ways) {
    const back = [...way.stops].reverse();
    if (back.length > 1 && !listed.some(({ stops }) => within(way.stops, stops) || within(back, stops))) listed.push(way);
  }
  return listed.length > 0 ? listed : ways.slice(0, 1);
}

/** Vrai si le réseau a changé de plan depuis (`today` : le jour qu'il est dans cette ville). */
export const isPlanOver = (plan: LivePlan, today: string) => plan.until !== null && today > plan.until;

// ---------------------------------------------------------------------------
// Tracés
// ---------------------------------------------------------------------------

/** Un tracé et la distance parcourue à chacun de ses points, en mètres. */
export interface Track {
  points: readonly LonLat[];
  along: readonly number[];
}

const DEGREE = 111320;

export function metresBetween(a: LonLat, b: LonLat): number {
  const cos = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return Math.hypot((b[0] - a[0]) * cos, b[1] - a[1]) * DEGREE;
}

/** Direction de `a` vers `b`, en degrés (0 = nord). */
export function headingOf(a: LonLat, b: LonLat): number {
  const cos = Math.cos((a[1] * Math.PI) / 180);
  return ((Math.atan2((b[0] - a[0]) * cos, b[1] - a[1]) * 180) / Math.PI + 360) % 360;
}

/** Tracé compact (« encoded polyline ») → points. */
export function decodeShape(text: string): LonLat[] {
  const out: LonLat[] = [];
  let lat = 0;
  let lon = 0;
  let at = 0;
  const next = () => {
    let value = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = text.charCodeAt(at++) - 63;
      value |= (byte & 31) << shift;
      shift += 5;
    } while (byte >= 32 && at < text.length);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (at < text.length) {
    lat += next();
    lon += next();
    out.push([lon / 1e5, lat / 1e5]);
  }
  return out;
}

export function measure(points: readonly LonLat[]): Track {
  const along = [0];
  for (let i = 1; i < points.length; i++) along.push(along[i - 1] + metresBetween(points[i - 1], points[i]));
  return { points, along };
}

const tracks = new WeakMap<LiveWay, Track>();
/** Le tracé d'un chemin, calculé une seule fois. */
export function trackOf(way: LiveWay): Track {
  let track = tracks.get(way);
  if (!track) tracks.set(way, (track = measure(decodeShape(way.shape))));
  return track;
}

const pieces = new WeakMap<LiveWay, readonly Track[]>();
/** Tout ce qui se dessine d'un chemin : son tracé, et les morceaux que la source n'a pas reliés. */
export function tracksOf(way: LiveWay): readonly Track[] {
  let all = pieces.get(way);
  if (!all) pieces.set(way, (all = [trackOf(way), ...(way.more ?? []).map((shape) => measure(decodeShape(shape)))]));
  return all;
}

export interface Located {
  /** Mètres depuis le début du tracé. */
  along: number;
  /** Mètres entre le point et le tracé. */
  away: number;
}

/** Deux endroits d'un tracé à moins de cette distance du point se valent : `near` choisit. */
const TIE = 22;

/**
 * Où se trouve un point sur un tracé. Quand le tracé repasse au même endroit (boucle, aller-retour), on garde
 * le passage le plus proche de `near` (là où le véhicule était déjà, ou son prochain arrêt).
 */
export function locate({ points, along }: Track, [lon, lat]: LonLat, near?: number): Located {
  const cos = Math.cos((lat * Math.PI) / 180);
  let best: Located = { along: 0, away: Infinity };
  const all: Located[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const ax = (points[i][0] - lon) * cos * DEGREE;
    const ay = (points[i][1] - lat) * DEGREE;
    const dx = (points[i + 1][0] - points[i][0]) * cos * DEGREE;
    const dy = (points[i + 1][1] - points[i][1]) * DEGREE;
    const size = dx * dx + dy * dy;
    const t = size ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / size)) : 0;
    const found = { along: along[i] + (along[i + 1] - along[i]) * t, away: Math.hypot(ax + dx * t, ay + dy * t) };
    if (near !== undefined && found.away < best.away + TIE) all.push(found);
    if (found.away < best.away) best = found;
  }
  if (near === undefined) return best;
  let chosen = best;
  for (const found of all) if (found.away <= best.away + TIE && Math.abs(found.along - near) < Math.abs(chosen.along - near) - 1) chosen = found;
  return chosen;
}

/** Le point à `metres` du début ; au-delà des bouts, le premier ou le dernier point. */
export function pointAt({ points, along }: Track, metres: number): LonLat {
  if (metres <= 0) return points[0];
  let low = 0;
  let high = along.length - 1;
  if (metres >= along[high]) return points[high];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (along[middle] <= metres) low = middle;
    else high = middle;
  }
  const t = (metres - along[low]) / (along[high] - along[low] || 1);
  return [points[low][0] + (points[high][0] - points[low][0]) * t, points[low][1] + (points[high][1] - points[low][1]) * t];
}

/** Le bout de tracé entre deux distances. */
export function section(track: Track, from: number, to: number): LonLat[] {
  const out: LonLat[] = [pointAt(track, from)];
  for (let i = 0; i < track.points.length; i++) if (track.along[i] > from + 0.5 && track.along[i] < to - 0.5) out.push(track.points[i]);
  out.push(pointAt(track, to));
  return out;
}

const stopPlaces = new WeakMap<LiveWay, readonly number[]>();
/** Un tracé qui repasse près d'un arrêt offre plusieurs places : on les garde toutes jusqu'à cet écart. */
const PASS = 60;

/** Chaque passage du tracé près d'un point. */
function passes({ points, along }: Track, [lon, lat]: LonLat): Located[] {
  const cos = Math.cos((lat * Math.PI) / 180);
  const near: Located[] = [];
  let least = Infinity;
  for (let i = 0; i + 1 < points.length; i++) {
    const ax = (points[i][0] - lon) * cos * DEGREE;
    const ay = (points[i][1] - lat) * DEGREE;
    const dx = (points[i + 1][0] - points[i][0]) * cos * DEGREE;
    const dy = (points[i + 1][1] - points[i][1]) * DEGREE;
    const size = dx * dx + dy * dy;
    const t = size ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / size)) : 0;
    const away = Math.hypot(ax + dx * t, ay + dy * t);
    least = Math.min(least, away);
    near.push({ along: along[i] + (along[i + 1] - along[i]) * t, away });
  }
  const out: Located[] = [];
  let run: Located | null = null;
  for (const found of near) {
    if (found.away > least + PASS) {
      if (run) out.push(run);
      run = null;
    } else if (!run || found.away < run.away) run = found;
  }
  if (run) out.push(run);
  return out;
}

/**
 * Distance de chaque arrêt d'un chemin depuis son départ : toujours croissante. Sur une ligne en boucle, on
 * choisit la suite de passages qui colle le mieux à TOUS les arrêts, pas chaque arrêt l'un après l'autre.
 */
export function stopsAlong(plan: LivePlan, way: LiveWay): readonly number[] {
  const known = stopPlaces.get(way);
  if (known) return known;
  const track = trackOf(way);
  type Choice = Located & { cost: number; from: Choice | null };
  let last: Choice[] = [];
  for (const index of way.stops) {
    const { lon, lat } = plan.stops[index];
    last = passes(track, [lon, lat]).map((pass) => {
      let from: Choice | null = null;
      let cost = last.length ? Infinity : 0;
      for (const before of last) {
        // Revenir en arrière n'arrive qu'en dernier recours (arrêt mal placé dans le plan).
        const price = before.cost + Math.max(0, before.along - pass.along) * 4;
        if (price < cost) [cost, from] = [price, before];
      }
      return { ...pass, cost: cost + pass.away, from };
    });
  }
  const out: number[] = [];
  for (let at = last.reduce<Choice | null>((best, choice) => (!best || choice.cost < best.cost ? choice : best), null); at; at = at.from) out.unshift(at.along);
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1]);
  stopPlaces.set(way, out);
  return out;
}

// ---------------------------------------------------------------------------
// Véhicules
// ---------------------------------------------------------------------------

/** Un véhicule suivi d'une position à la suivante. */
export interface LiveVehicle {
  id: string;
  report: ReportedVehicle;
  line: LiveLine | null;
  /** Son chemin, quand on l'a reconnu, et où il en est (mètres). */
  way: LiveWay | null;
  along: number;
  heading: number | null;
  /** Ce qu'il a parcouru, jusqu'à sa position : le dessin le fait avancer là-dessus. */
  path: readonly LonLat[] | null;
  /** Temps du trajet entre ses deux dernières positions. */
  ms: number;
  /** Le bout de sa course, quand le réseau le dit : un arrêt du plan. */
  end: number | null;
  /** Vrai si ce qu'on sait de lui ne laisse qu'une destination possible. */
  sure: boolean;
  /** Vrai s'il n'est plus en route : sa course est finie et il ne bouge pas. */
  parked: boolean;
}

export type LiveFleet = ReadonlyMap<string, LiveVehicle>;

/** Plus loin de tous ses tracés, il est sur une déviation : on ne le force pas dans une rue. */
const OFF_ROUTE = 130;
/** Longueur gardée derrière le véhicule, pour que les rames suivent la courbe. */
const TRAIL: Record<LiveKind, number> = { bus: 70, tram: 180, metro: 180, train: 260, funicular: 60, cable: 60, boat: 90 };
const MOVE_MS = { min: 9000, usual: 15000, max: 34000 };

interface Match {
  way: LiveWay;
  along: number;
  sure: boolean;
}
/** Le bout d'une course : son dernier arrêt, dans le plan, et l'heure où elle doit y arriver (secondes). */
export interface TripEnd {
  stop: number;
  at: number | null;
  /** Le réseau n'a cité que cet arrêt : la course y finit, ou elle n'en est pas encore partie. */
  alone?: boolean;
}
export type TripEnds = ReadonlyMap<string, TripEnd>;

const placeOf = ({ lon, lat }: { lon: number; lat: number }): LonLat => [lon, lat];

/** Vrai si le véhicule regarde à l'opposé de ce tracé : il fait le trajet dans l'autre sens. */
function against(way: LiveWay, along: number, bearing: number): boolean {
  const track = trackOf(way);
  const off = headingOf(pointAt(track, along - 20), pointAt(track, along + 20)) - bearing;
  return Math.abs(((off + 540) % 360) - 180) > 100;
}

/**
 * Le chemin que suit un véhicule, et où il en est. Certains réseaux ne disent pas son sens : c'est alors le bout de sa
 * course (`end`) qui le donne, sinon la direction où il regarde.
 */
export function matchVehicle(plan: LivePlan, line: LiveLine, report: ReportedVehicle, before?: LiveVehicle, end: number | null = null): Match | null {
  const point = placeOf(report);
  const facing = report.direction === null ? report.bearing : null;
  const sameTrip = !!before?.way && before.line === line && before.report.tripId === report.tripId && before.report.direction === report.direction && before.end === end;
  if (sameTrip) {
    const found = locate(trackOf(before.way!), point, before.along);
    if (found.away < 45 && !(end === null && facing !== null && against(before.way!, found.along, facing))) return { way: before.way!, along: found.along, sure: before.sure };
  }
  const stop = report.stopId === null ? undefined : plan.stopByQuay.get(report.stopId);
  const bound = end === null ? [] : line.ways.filter(({ stops }) => stops[stops.length - 1] === end);
  const found: (Match & { score: number })[] = [];
  for (const way of bound.length > 0 ? bound : line.ways) {
    if (report.direction !== null && way.dir !== report.direction) continue;
    const at = stop === undefined ? -1 : way.stops.indexOf(stop);
    const near = at < 0 ? undefined : Math.max(0, stopsAlong(plan, way)[at] - 60);
    const { along, away } = locate(trackOf(way), point, near);
    if (away > OFF_ROUTE) continue;
    const wrong = bound.length === 0 && facing !== null && against(way, along, facing);
    const score = away + (stop !== undefined && at < 0 ? 160 : 0) + (wrong ? 200 : 0) + (report.label && sameText(report.label, way.to) ? 0 : 15) + line.ways.indexOf(way) * 0.5;
    found.push({ way, along, score, sure: true });
  }
  if (found.length === 0) return null;
  const best = found.reduce((a, b) => (b.score < a.score ? b : a));
  // Deux branches possibles d'ici, et rien ne dit laquelle : on ne choisit pas sa destination à la place du réseau.
  // Au bout d'un chemin, là où un autre commence, quelques mètres d'écart ne disent rien : il attend peut-être son départ.
  const { along } = trackOf(best.way);
  const margin = best.along > along[along.length - 1] - 80 ? Infinity : 40;
  const sure = !!report.label || bound.length > 0 || found.every(({ way, score }) => score > best.score + margin || sameText(way.to, best.way.to));
  return { way: best.way, along: best.along, sure };
}

function advance(plan: LivePlan, report: ReportedVehicle, end: number | null, parked: boolean, before?: LiveVehicle): LiveVehicle {
  const line = (report.routeId !== null && plan.lineById.get(report.routeId)) || null;
  const match = line && matchVehicle(plan, line, report, before, end);
  const seconds = before?.report.at && report.at ? report.at - before.report.at : 0;
  const ms = seconds > 0 ? Math.min(MOVE_MS.max, Math.max(MOVE_MS.min, seconds * 1000)) : MOVE_MS.usual;
  if (!match) return { id: report.id, report, line, way: null, along: 0, heading: report.bearing, path: null, ms, end, sure: end !== null, parked };
  const track = trackOf(match.way);
  const moved = before ? metresBetween(placeOf(before.report), placeOf(report)) : 0;
  const from = before?.way === match.way ? Math.min(before.along, match.along) : match.along - moved * 1.4;
  // Sans vrai tracé, il reste là où il dit être : posé sur un trait droit entre deux arrêts, il roulerait dans les maisons.
  const path = match.way.straight ? null : section(track, Math.max(0, from - TRAIL[line!.kind]), match.along);
  const heading = (match.way.straight ? report.bearing : null) ?? headingOf(pointAt(track, match.along - 14), pointAt(track, match.along + 6));
  return { id: report.id, report, line, way: match.way, along: match.along, heading, path, ms, end, sure: match.sure, parked };
}

/** Âge d'une position, en secondes. L'heure de référence est celle du réseau, pas celle du téléphone. */
export function ageOf(report: ReportedVehicle, feedAt: number | null, sinceFeed = 0): number | null {
  return report.at === null || feedAt === null ? null : Math.max(0, feedAt - report.at) + sinceFeed;
}

/** Jusque-là, la position est « en direct ». */
export const LIVE_SECONDS = 100;
/** Au-delà, on ne montre plus le véhicule. */
export const GONE_SECONDS = 600;
/** Une horloge peut avancer un peu ; pas davantage. */
const AHEAD_SECONDS = 300;

/** 1 : fraîche ; de plus en plus pâle ensuite ; `null` : trop vieille pour être montrée. */
export function freshnessOf(age: number | null): number | null {
  if (age === null) return 0.6;
  if (age > GONE_SECONDS) return null;
  return age <= LIVE_SECONDS ? 1 : 1 - 0.75 * ((age - LIVE_SECONDS) / (GONE_SECONDS - LIVE_SECONDS));
}

/**
 * Un réseau qui ne date pas ses positions (Brest) : la position d'un véhicule qui a bougé date du relevé où il a bougé.
 * Tant qu'on ne l'a pas vu bouger, ou s'il est là depuis longtemps, elle reste « non datée ».
 */
function dated(report: ReportedVehicle, feedAt: number | null, still: boolean, known?: LiveVehicle): ReportedVehicle {
  if (report.at !== null || !known || feedAt === null) return report;
  const at = still ? known.report.at : feedAt;
  return at === null || feedAt - at > GONE_SECONDS ? report : { ...report, at };
}

/** Une course arrivée depuis ce temps est vraiment finie. */
const OVER_SECONDS = 300;

/**
 * Un tel réseau laisse dans son relevé des véhicules rentrés au dépôt (Brest, 26/12/2026 à 1 h 55 : treize, tous arrivés
 * depuis une à trois heures). Course finie, ou absente de celles du jour, et jamais vu bouger : il n'est plus en route.
 */
function isParked(report: ReportedVehicle, feedAt: number | null, trip: TripEnd | undefined, ends?: TripEnds): boolean {
  if (report.at !== null || !ends) return false;
  return !trip || (trip.at !== null && feedAt !== null && feedAt - trip.at > OVER_SECONDS);
}

/**
 * Certains réseaux (Cannes, Dijon, Valence) ne citent que le premier arrêt d'une course pas encore partie : ce n'est pas là
 * qu'elle va. Quand on sait son sens, son bout doit être celui d'un chemin de ce sens.
 */
const endsThere = (line: LiveLine | null, direction: number | null, end: number) =>
  direction === null || !line?.ways.some(({ dir }) => dir === direction) || line.ways.some(({ dir, stops }) => dir === direction && stops[stops.length - 1] === end);

/** Un chemin de ce sens part de cet arrêt ou y passe : cité seul, il ne dit pas que la course y finit (Saint-Pierre de La Réunion). */
const goesOn = (line: LiveLine | null, direction: number | null, stop: number) => direction !== null && !!line?.ways.some(({ dir, stops }) => dir === direction && stops.slice(0, -1).includes(stop));

/** Un réseau qui ne dit que la course, ou une ligne d'un numéro à lui (Bourg-en-Bresse) : le plan sait de quelle ligne elle est. */
export function withLine<T extends { routeId: string | null; tripId: string | null }>(plan: LivePlan, said: T): T {
  if (said.tripId === null || (said.routeId !== null && plan.lineById.has(said.routeId))) return said;
  const line = plan.lineOfTrip.get(said.tripId);
  return line === undefined ? said : { ...said, routeId: line };
}

/** Range un nouveau relevé. Un véhicule qui n'a pas donné de nouvelle position garde le même objet. */
export function advanceFleet(plan: LivePlan, before: LiveFleet, feed: VehicleFeed, ends?: TripEnds): LiveFleet {
  const out = new Map<string, LiveVehicle>();
  for (const raw of feed.vehicles) {
    const said = withLine(plan, raw);
    // Ni ligne ni course : il roule, mais pour personne (retour au dépôt, essai).
    if (said.routeId === null && said.tripId === null) continue;
    // Un car de la région, sur un plan qui n'a que la ville : on ne sait rien en dire.
    if (plan.partial && (said.routeId === null || !plan.lineById.has(said.routeId))) continue;
    // Daté de plusieurs années en avance (Kuala Lumpur) : on ne sait pas de quand est cette position.
    if (said.at !== null && feed.at !== null && said.at - feed.at > AHEAD_SECONDS) continue;
    const known = before.get(said.id);
    const still = !!known && known.report.lat === said.lat && known.report.lon === said.lon;
    const report = dated(said, feed.at, still, known);
    if (freshnessOf(ageOf(report, feed.at)) === null) continue;
    const trip = report.tripId === null ? undefined : ends?.get(report.tripId);
    const line = (report.routeId !== null && plan.lineById.get(report.routeId)) || null;
    const end = trip && endsThere(line, report.direction, trip.stop) && !(trip.alone && goesOn(line, report.direction, trip.stop)) ? trip.stop : null;
    const parked = isParked(report, feed.at, trip, ends);
    const same = still && known.report.at === report.at && known.report.tripId === report.tripId && known.end === end && known.parked === parked;
    // Même position, mais l'arrêt visé a pu changer.
    out.set(report.id, same ? (known.report.stopId === report.stopId && known.report.status === report.status ? known : { ...known, report }) : advance(plan, report, end, parked, known));
  }
  return out;
}

/** Où va le véhicule : sa destination annoncée, sinon celle de son chemin ; `null` si l'on hésite entre deux. */
export function destinationOf(plan: LivePlan, { report, way, end, sure }: LiveVehicle): string | null {
  if (sure && way?.to && (!report.label || sameText(report.label, way.to))) return way.to;
  if (report.label) return plan.spell(report.label);
  return end === null ? null : plan.stops[end].name;
}

/** Le bout de chaque course, retrouvé dans le plan. */
export function tripEnds(plan: LivePlan, ends: ReadonlyMap<string, ReportedEnd>): TripEnds {
  const out = new Map<string, TripEnd>();
  for (const [trip, { quay, at, alone }] of ends) {
    const stop = plan.stopByQuay.get(quay);
    if (stop !== undefined) out.set(trip, alone ? { stop, at, alone } : { stop, at });
  }
  return out;
}

/** Où va une course de cette ligne qui finit là : ce que le réseau écrit pour ce bout de ligne, sinon le nom de l'arrêt. */
export function headingTo(plan: LivePlan, line: LiveLine | null, end: number): string {
  return line?.ways.find(({ stops }) => stops[stops.length - 1] === end)?.to || plan.stops[end].name;
}

/**
 * Où va un départ de cet arrêt. `''` : on hésite, ou le réseau ne le dit pas ; `null` : la course finit ici, on n'y monte pas.
 */
export function headingFrom(plan: LivePlan, line: LiveLine | null, { quay, end, direction }: { quay?: string; end?: string | null; direction?: number | null }): string | null {
  const last = end ? plan.stopByQuay.get(end) : undefined;
  if (last !== undefined && endsThere(line, direction ?? null, last)) return headingTo(plan, line, last);
  const here = quay === undefined ? undefined : plan.stopByQuay.get(quay);
  if (here === undefined || direction === null || direction === undefined) return '';
  const through = line?.ways.filter(({ dir, stops }) => dir === direction && stops.includes(here)) ?? [];
  if (through.length === 0) return '';
  const onward = through.filter(({ stops }) => stops.indexOf(here) < stops.length - 1);
  if (onward.length === 0) return null;
  return onward.every(({ to }) => sameText(to, onward[0].to)) ? onward[0].to : '';
}

// ---------------------------------------------------------------------------
// Arrêts devant lui
// ---------------------------------------------------------------------------

export interface LiveProgress {
  way: LiveWay;
  stops: readonly LiveStop[];
  /** Distance de chaque arrêt depuis le départ. */
  along: readonly number[];
  /** Le prochain arrêt, ou celui où il est arrêté ; `-1` : il a fini. */
  next: number;
  atStop: boolean;
}

/** L'arrêt que vise le véhicule et tous ceux de son chemin ; `null` si son chemin n'est pas connu. */
export function progressOf(plan: LivePlan, { report, way, along: here }: LiveVehicle): LiveProgress | null {
  if (!way || !way.stops.length) return null;
  const along = stopsAlong(plan, way);
  const said = report.stopId === null ? undefined : plan.stopByQuay.get(report.stopId);
  let next = -1;
  if (said !== undefined) {
    // Un arrêt desservi deux fois : le passage le plus proche.
    for (const [i, index] of way.stops.entries()) if (index === said && (next < 0 || Math.abs(along[i] - here) < Math.abs(along[next] - here))) next = i;
  }
  if (next < 0) next = along.findIndex((metres) => metres > here + 12);
  return { way, stops: way.stops.map((index) => plan.stops[index]), along, next, atStop: next >= 0 && report.status === 'stopped' };
}

/**
 * Où dessiner le véhicule entre ses arrêts : 3,4 = un peu après le quatrième. Il ne dépasse jamais l'arrêt que le
 * réseau annonce comme prochain, même si sa position dit autre chose.
 */
export function placeBetweenStops({ along, next, atStop }: LiveProgress, here: number): number {
  if (next < 0) return along.length - 1;
  if (atStop || next === 0) return next;
  const gap = along[next] - along[next - 1];
  return next - 1 + (gap > 0 ? Math.max(0.08, Math.min(0.9, (here - along[next - 1]) / gap)) : 0.5);
}

/** Nombre d'arrêts jusqu'à `stop` compris, 0 quand il y est ; `null` s'il est déjà passé ou n'y va pas. */
export function stopsUntil({ way, next, atStop }: LiveProgress, stop: number): number | null {
  if (next < 0) return null;
  const at = way.stops.indexOf(stop, next);
  return at < 0 ? null : at - next + (atStop ? 0 : 1);
}

/** Les arrêts les plus proches d'un point. */
export function stopsNear(plan: LivePlan, point: LonLat, count: number, maxMetres: number): { stop: LiveStop; metres: number }[] {
  const near: { stop: LiveStop; metres: number }[] = [];
  for (const stop of plan.stops) {
    const metres = metresBetween(point, [stop.lon, stop.lat]);
    if (metres <= maxMetres) near.push({ stop, metres });
  }
  return near.sort((a, b) => a.metres - b.metres).slice(0, count);
}

/** Les lignes qui desservent un arrêt, dans l'ordre du plan. */
export function linesAt(plan: LivePlan, stop: number): LiveLine[] {
  return plan.lines.filter((line) => line.ways.some((way) => way.stops.includes(stop)));
}

/** Deux arrêts de même nom si proches sont le même endroit pour qui voyage : le tram et le bus d'une place. */
const SAME_PLACE_METRES = 300;
const namesakes = new WeakMap<LivePlan, Map<string, LiveStop[]>>();

function namesakesOf(plan: LivePlan, stop: LiveStop): readonly LiveStop[] {
  let known = namesakes.get(plan);
  if (!known) {
    known = new Map();
    for (const one of plan.stops) {
      const name = plain(one.name);
      const same = known.get(name);
      if (same) same.push(one);
      else known.set(name, [one]);
    }
    namesakes.set(plan, known);
  }
  return known.get(plain(stop.name)) ?? [];
}

/** Tous les arrêts du même endroit : celui-ci d'abord, puis les autres, métros et trams avant les bus. */
export function samePlace(plan: LivePlan, index: number): readonly number[] {
  const stop = plan.stops[index];
  const others = namesakesOf(plan, stop).filter((one) => one !== stop && metresBetween([stop.lon, stop.lat], [one.lon, one.lat]) <= SAME_PLACE_METRES);
  if (others.length === 0) return [index];
  const rail = new Set(others.filter((one) => linesAt(plan, one.index).some((line) => line.kind !== 'bus')));
  return [index, ...others.sort((a, b) => Number(rail.has(b)) - Number(rail.has(a))).map((one) => one.index)];
}

/** Toutes les lignes qui passent à cet endroit, dans l'ordre du plan. */
export function linesHere(plan: LivePlan, index: number): LiveLine[] {
  const here = new Set(samePlace(plan, index).flatMap((one) => linesAt(plan, one)));
  return plan.lines.filter((line) => here.has(line));
}

/** Les endroits les plus proches, chacun une seule fois. */
export function placesNear(plan: LivePlan, point: LonLat, count: number, maxMetres: number): { stop: LiveStop; metres: number }[] {
  const seen = new Set<number>();
  const out: { stop: LiveStop; metres: number }[] = [];
  for (const one of stopsNear(plan, point, count * 8, maxMetres)) {
    if (seen.has(one.stop.index)) continue;
    for (const index of samePlace(plan, one.stop.index)) seen.add(index);
    out.push(one);
    if (out.length === count) break;
  }
  return out;
}
