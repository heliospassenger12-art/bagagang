/**
 * Les sentiers : balades à la journée, grandes traversées (GR®), ski de randonnée, ski de fond. Lit les fichiers de
 * `public/sentiers/` (fabriqués par docs/sentiers/) et découpe une traversée en étapes. Logique PURE.
 * Altitudes, montées et temps de marche sont CALCULÉS : l'écran le dit toujours.
 */
import { haversineMeters, type GeoPoint } from './itinerary';
import { decodeCommonsPhoto, type CommonsPhoto, type PlacePhoto } from './placePhotos';
import { normalizeSearch } from './places';

export const TRAIL_KINDS = ['walk', 'trek', 'skitour', 'nordic'] as const;
export type TrailKind = (typeof TRAIL_KINDS)[number];
export const isTrailKind = (value: unknown): value is TrailKind => TRAIL_KINDS.includes(value as TrailKind);

export interface Trail {
  /** Identifiant OpenStreetMap, ou celui du parc ou du département. */
  id: string;
  kind: 'walk' | 'skitour';
  name: string;
  /** La commune la plus proche du départ. */
  town: string;
  /** Code du pays du départ. */
  country: string;
  /** La ville connue de l'app la plus proche : la destination du voyage créé d'ici. */
  base: string;
  km: number;
  up: number;
  down: number;
  top: number;
  start: GeoPoint;
  loop: boolean;
  /** Notoriété de ce que l'on voit en chemin ; 0 : rien de connu. */
  fame: number;
  /** Difficulté donnée par le parc (1 facile … 4 très difficile) ; 0 : non dite. */
  level: number;
  /** Durée donnée par la source, en minutes ; 0 : non dite. */
  minutes: number;
  /** Passages de montagne signalés : 0 aucun, 1 sentier de montagne, 2 passages délicats, 3 terrain alpin. */
  warning: number;
  /** Silhouette du tracé, sur 100 × 100. */
  shape: string;
  photo: PlacePhoto | null;
  /** Ce que montre la photo : un lieu du parcours. */
  photoOf: string;
}

export interface TrailSight {
  name: string;
  kind: string;
  km: number;
  point: GeoPoint;
  photo?: PlacePhoto | null;
}

export interface TrailDetail {
  line: [number, number][];
  profile: number[];
  sights: TrailSight[];
  by: string;
  site: string;
  text: string;
  parking: string;
}

export interface Trek {
  id: string;
  name: string;
  subtitle: string;
  km: number;
  up: number;
  top: number;
  /** On finit là où l'on est parti. */
  loop: boolean;
  /** … en revenant par le même chemin : un camp de base, un sommet. */
  back: boolean;
  from: string;
  to: string;
  photo: PlacePhoto | null;
  photoOf: string;
  /** Droits sur le tracé : 0 libre ; 1 GR® de France et 2 sentiers du Benelux, jamais montrés exactement ; 3 GR® d'Espagne, tracé ouvert, à citer. */
  rights: 0 | 1 | 2 | 3;
  /** Pays traversés ; le premier est celui du départ. */
  countries: string[];
  /** La ville connue de l'app la plus proche du départ : la destination du voyage créé d'ici. */
  base: string;
  start: GeoPoint;
  /** Silhouette (de halte en halte), dessinée tant que la photo manque. */
  shape: string;
}

/** r refuge, b cabane ou abri, g gîte ou auberge, c camping, h hôtel ; x un point du chemin, loin de tout, où il faudra planter sa tente (rien n'y est connu). */
export type Bed = 'r' | 'b' | 'g' | 'c' | 'h' | 'x';
export interface TrekStop {
  name: string;
  /** v village, r refuge, l logement isolé. */
  kind: 'v' | 'r' | 'l';
  point: GeoPoint;
  km: number;
  up: number;
  down: number;
  altitude: number;
  beds: Bed[];
  food: boolean;
  water: boolean;
  site: string;
}

export interface TrekDetail {
  trek: Trek;
  down: number;
  profile: number[];
  passes: { altitude: number; name: string; km: number }[];
  sights: TrailSight[];
  stops: TrekStop[];
  /** Seulement si personne ne réserve ses droits sur ce tracé. */
  line: [number, number][] | null;
}

export interface NordicArea {
  id: string;
  name: string;
  point: GeoPoint;
  /** Pistes nommées par couleur : verte, bleue, rouge, noire. */
  colors: [number, number, number, number];
  named: number;
  shape: string;
  country: string;
  /** La ville connue de l'app la plus proche : la destination du voyage créé d'ici. */
  base: string;
}
export interface NordicDetail {
  /** `color` : 0 verte … 3 noire, -1 non dite. */
  loops: { name: string; color: number; km: number }[];
  ways: { line: [number, number][]; color: number }[];
}

export interface TrailIndex {
  at: string;
  cells: ReadonlySet<string>;
  /** Par pays, combien d'itinéraires de chaque genre. */
  countries: ReadonlyMap<string, Readonly<Record<TrailKind, number>>>;
  treks: Trek[];
  /** Par continent, ses pays où il y a des itinéraires. */
  zones: ReadonlyMap<TrailContinent, readonly string[]>;
}
/** Les plus réputés d'un pays, ou d'un continent. */
export interface TrailTops {
  walks: Trail[];
  skitours: Trail[];
}

const text = (value: unknown, most = 400): string => (typeof value === 'string' ? value.slice(0, most) : '');
const num = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const secure = (value: unknown): string => (text(value).startsWith('https://') ? text(value) : '');
const photoOf = (value: unknown): PlacePhoto | null => (Array.isArray(value) && value.length === 6 ? decodeCommonsPhoto(value as unknown as CommonsPhoto) : null);
const at = (latitude: unknown, longitude: unknown): GeoPoint => ({ latitude: num(latitude), longitude: num(longitude) });
const isPoint = (latitude: unknown, longitude: unknown): boolean => typeof latitude === 'number' && typeof longitude === 'number' && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
/** « IT » ; sans pays écrit, la France (ses lignes sont les plus anciennes). */
const land = (value: unknown): string => (/^[A-Z]{2}$/.test(text(value)) ? text(value) : 'FR');
const present = <T>(value: T | null): value is T => value !== null;

/** Ligne « polyline » (5 décimales) en points [lon, lat]. Une ligne abîmée s'arrête là où elle se lit encore. */
export function decodeLine(code: string): [number, number][] {
  const out: [number, number][] = [];
  let index = 0;
  const last = [0, 0];
  while (index < code.length) {
    for (const axis of [0, 1]) {
      let shift = 0;
      let value = 0;
      let byte = 0x20;
      while (byte >= 0x20) {
        if (index >= code.length || shift > 30) return out;
        byte = code.charCodeAt(index++) - 63;
        value |= (byte & 0x1f) << shift;
        shift += 5;
      }
      last[axis]! += value & 1 ? ~(value >> 1) : value >> 1;
    }
    out.push([last[1]! / 1e5, last[0]! / 1e5]);
  }
  return out;
}

export function readTrail(row: unknown): Trail | null {
  const r = list(row);
  if (r.length < 18 || !text(r[0]) || !text(r[2]) || num(r[4]) <= 0 || !isPoint(r[8], r[9])) return null;
  return {
    id: text(r[0]), kind: r[1] === 's' ? 'skitour' : 'walk', name: text(r[2]), town: text(r[3]), country: land(r[18]), base: text(r[19]) || text(r[3]), km: num(r[4]), up: num(r[5]), down: num(r[6]), top: num(r[7]),
    start: at(r[8], r[9]), loop: r[10] === 1, fame: num(r[11]), level: num(r[12]), minutes: num(r[13]), warning: num(r[14]), shape: text(r[15]), photo: photoOf(r[16]), photoOf: text(r[17]),
  };
}
export const readTrails = (json: unknown): Trail[] => list(json).map(readTrail).filter(present);

function readSight(row: unknown): TrailSight | null {
  const r = list(row);
  return text(r[0]) ? { name: text(r[0]), kind: text(r[1]), km: num(r[2]), point: at(r[3], r[4]), photo: photoOf(r[5]) } : null;
}

/** Un fichier de tracés contient toute une case : on n'y prend que celui qu'on regarde. */
export function readTrailDetail(json: unknown, id: string): TrailDetail | null {
  if (!json || typeof json !== 'object' || !Object.hasOwn(json, id)) return null;
  const r = list((json as Record<string, unknown>)[id]);
  const line = decodeLine(text(r[0], 60_000));
  if (line.length < 2) return null;
  return { line, profile: list(r[1]).map(num), sights: list(r[2]).map(readSight).filter(present), by: text(r[3]), site: secure(r[4]), text: text(r[5]), parking: text(r[6]) };
}

function readTrek(row: unknown): Trek | null {
  const r = list(row);
  if (r.length < 14 || !/^[a-z0-9-]+$/.test(text(r[0])) || !text(r[1])) return null;
  return {
    id: text(r[0]), name: text(r[1]), subtitle: text(r[2]), km: num(r[3]), up: num(r[4]), top: num(r[5]), loop: r[6] === 1 || r[6] === 2, back: r[6] === 2, from: text(r[7]), to: text(r[8]),
    photo: photoOf(r[9]), photoOf: text(r[10]), rights: r[11] === 1 || r[11] === 2 || r[11] === 3 ? r[11] : 0, start: at(r[12], r[13]), shape: text(r[14]),
    countries: list(r[15]).length ? list(r[15]).map(land) : ['FR'], base: text(r[16]) || text(r[7]),
  };
}

/** Le tracé exact de cet itinéraire appartient à qui l'a créé : seules ses haltes sont reliées. */
export const hidesLine = ({ rights }: Pick<Trek, 'rights'>): boolean => rights === 1 || rights === 2;

/** Le plus long tracé (5 000 km) tient dans la moitié. */
const MOST_TRACE = 400_000;
const BEDS = 'rbgchx';
function readStop(row: unknown): TrekStop | null {
  const r = list(row);
  if (!text(r[0])) return null;
  return {
    name: text(r[0]), kind: r[1] === 'r' || r[1] === 'l' ? r[1] : 'v', point: at(r[2], r[3]), km: num(r[4]), up: num(r[5]), down: num(r[6]), altitude: num(r[7]),
    beds: [...text(r[8])].filter((bed): bed is Bed => BEDS.includes(bed)), food: r[9] === 1, water: r[10] === 1, site: secure(r[11]),
  };
}

export function readTrekDetail(json: unknown): TrekDetail | null {
  const file = json as Record<string, unknown> | null;
  const trek = readTrek(file?.row);
  const stops = list(file?.haltes).map(readStop).filter(present);
  if (!file || !trek || stops.length < 2) return null;
  const line = !hidesLine(trek) && typeof file.trace === 'string' ? decodeLine(file.trace.slice(0, MOST_TRACE)) : [];
  return {
    trek, down: num(file.down), profile: list(file.profil).map(num), stops,
    passes: list(file.cols).map((row) => ({ altitude: num(list(row)[0]), name: text(list(row)[1]), km: num(list(row)[2]) })).filter(({ name }) => name),
    sights: list(file.vus).map(readSight).filter(present), line: line.length > 1 ? line : null,
  };
}

function readArea(row: unknown): NordicArea | null {
  const r = list(row);
  if (!/^[a-z0-9-]+$/.test(text(r[0])) || !text(r[1])) return null;
  const c = list(r[4]).map(num);
  return { id: text(r[0]), name: text(r[1]), point: at(r[2], r[3]), colors: [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0, c[3] ?? 0], named: num(r[5]), shape: text(r[7]), country: land(r[8]), base: text(r[9]) || text(r[1]) };
}
export const readNordicAreas = (json: unknown): NordicArea[] => list(json).map(readArea).filter(present);

export function readNordicDetail(json: unknown): NordicDetail | null {
  const file = json as { loops?: unknown; ways?: unknown } | null;
  const ways = list(file?.ways).map((row) => ({ line: decodeLine(text(list(row)[0], 20_000)), color: num(list(row)[1]) })).filter(({ line }) => line.length > 1);
  if (!ways.length) return null;
  return { ways, loops: list(file?.loops).map((row) => ({ name: text(list(row)[0]), color: num(list(row)[1]), km: num(list(row)[2]) })).filter(({ name }) => name) };
}

export function readTrailIndex(json: unknown): TrailIndex | null {
  const file = json as Record<string, unknown> | null;
  if (!file || !Array.isArray(file.cases) || !text(file.at)) return null;
  return {
    at: text(file.at), cells: new Set(file.cases.map((one) => text(one))), treks: list(file.grands).map(readTrek).filter(present),
    zones: new Map(TRAIL_CONTINENTS.map((zone) => [zone, list((file.zones as Record<string, unknown> | undefined)?.[zone]).map((one) => text(one)).filter((one) => /^[A-Z]{2}$/.test(one))])),
    countries: new Map(
      Object.entries(file.pays && typeof file.pays === 'object' ? file.pays : {})
        .filter(([code]) => /^[A-Z]{2}$/.test(code))
        .map(([code, row]) => [code, { walk: num(list(row)[0]), skitour: num(list(row)[1]), trek: num(list(row)[2]), nordic: num(list(row)[3]) }]),
    ),
  };
}

export function readTrailTops(json: unknown): TrailTops | null {
  const file = json as Record<string, unknown> | null;
  return file && Array.isArray(file.balades) ? { walks: readTrails(file.balades), skitours: readTrails(file.ski) } : null;
}

/** Ce que montre une liste : un pays (« IT »), ou un continent entier, écrit en toutes lettres (« AF » est l'Afghanistan). */
export const TRAIL_CONTINENTS = ['europe', 'amerique', 'asie', 'afrique', 'oceanie'] as const;
export type TrailContinent = (typeof TRAIL_CONTINENTS)[number];
export type TrailZone = TrailContinent | (string & {});
export const isTrailContinent = (zone: string): zone is TrailContinent => TRAIL_CONTINENTS.includes(zone as TrailContinent);
export const isTrailZone = (value: unknown): value is TrailZone => typeof value === 'string' && (isTrailContinent(value) || /^[A-Z]{2}$/.test(value));

export const TRAIL_CELL = 0.5;
export const trailCell = ({ latitude, longitude }: GeoPoint): string => `${Math.floor(latitude / TRAIL_CELL) * TRAIL_CELL}_${Math.floor(longitude / TRAIL_CELL) * TRAIL_CELL}`;

/** Les cases à moins de `km` d'un point. */
export function trailCells(point: GeoPoint, km: number, known: ReadonlySet<string>): string[] {
  const dLat = km / 111;
  const dLon = km / (111 * Math.max(0.2, Math.cos((point.latitude * Math.PI) / 180)));
  const out: string[] = [];
  for (let lat = Math.floor((point.latitude - dLat) / TRAIL_CELL); lat <= Math.floor((point.latitude + dLat) / TRAIL_CELL); lat += 1)
    for (let lon = Math.floor((point.longitude - dLon) / TRAIL_CELL); lon <= Math.floor((point.longitude + dLon) / TRAIL_CELL); lon += 1) {
      const name = `${lat * TRAIL_CELL}_${lon * TRAIL_CELL}`;
      if (known.has(name)) out.push(name);
    }
  return out;
}

/** Tout un continent : la première traversée de chaque pays, puis la deuxième… au lieu de trente traversées du même pays d'affilée. */
export function mixCountries(treks: readonly Trek[]): Trek[] {
  const seen = new Map<string, number>();
  const turn = treks.map(({ countries }) => {
    const count = seen.get(countries[0] ?? '') ?? 0;
    seen.set(countries[0] ?? '', count + 1);
    return count;
  });
  return treks.map((trek, index) => ({ trek, index })).sort((a, b) => turn[a.index]! - turn[b.index]! || a.index - b.index).map(({ trek }) => trek);
}

export interface NearTrail {
  trail: Trail;
  /** Mètres à vol d'oiseau jusqu'au départ. */
  away: number;
}

/** Autour d'un point : les plus connues d'abord, puis les plus proches. */
export function nearTrails(trails: readonly Trail[], point: GeoPoint, km: number): NearTrail[] {
  const score = ({ trail, away }: NearTrail) => trail.fame - away / 1000 / 2 + (trail.minutes || trail.level ? 4 : 0) + (trail.loop ? 2 : 0);
  return trails
    .map((trail) => ({ trail, away: haversineMeters(point, trail.start) }))
    .filter(({ away }) => away <= km * 1000)
    .sort((a, b) => score(b) - score(a) || a.away - b.away);
}

/** Temps de marche sans pause, en minutes : 4 km/h à plat, 300 m de montée ou 500 m de descente à l'heure (la règle des clubs alpins). */
export function walkMinutes(km: number, up: number, down: number): number {
  const flat = km / 4;
  const slope = up / 300 + down / 500;
  return Math.round(60 * (Math.max(flat, slope) + Math.min(flat, slope) / 2));
}

/** L'effort, calculé sur la longueur et la montée : 1 tranquille, 2 moyen, 3 soutenu, 4 très long. */
export function effortOf({ km, up }: Pick<Trail, 'km' | 'up'>): 1 | 2 | 3 | 4 {
  const size = km + up / 100;
  return size < 9 ? 1 : size < 17 ? 2 : size < 27 ? 3 : 4;
}

export type Sleeping = 'inside' | 'tent';
const SUITS: Readonly<Record<Sleeping, readonly Bed[]>> = { inside: ['r', 'g', 'h'], tent: ['c', 'r', 'b', 'g', 'x'] };
/** Jamais de nuit proposée si haut (ni bivouac au-dessus de 5 000 m, ni camp de sommet) : un sommet se monte et se redescend dans la journée. */
const NO_BIVOUAC = 5000;
const NO_NIGHT = 5300;
export const sleepsAt = (stop: TrekStop, how: Sleeping): boolean => stop.altitude <= NO_NIGHT && stop.beds.some((bed) => SUITS[how].includes(bed) && !(bed === 'x' && stop.altitude > NO_BIVOUAC));

export interface Stage {
  from: TrekStop;
  to: TrekStop;
  km: number;
  up: number;
  down: number;
  minutes: number;
}

const stageOf = (from: TrekStop, to: TrekStop): Stage => {
  const leg = { km: Math.round((to.km - from.km) * 10) / 10, up: to.up - from.up, down: to.down - from.down };
  return { from, to, ...leg, minutes: walkMinutes(leg.km, leg.up, leg.down) };
};

/** Proposé d'abord : un lit chaque soir, sauf si deux lits sont à plus de dix heures de marche l'un de l'autre. */
export function usualSleep(stops: readonly TrekStop[]): Sleeping {
  let last = stops[0]!;
  for (const [index, stop] of stops.entries())
    if (index === stops.length - 1 || sleepsAt(stop, 'inside')) {
      if (stageOf(last, stop).minutes > 600) return 'tent';
      last = stop;
    }
  return 'inside';
}

/** Le nombre de jours : de très sportif (9 h de marche) à tranquille (4 h), et le conseil (6 h). */
export function trekDays(stops: readonly TrekStop[], how: Sleeping): { least: number; advised: number; most: number } {
  const whole = stageOf(stops[0]!, stops[stops.length - 1]!).minutes / 60;
  const nights = stops.slice(1, -1).filter((stop) => sleepsAt(stop, how)).length;
  const days = (hours: number) => Math.min(nights + 1, Math.max(1, Math.round(whole / hours)));
  return { least: days(9), advised: days(6), most: days(4) };
}

/** Au-dessus de 3 000 m : pas plus de 500 m de plus d'une nuit à l'autre, et un repos tous les 1 000 m (recommandations médicales courantes). */
export const HIGH = 3000;
const NIGHT_GAIN = 500;
const REST_EVERY = 1000;
/** Une journée sans étape, pour s'habituer à l'altitude. */
export const isRest = (stage: Stage): boolean => stage.from === stage.to;

/** Ajoute les jours de repos qu'il faut avant de dormir plus haut ; à l'arrivée seulement si l'on vient de bien plus bas, ou d'un départ sans lit. */
function withRests(stages: readonly Stage[], how: Sleeping): Stage[] {
  const out: Stage[] = [];
  let high = Math.max(HIGH, stages[0]?.from.altitude ?? 0);
  let climbed = 0;
  stages.forEach((stage, index) => {
    const { from, to } = stage;
    const gain = index === stages.length - 1 ? 0 : to.altitude - high;
    if (gain <= 0) return void out.push(stage);
    const rests = Math.max(Math.ceil(gain / NIGHT_GAIN) - 1, climbed + gain > REST_EVERY ? 1 : 0);
    const before = from.altitude >= HIGH - NIGHT_GAIN && (index > 0 || sleepsAt(from, how));
    const pause = Array.from({ length: rests }, () => stageOf(before ? from : to, before ? from : to));
    out.push(...(before ? [...pause, stage] : [stage, ...pause]));
    climbed = rests ? (before ? gain : 0) : climbed + gain;
    high = to.altitude;
  });
  return out;
}

/** Les jours de marche conseillés : en altitude, des étapes plus courtes évitent des jours de repos. */
export function advisedDays(stops: readonly TrekStop[], how: Sleeping): number {
  const { advised, most } = trekDays(stops, how);
  if (advised > 30 || !stops.some(({ altitude }) => altitude > HIGH + NIGHT_GAIN)) return advised;
  let best = { days: advised, total: Infinity };
  for (let days = advised; days <= Math.min(most, advised + 8); days += 1) {
    const total = planStages(stops, days, how)?.length ?? Infinity;
    if (total <= best.total) best = { days, total };
    // Sans repos, marcher moins chaque jour n'apporte rien.
    if (total === days) break;
  }
  return best.days;
}

/** Découpe la traversée en `days` étapes de durée voisine ; chaque soir, un endroit où dormir, et des jours de repos en plus en haute altitude. `null` : impossible. */
export function planStages(stops: readonly TrekStop[], days: number, how: Sleeping): Stage[] | null {
  const halts = stops.filter((stop, index) => index === 0 || index === stops.length - 1 || sleepsAt(stop, how));
  const last = halts.length - 1;
  if (days < 1 || days > last) return null;
  const legs = (i: number, j: number) => walkMinutes(halts[j]!.km - halts[i]!.km, halts[j]!.up - halts[i]!.up, halts[j]!.down - halts[i]!.down);
  const goal = legs(0, last) / days;
  // Toutes les durées utiles d'un coup : un sentier de deux mois se recalcule à chaque appui.
  const reach = halts.map((_, j) => {
    const row: number[] = [];
    for (let i = j - 1; i >= 0; i -= 1) {
      row.push(legs(i, j));
      if (row[row.length - 1]! > goal * 3 && row.length > 1) break;
    }
    return row;
  });
  // cost[j] : le meilleur découpage jusqu'à la halte j en d étapes.
  let cost = halts.map((_, j) => (j === 0 ? 0 : Infinity));
  const back: number[][] = [];
  for (let d = 1; d <= days; d += 1) {
    const next = halts.map(() => Infinity);
    const from = halts.map(() => -1);
    for (let j = d; j <= last; j += 1) {
      const row = reach[j]!;
      for (let i = j - 1; i >= d - 1; i -= 1) {
        if (cost[i] === Infinity) continue;
        const leg = row[j - i - 1] ?? legs(i, j);
        // Trop loin en arrière : les étapes ne feront que s'allonger.
        if (leg > goal * 3 && next[j] !== Infinity) break;
        // À durée égale, un refuge ou un gîte avec de quoi manger.
        // En haute altitude, d'abord l'endroit qui ne fait pas dormir beaucoup plus haut que la veille.
        const jump = j === last ? 0 : Math.max(0, halts[j]!.altitude - Math.max(HIGH, halts[i]!.altitude) - NIGHT_GAIN);
        const total = cost[i]! + (leg - goal) ** 2 + jump * 60 - (halts[j]!.food ? 200 : 0);
        if (total < next[j]!) {
          next[j] = total;
          from[j] = i;
        }
      }
    }
    cost = next;
    back.push(from);
  }
  if (cost[last] === Infinity) return null;
  const out: Stage[] = [];
  for (let d = days, j = last; d >= 1; d -= 1) {
    const i = back[d - 1]![j]!;
    out.unshift(stageOf(halts[i]!, halts[j]!));
    j = i;
  }
  return withRests(out, how);
}

/** Ce que l'on trouve entre deux haltes : où se ravitailler, où prendre de l'eau. */
export function alongStage(stops: readonly TrekStop[], stage: Stage): { food: string[]; water: string[] } {
  const inside = stops.filter(({ km }) => km > stage.from.km && km <= stage.to.km);
  return { food: inside.filter(({ food }) => food).map(({ name }) => name), water: inside.filter(({ water }) => water).map(({ name }) => name) };
}

/** Recherche par nom, commune ou sous-titre ; tous les mots doivent y être. */
export function matchesTrail(words: string, ...fields: string[]): boolean {
  const field = normalizeSearch(fields.join(' ').replace(/®/g, '')).replace(/\bgr (?=[rg]?\d)/g, 'gr');
  return normalizeSearch(words.replace(/®/g, '')).replace(/\bgr (?=[rg]?\d)/g, 'gr').split(' ').filter(Boolean).every((word) => field.includes(word));
}

/** Le tracé au format des applis de carte et des montres. Aucune donnée sur la personne. */
export function gpxOf(name: string, line: readonly (readonly [number, number])[]): string {
  const safe = name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const points = line.map(([lon, lat]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="BagaGang" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${safe}</name><trkseg>${points}</trkseg></trk></gpx>\n`;
}

/** Durée écrite pour une personne : au quart d'heure, jamais « 0 h ». */
export function roundedMinutes(minutes: number): number {
  return Math.max(15, Math.round(minutes / 15) * 15);
}
