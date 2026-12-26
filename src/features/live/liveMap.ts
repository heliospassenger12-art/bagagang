/**
 * Ce que montrent la carte « En direct » et le plan des lignes, calculé à part des écrans (aucun composant ici, tout
 * est testé) : quels véhicules, quelles lignes, quels arrêts, et les prochains départs rangés par destination.
 */
import {
  ageOf, destinationOf, freshnessOf, headingTo, locate, lookOf, mainWays, metresBetween, samePlace, sameText, stopsNear, tracksOf,
  type LineLook, type LiveFleet, type LiveKind, type LiveLine, type LivePlan, type LiveVehicle, type LiveWay, type LonLat,
} from '@/domain/liveTransit';
import { minutesUntil, type StopCall } from '@/domain/stopTimes';
import type { EarthLine, EarthStop, EarthVehicle } from '@/earth/protocol';

export type LiveFilter = LiveKind | 'all';

/** Ce que la personne regarde de près : une ligne, ou le chemin précis d'un véhicule. */
export interface LiveFocus {
  line: LiveLine;
  way: LiveWay | null;
}

/** Heure des positions : celle du réseau (secondes) et le temps passé depuis (secondes). */
export interface FeedClock {
  at: number | null;
  since: number;
}

/** Les véhicules à montrer : ceux qui sont en route. `keep`, celui qu'on a choisi, reste là même quand le tri change. */
export function shownVehicles(fleet: LiveFleet, filter: LiveFilter, line: LiveLine | null, keep: string | null, clock: FeedClock): LiveVehicle[] {
  return [...fleet.values()].filter((one) => {
    if (one.parked || freshnessOf(ageOf(one.report, clock.at, clock.since)) === null) return false;
    if (one.id === keep) return true;
    if (line) return one.line === line;
    return filter === 'all' || lookOf(one.line).kind === filter;
  });
}

/** Ce que le moteur sait dessiner : un funiculaire y a la forme d'un tram. */
const SHAPES: Record<LiveKind, EarthVehicle['kind']> = { bus: 'bus', tram: 'tram', metro: 'metro', train: 'train', funicular: 'tram', cable: 'tram', boat: 'boat' };

/** Un véhicule, comme la carte veut le recevoir. `note` : « en direct », ou l'âge de sa position. */
export function earthVehicle(plan: LivePlan, vehicle: LiveVehicle, clock: FeedClock, note: (age: number | null) => { text: string; live: boolean }): EarthVehicle {
  const { report, path } = vehicle;
  const look = lookOf(vehicle.line, report.routeId);
  const age = ageOf(report, clock.at, clock.since);
  const [lon, lat] = path ? path[path.length - 1] : [report.lon, report.lat];
  const { text, live } = note(age);
  return {
    id: vehicle.id,
    lon,
    lat,
    heading: vehicle.heading,
    kind: SHAPES[look.kind],
    line: look.name,
    color: look.color,
    textColor: look.textColor,
    freshness: freshnessOf(age) ?? 0,
    path,
    ms: vehicle.ms,
    label: destinationOf(plan, vehicle) ?? '',
    note: text,
    live,
  };
}

/** Sans rien de choisi : trams, métros et bateaux. Des lignes de bus, il y en a trop. */
const usualLines = (plan: LivePlan, filter: LiveFilter) => plan.lines.filter((line) => line.kind !== 'bus' && (filter === 'all' || line.kind === filter));

/**
 * Les lignes à dessiner. La nuit, tout le réseau s'allume ; le jour, seule la ligne choisie brille.
 * `others` (plan des lignes) : quand une ligne est choisie, les autres restent, en traits fins.
 */
export function drawnLines(plan: LivePlan, filter: LiveFilter, focus: LiveFocus | null, night: boolean, others = false): EarthLine[] {
  const draw = (line: LiveLine, ways: readonly LiveWay[], width: number, glow: boolean) =>
    ways.flatMap((way) => tracksOf(way).map(({ points }, i) => ({ id: i ? `${way.id}+${i}` : way.id, points, color: line.color, width, glow })));
  const usual = usualLines(plan, filter);
  if (!focus) return usual.flatMap((line) => draw(line, mainWays(line), others ? 4.5 : 3.5, night));
  // La ligne choisie en dernier : elle passe au-dessus des autres.
  const around = others ? usual.filter((line) => line !== focus.line).flatMap((line) => draw(line, mainWays(line), 2.2, night)) : [];
  return [...around, ...draw(focus.line, focus.way ? [focus.way] : mainWays(focus.line), 6, true)];
}

/** De quoi cadrer une ligne : ses arrêts ; son tracé quand la source ne les donne pas. */
export function linePoints(plan: LivePlan, line: LiveLine, most: number): LonLat[] {
  const ways = mainWays(line).slice(0, most);
  const stops = ways.flatMap((way) => way.stops.map((index): LonLat => [plan.stops[index].lon, plan.stops[index].lat]));
  return stops.length > 1 ? stops : ways.flatMap((way) => tracksOf(way).flatMap(({ points }) => points));
}

/** Sur un écran, un doigt vise à peu près à cette distance (points). */
const REACH = 18;
/** Mètres par point d'écran, à ce zoom et cette latitude. */
const metresPerPoint = (zoom: number, lat: number) => (40_075_017 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);

/**
 * La ligne que l'on vient de toucher, la plus proche du doigt. Plusieurs lignes partagent souvent la même voie :
 * toucher encore au même endroit passe à la suivante.
 */
export function touchedLine(lines: readonly LiveLine[], at: { lon: number; lat: number; zoom: number }, chosen: LiveLine | null): LiveLine | null {
  const reach = Math.max(12, REACH * metresPerPoint(at.zoom, at.lat));
  const near = lines
    .map((line) => ({ line, away: Math.min(...mainWays(line).flatMap((way) => tracksOf(way).map((track) => locate(track, [at.lon, at.lat]).away))) }))
    .filter(({ away }) => away <= reach);
  const place = near.findIndex(({ line }) => line === chosen);
  if (place >= 0) return near[(place + 1) % near.length].line;
  return near.reduce<(typeof near)[number] | null>((best, one) => (!best || one.away < best.away - 1 ? one : best), null)?.line ?? null;
}

const stopId = (index: number) => String(index);
const NEAR = { count: 70, metres: 1300 };

/** Les arrêts : ceux des lignes dessinées, puis tous ceux du quartier regardé. `marked` : toujours nommés. */
export function drawnStops(plan: LivePlan, filter: LiveFilter, focus: LiveFocus | null, near: LonLat, marked: readonly (number | null)[]): EarthStop[] {
  const out = new Map<number, EarthStop>();
  const add = (index: number, rank: 0 | 1 | 2, color?: string) => {
    const known = out.get(index);
    const { name, lon, lat } = plan.stops[index];
    // Desservi par deux lignes de couleurs différentes : couleur neutre.
    if (known) out.set(index, { ...known, rank: Math.max(known.rank ?? 0, rank) as 0 | 1 | 2, color: known.color === color ? color : undefined });
    else out.set(index, { id: stopId(index), name, lon, lat, rank, color });
  };
  for (const line of focus ? [focus.line] : usualLines(plan, filter)) {
    const ways = focus?.way ? [focus.way] : mainWays(line);
    // Les terminus d'une ligne choisie s'écrivent en premier.
    const ends = new Set(focus ? ways.slice(0, 2).flatMap(({ stops }) => (stops.length ? [stops[0], stops[stops.length - 1]] : [])) : []);
    for (const index of new Set(ways.flatMap((way) => way.stops))) add(index, ends.has(index) ? 2 : 1, line.color);
  }
  for (const { stop } of stopsNear(plan, near, NEAR.count, NEAR.metres)) if (!out.has(stop.index)) add(stop.index, 0);
  for (const index of marked) if (index !== null) add(index, 2, out.get(index)?.color);
  // Le tram et le bus d'une même place : chacun son point, un seul nom écrit (celui qui compte le plus).
  const named = new Set<number>();
  return [...out]
    .sort(([, a], [, b]) => (b.rank ?? 0) - (a.rank ?? 0))
    .map(([index, stop]) => {
      const place = samePlace(plan, index);
      const again = place.some((one) => named.has(one));
      named.add(index);
      return again && stop.rank === 0 ? { ...stop, name: '' } : stop;
    });
}

const CELL = { lon: 0.0045, lat: 0.0032 };
/** L'endroit regardé, à ~350 m près : on ne cherche d'autres arrêts qu'en changeant de case. */
export const cellOf = ([lon, lat]: LonLat): LonLat => [Math.round(lon / CELL.lon) * CELL.lon, Math.round(lat / CELL.lat) * CELL.lat];

export interface DepartureTime {
  minutes: number;
  at: number;
  live: boolean;
  tripId: string | null;
}

export interface Departure {
  key: string;
  line: LineLook;
  lineId: string | null;
  to: string;
  times: DepartureTime[];
}

/**
 * Les prochains passages, réunis par ligne et destination, du plus proche au plus lointain. `running` : pour un réseau qui
 * ne dit pas quelles heures sont calculées en temps réel, ce sont celles des véhicules que l'on voit rouler.
 */
export function departures(plan: LivePlan, calls: readonly StopCall[], now: number, running: LiveFleet | null = null, most = 3): Departure[] {
  const out: Departure[] = [];
  for (const call of calls) {
    const line = (call.lineId !== null && plan.lineById.get(call.lineId)) || null;
    const end = call.end ? plan.stopByQuay.get(call.end) : undefined;
    const said = call.destination ?? (end === undefined ? '' : headingTo(plan, line, end));
    // La destination écrite proprement par le plan, quand c'est la même.
    const to = line?.ways.find((way) => sameText(way.to, said))?.to ?? plan.spell(said);
    const key = `${call.lineId}/${to}`;
    const live = call.live || (running !== null && vehicleOfTrip(running, call.tripId) !== null);
    const time = { minutes: minutesUntil(call.at, now), at: call.at, live, tripId: call.tripId };
    const known = out.find((one) => one.key === key);
    if (!known) out.push({ key, line: lookOf(line, call.lineId), lineId: line?.id ?? null, to, times: [time] });
    else if (known.times.length < most) known.times.push(time);
  }
  return out;
}

/** Le véhicule qui fera ce passage, s'il est sur la carte. */
export function vehicleOfTrip(fleet: LiveFleet, tripId: string | null): LiveVehicle | null {
  if (tripId === null) return null;
  for (const vehicle of fleet.values()) if (vehicle.report.tripId === tripId) return vehicle;
  return null;
}

/** Le véhicule le plus proche d'un endroit, et sa distance : la nuit, il n'y en a souvent aucun à l'écran. */
export function nearestVehicle(vehicles: readonly LiveVehicle[], from: LonLat): { vehicle: LiveVehicle; metres: number } | null {
  let best: { vehicle: LiveVehicle; metres: number } | null = null;
  for (const vehicle of vehicles) {
    const metres = metresBetween(from, [vehicle.report.lon, vehicle.report.lat]);
    if (!best || metres < best.metres) best = { vehicle, metres };
  }
  return best;
}

export interface LineTraffic {
  to: string;
  vehicles: LiveVehicle[];
}

/** Les véhicules d'une ligne, réunis par destination ; dans chacune, le plus proche de `from` d'abord. */
export function lineTraffic(plan: LivePlan, vehicles: readonly LiveVehicle[], line: LiveLine, from: LonLat): LineTraffic[] {
  const out = new Map<string, LiveVehicle[]>();
  for (const vehicle of vehicles) {
    if (vehicle.line !== line) continue;
    const to = destinationOf(plan, vehicle) ?? '';
    out.set(to, [...(out.get(to) ?? []), vehicle]);
  }
  const away = ({ report }: LiveVehicle) => metresBetween(from, [report.lon, report.lat]);
  return [...out]
    .map(([to, mine]) => ({ to, vehicles: mine.sort((a, b) => away(a) - away(b)) }))
    .sort((a, b) => b.vehicles.length - a.vehicles.length || a.to.localeCompare(b.to, 'fr'));
}
