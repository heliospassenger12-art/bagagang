/**
 * Le radar des trains : où est chaque train de la SNCF en ce moment.
 *
 * La SNCF publie l'heure de chaque train dans chaque gare, retards compris, jamais sa position. On la CALCULE : entre deux
 * gares, il avance sur les rails connus (`rails.ts`), à la vitesse de la ligne. L'écran le dit toujours, et un train que
 * l'on ne sait pas placer n'est pas montré.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import type { ReportedTrip, TripFeed } from './gtfsRealtime';
import { kmBetween } from './journey';
import { timeShare, type JourneyPoint } from './journeyPath';
import { reachKm, type RadarView } from './radarView';
import { railRoute, stationByCode, type Rails } from './rails';

export type TrainFamily = 'inoui' | 'ouigo' | 'lyria' | 'ice' | 'intercites' | 'night' | 'train' | 'ter' | 'tramTrain' | 'shuttle' | 'other';

/** Telles que la SNCF les écrit dans ses arrêts : « StopPoint:OCETGV INOUI-87547000 ». */
const FAMILIES: ReadonlyMap<string, TrainFamily> = new Map([
  ['TGV INOUI', 'inoui'],
  ['OUIGO', 'ouigo'],
  ['Lyria', 'lyria'],
  ['ICE', 'ice'],
  ['INTERCITES', 'intercites'],
  ['INTERCITES de nuit', 'night'],
  ['Train', 'train'],
  ['Train TER', 'ter'],
  ['TramTrain', 'tramTrain'],
  ['Navette', 'shuttle'],
]);
/** Ils prennent les lignes à grande vitesse. */
const FAST: ReadonlySet<TrainFamily> = new Set(['inoui', 'ouigo', 'lyria', 'ice']);
const CLASSIC: ReadonlySet<TrainFamily> = new Set(['intercites', 'night', 'train']);

/** Trois sortes de trains, trois couleurs sur la carte. */
export type TrainGroup = 'fast' | 'classic' | 'regional';
export const TRAIN_GROUPS: readonly TrainGroup[] = ['fast', 'classic', 'regional'];

export function trainGroup({ family }: Pick<RadarTrain, 'family'>): TrainGroup {
  if (FAST.has(family)) return 'fast';
  return CLASSIC.has(family) ? 'classic' : 'regional';
}

/** Un arrêt en gare : heures du moment, retard compris (ms). */
export interface TrainCall {
  code: string;
  /** Nom de la gare, tel que la SNCF l'écrit (voir `stationName`). */
  name: string;
  lat: number;
  lon: number;
  arrives: number;
  departs: number;
  /** Minutes de retard annoncées à cet arrêt. */
  late: number;
}

export interface RadarTrain {
  id: string;
  family: TrainFamily;
  number: string;
  /** Ses gares dans l'ordre, de la première à la dernière. */
  calls: readonly TrainCall[];
}

/** « OCESN5190F1187_F:OUI:… » : le train 5190. La lettre dit s'il roule sur des rails (F) ou sur la route (R : un car). */
const TRAIN = /^OCE[A-Z]{2}(\d{1,6})F/;
const STATION = /(\d{8})$/;
const FAMILY = /^StopPoint:OCE(.+)-\d{8}$/;

function familyOf({ stops }: ReportedTrip): TrainFamily {
  for (const { stopId } of stops) {
    const family = FAMILIES.get(FAMILY.exec(stopId)?.[1] ?? '');
    if (family) return family;
  }
  return 'other';
}

/** `null` : une gare inconnue au départ ou à l'arrivée, ou des heures qui se contredisent. */
function callsOf({ stops }: ReportedTrip, rails: Rails): TrainCall[] | null {
  const calls: TrainCall[] = [];
  for (const [i, { stopId, arrival, departure }] of stops.entries()) {
    const station = stationByCode(rails, STATION.exec(stopId)?.[1] ?? '');
    if (!station) {
      if (i === 0 || i === stops.length - 1) return null;
      continue;
    }
    const said = arrival ?? departure;
    if (!said) continue;
    const arrives = said.at * 1000;
    const departs = Math.max(arrives, (departure ?? said).at * 1000);
    const before = calls[calls.length - 1];
    if (before && arrives < before.departs) return null;
    if (before?.code === station.code) before.departs = departs;
    else calls.push({ code: station.code, name: station.name, lat: station.lat, lon: station.lon, arrives, departs, late: Math.round(said.delay / 60) });
  }
  return calls.length > 1 ? calls : null;
}

/** Les trains du relevé. Ni les cars, ni les trains supprimés. */
export function readTrains({ trips }: TripFeed, rails: Rails): RadarTrain[] {
  const trains = new Map<string, RadarTrain>();
  for (const trip of trips) {
    const number = TRAIN.exec(trip.id)?.[1];
    const id = `${number}-${trip.day ?? ''}`;
    if (!number || trains.has(id)) continue;
    const calls = callsOf(trip, rails);
    if (calls) trains.set(id, { id, family: familyOf(trip), number, calls });
  }
  return [...trains.values()];
}

// ---------------------------------------------------------------------------
// Où il en est
// ---------------------------------------------------------------------------

export interface TrainMoment {
  /** Rang de la dernière gare atteinte. */
  at: number;
  /** Il y est encore à quai. */
  stopped: boolean;
}

/** `null` : pas encore parti, ou déjà arrivé. */
export function trainMoment({ calls }: RadarTrain, now: number): TrainMoment | null {
  if (now < calls[0].departs || now >= calls[calls.length - 1].arrives) return null;
  let at = 0;
  while (calls[at + 1].arrives <= now) at++;
  return { at, stopped: now < calls[at].departs };
}

/** À peu près où il est (tout droit entre deux gares) : assez pour savoir s'il est à l'écran. */
export function roughSpot(train: RadarTrain, now: number): { lon: number; lat: number } | null {
  const moment = trainMoment(train, now);
  if (!moment) return null;
  const [a, b] = [train.calls[moment.at], train.calls[moment.at + 1]];
  const share = moment.stopped ? 0 : (now - a.departs) / Math.max(1, b.arrives - a.departs);
  return { lon: a.lon + (b.lon - a.lon) * share, lat: a.lat + (b.lat - a.lat) * share };
}

/** Sans rails connus entre deux gares voisines, tout droit ; plus loin, on ne sait pas où il est. */
const STRAIGHT_KM = 30;
/** Aucun train ne va plus vite : les heures sont fausses. */
const TOP_KMH = 380;

const place = ({ lat, lon }: TrainCall) => ({ latitude: lat, longitude: lon });

/** D'une gare à la suivante. */
function leg(rails: Rails, family: TrainFamily, a: TrainCall, b: TrainCall): JourneyPoint[] | null {
  const [start, ms] = [a.departs, b.arrives - a.departs];
  const route = railRoute(rails, a.code, b.code, { highSpeed: FAST.has(family) });
  const km = route?.km ?? kmBetween(place(a), place(b));
  // Les heures sont à la minute près : on en laisse une de marge.
  if (km / ((ms + 60_000) / 3_600_000) > TOP_KMH) return null;
  if (!route) return km > STRAIGHT_KM ? null : [[a.lon, a.lat, 0, start], [b.lon, b.lat, 0, b.arrives]];
  const whole = route.seconds[route.seconds.length - 1] || 1;
  return route.points.map(([lon, lat], i) => [lon, lat, 0, Math.round(start + ms * timeShare(route.seconds[i] / whole))]);
}

/** Rangs des trajets de gare en gare qu'il fait entre ces deux instants. */
export function legsBetween({ calls }: RadarTrain, from: number, until: number): readonly number[] {
  const legs: number[] = [];
  for (let i = 0; i + 1 < calls.length; i++) if (calls[i + 1].departs >= from && calls[i].departs <= until) legs.push(i);
  return legs;
}

/** Son chemin daté sur ces trajets-là ; `null` : l'un d'eux ne se place pas. Il attend dans chaque gare. */
export function trainTrack(rails: Rails, { family, calls }: RadarTrain, legs: readonly number[]): JourneyPoint[] | null {
  const track: JourneyPoint[] = [];
  for (const i of legs) {
    const points = leg(rails, family, calls[i], calls[i + 1]);
    if (!points) return null;
    for (const point of points) track.push(point);
  }
  return track.length > 1 ? track : null;
}

/**
 * Tout son voyage, de la première gare à la dernière ; si un bout ne se place pas, seulement ce que l'on connaît autour de
 * l'endroit où il est (`here` : rang de la dernière gare atteinte). `null` : on ne sait pas où il est.
 */
export function wholeTrack(rails: Rails, train: RadarTrain, here: number): JourneyPoint[] | null {
  const legs = train.calls.slice(1).map((call, i) => leg(rails, train.family, train.calls[i], call));
  if (!legs[here]) return null;
  let [first, last] = [here, here];
  while (legs[first - 1]) first--;
  while (legs[last + 1]) last++;
  return legs.slice(first, last + 1).flatMap((points) => points ?? []);
}

/**
 * Le même chemin avec moins de points : à chaque instant, le véhicule reste à moins de `metres` de sa vraie place. De loin,
 * des centaines de trains passent alors sans effort.
 */
export function lightTrack(track: readonly JourneyPoint[], metres: number): JourneyPoint[] {
  const kept = new Uint8Array(track.length);
  kept[0] = kept[track.length - 1] = 1;
  const wide = Math.cos(((track[0]?.[1] ?? 0) * Math.PI) / 180);
  const limit = metres / 111_195;
  const pile: [number, number][] = [[0, track.length - 1]];
  for (let part = pile.pop(); part; part = pile.pop()) {
    const [from, to] = part;
    const [a, b] = [track[from], track[to]];
    let far = limit;
    let worst = -1;
    for (let i = from + 1; i < to; i++) {
      const share = b[3] > a[3] ? (track[i][3] - a[3]) / (b[3] - a[3]) : 0;
      const away = Math.hypot((track[i][0] - a[0] - (b[0] - a[0]) * share) * wide, track[i][1] - a[1] - (b[1] - a[1]) * share);
      if (away > far) [far, worst] = [away, i];
    }
    if (worst < 0) continue;
    kept[worst] = 1;
    pile.push([from, worst], [worst, to]);
  }
  return track.filter((_point, i) => kept[i]);
}

// ---------------------------------------------------------------------------
// Ce que l'on montre
// ---------------------------------------------------------------------------

/** De plus loin, les régionaux attendent qu'on s'approche : des centaines de trains se recouvriraient. */
export const ALL_TRAINS_ZOOM = 5.4;
const MOST = 260;

/** Les trains en route à l'écran, les grandes lignes d'abord, puis les plus proches du milieu. */
export function trainsInView(trains: readonly RadarTrain[], view: RadarView, now: number, most = MOST): RadarTrain[] {
  const middle = { latitude: view.lat, longitude: view.lon };
  const reach = reachKm(view);
  return trains
    .flatMap((train) => {
      const main = trainGroup(train) !== 'regional';
      if (!main && view.zoom < ALL_TRAINS_ZOOM) return [];
      const spot = roughSpot(train, now);
      const away = spot ? kmBetween(middle, { latitude: spot.lat, longitude: spot.lon }) : Infinity;
      return away <= reach ? [{ train, rank: away + (main ? 0 : 100_000) }] : [];
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, most)
    .map(({ train }) => train);
}

/** De quoi avancer jusqu'à la prochaine fois que l'on regarde l'heure, et bien au-delà. */
const AHEAD_MS = 6 * 60_000;

/** Les chemins montrés. Celui qui n'a pas changé reste le MÊME objet : la carte n'y touche pas. */
export type TrackBook = ReadonlyMap<string, { key: string; track: readonly JourneyPoint[] }>;

const round = ([lon, lat, metres, at]: JourneyPoint): JourneyPoint => [Math.round(lon * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5, metres, at];

/** Le bout de chemin que chaque train va faire, au détail près que l'on voit à l'écran (`metres`). */
export function nextTracks(before: TrackBook, rails: Rails, trains: readonly RadarTrain[], now: number, metres: number): TrackBook {
  const book = new Map<string, { key: string; track: readonly JourneyPoint[] }>();
  for (const train of trains) {
    const legs = legsBetween(train, now, now + AHEAD_MS);
    const key = [metres, ...legs.flatMap((i) => [i, train.calls[i].departs, train.calls[i + 1].arrives])].join();
    const known = before.get(train.id);
    const track = known?.key === key ? known.track : trainTrack(rails, train, legs);
    if (track) book.set(train.id, known?.key === key ? known : { key, track: lightTrack(track, metres).map(round) });
  }
  return book;
}

/** Où il en est, pour sa fiche ; `null` : pas parti, ou arrivé. */
export interface TrainNews {
  from: TrainCall;
  to: TrainCall;
  /** Il est à quai dans cette gare. */
  standing: TrainCall | null;
  next: TrainCall;
  /** Minutes de retard au prochain arrêt. */
  late: number;
  /** Part du temps de trajet déjà passée, de 0 à 1. */
  share: number;
}

export function trainNews(train: RadarTrain, now: number): TrainNews | null {
  const moment = trainMoment(train, now);
  if (!moment) return null;
  const { calls } = train;
  const [from, to, next] = [calls[0], calls[calls.length - 1], calls[moment.at + 1]];
  return { from, to, standing: moment.stopped ? calls[moment.at] : null, next, late: next.late, share: (now - from.departs) / (to.arrives - from.departs) };
}
