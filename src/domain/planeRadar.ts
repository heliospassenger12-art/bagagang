/**
 * Le radar des avions : où est chaque avion de ligne en ce moment.
 *
 * Ces positions sont VRAIES : un avion dit lui-même où il est, des passionnés l'écoutent, adsb.lol réunit leurs relevés. On les
 * rejoue avec un peu de retard (`DELAY_MS`) : l'avion glisse d'une position reçue à la suivante, et attend à la dernière.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { kmBetween } from './journey';
import { alongEarth, cruise, spotAt, type JourneyPoint } from './journeyPath';
import { onScreen, type RadarView } from './radarView';
import type { WorldAirport, WorldAirports } from './worldAirports';

const RAD = Math.PI / 180;
const METRES_PER_DEGREE = 111_195;

/** Un angle ramené entre −180 et 180. */
const around = (degrees: number) => ((((degrees % 360) + 540) % 360) + 360) % 360 - 180;
const placeOf = ({ lon, lat }: { lon: number; lat: number }) => ({ latitude: lat, longitude: lon });
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

// ---------------------------------------------------------------------------
// Ce que l'on demande
// ---------------------------------------------------------------------------

/** Le monde en cases de 2° sur 3° (environ 200 km) : c'est tout ce que le service apprend de ce que l'on regarde. */
export interface PlaneCell {
  row: number;
  column: number;
}
const CELL = { lat: 2, lon: 3 };
/** Le service donne les avions jusqu'à 250 milles marins (463 km) du milieu de la case. */
export const CELL_MILES = 250;
/** Au bord d'une case, un petit geste ne redemande pas tout. */
const STAY = 1.4;

export const cellCenter = ({ row, column }: PlaneCell) => ({ lat: row * CELL.lat, lon: column * CELL.lon });

/** La case regardée ; la même qu'avant tant qu'on n'en est pas vraiment sorti. */
export function nextCell(before: PlaneCell | null, { lon, lat }: { lon: number; lat: number }): PlaneCell {
  if (before) {
    const middle = cellCenter(before);
    if (Math.abs(lat - middle.lat) <= (CELL.lat / 2) * STAY && Math.abs(around(lon - middle.lon)) <= (CELL.lon / 2) * STAY) return before;
  }
  const row = Math.max(-42, Math.min(42, Math.round(lat / CELL.lat)));
  const column = Math.round(around(lon) / CELL.lon);
  // 180° est aussi −180° ; et jamais « −0 », qui ferait une autre adresse.
  return { row: row + 0, column: column === 60 ? -60 : column + 0 };
}

// ---------------------------------------------------------------------------
// Lire
// ---------------------------------------------------------------------------

/** Les noms du fichier `public/radar/planes.json`, GÉNÉRÉ par `docs/radar/avions.py`. */
export interface PlaneNames {
  /** « AFR » : Air France. */
  airlines: ReadonlyMap<string, string>;
  /** « A20N » : Airbus A320neo. */
  types: ReadonlyMap<string, string>;
}

const names = (value: unknown): ReadonlyMap<string, string> =>
  new Map(Object.entries((value ?? {}) as Record<string, unknown>).filter((pair): pair is [string, string] => typeof pair[1] === 'string' && pair[1] !== ''));

/** `null` : ce n'est pas le fichier attendu. */
export function readPlaneNames(json: unknown): PlaneNames | null {
  const { v, airlines, types } = (json ?? {}) as Record<string, unknown>;
  const read = { airlines: names(airlines), types: names(types) };
  return v === 1 && read.airlines.size > 0 && read.types.size > 0 ? read : null;
}

export interface RadarPlane {
  /** Le numéro de son émetteur, le même pendant tout le vol. */
  id: string;
  /** « LGL3783 » : son nom à la radio. */
  callsign: string;
  airline: string;
  model: string;
  lon: number;
  lat: number;
  metres: number;
  /** Au sol, puis en hauteur (mètres par seconde). */
  speed: number;
  climb: number;
  /** Où il va (0 = nord) ; `null` : il ne le dit pas. */
  heading: number | null;
  /** Quand il était là (ms). */
  at: number;
}

const HEX = /^[0-9a-f]{6}$/;
/** Trois lettres de compagnie, puis un numéro. Un avion privé, lui, donne son immatriculation. */
const CALLSIGN = /^([A-Z]{3})\d[0-9A-Z]{0,4}$/;
const FOOT = 0.3048;
const KNOT = 1852 / 3600;
/** Entendu il y a plus longtemps (secondes) : on ne sait plus où il est. */
const OLD = 60;
/** Plus lent (m/s), il ne vole pas. */
const SLOWEST = 30;

function planeOf(row: unknown, { airlines, types }: PlaneNames, read: number): RadarPlane | null {
  const { hex, flight, r, t, dbFlags, alt_baro: height, gs, track, baro_rate: rate, geom_rate: rate2, lat, lon, seen_pos: seen } = (row ?? {}) as Record<string, unknown>;
  const callsign = typeof flight === 'string' ? flight.trim() : '';
  const airline = airlines.get(CALLSIGN.exec(callsign)?.[1] ?? '');
  const model = types.get(String(t));
  if (typeof hex !== 'string' || !HEX.test(hex) || !airline || !model || r === callsign) return null;
  // Militaire, ou propriétaire qui demande à ne pas être suivi : on le respecte.
  if (dbFlags) return null;
  // Au sol, la hauteur s'écrit « ground ».
  if (!isNumber(height) || height > 60_000 || !isNumber(lat) || !isNumber(lon) || Math.abs(lat) > 89 || Math.abs(lon) > 180) return null;
  const age = isNumber(seen) && seen >= 0 ? seen : 0;
  const speed = isNumber(gs) ? gs * KNOT : 0;
  if (age > OLD || (isNumber(gs) && speed < SLOWEST)) return null;
  const climb = isNumber(rate) ? rate : isNumber(rate2) ? rate2 : 0;
  return {
    id: hex,
    callsign,
    airline,
    model,
    lon,
    lat,
    metres: Math.max(0, height * FOOT),
    speed: Math.min(speed, TOP_SPEED),
    climb: (Math.max(-9000, Math.min(9000, climb)) * FOOT) / 60,
    heading: isNumber(track) ? ((track % 360) + 360) % 360 : null,
    at: Math.round(read - age * 1000),
  };
}

export interface PlaneReport {
  /** Quand adsb.lol l'a donné (ms) : le relais du site garde une réponse presque une minute. */
  at: number;
  planes: RadarPlane[];
}

/**
 * Les avions de ligne en vol d'un relevé reçu à `received`. `age` : depuis combien de temps le relais le garde (ms).
 * `null` : ce n'est pas un relevé.
 */
export function readPlanes(json: unknown, known: PlaneNames, received: number): PlaneReport | null {
  const { ac, age } = (json ?? {}) as Record<string, unknown>;
  if (!Array.isArray(ac)) return null;
  const at = received - (isNumber(age) ? Math.max(0, age) : 0);
  const planes = new Map<string, RadarPlane>();
  for (const row of ac as unknown[]) {
    const plane = planeOf(row, known, at);
    if (plane && !planes.has(plane.id)) planes.set(plane.id, plane);
  }
  return { at, planes: [...planes.values()] };
}

/** Ce qu'il fait : trois couleurs sur la carte. */
export type PlanePhase = 'climb' | 'level' | 'descent';
export const PLANE_PHASES: readonly PlanePhase[] = ['climb', 'level', 'descent'];
/** Moins de deux mètres par seconde : il vole à plat. */
const FLAT = 2;

export function planePhase({ climb }: Pick<RadarPlane, 'climb'>): PlanePhase {
  if (climb > FLAT) return 'climb';
  return climb < -FLAT ? 'descent' : 'level';
}

// ---------------------------------------------------------------------------
// Rejouer
// ---------------------------------------------------------------------------

/** Un relevé par minute, et une marge : la position suivante arrive avant que l'avion n'atteigne la dernière. */
export const DELAY_MS = 75_000;
/** Sans nouvelle de lui, il attend un peu à sa dernière position, puis on ne le montre plus. */
const WAIT_MS = 45_000;
/** Aucun avion de ligne ne va plus vite (m/s), même poussé par le vent : c'est une fausse position. */
const TOP_SPEED = 400;
/** Une heure et demie de chemin derrière lui. */
const MOST_POINTS = 240;

export interface FollowedPlane {
  /** Ce qu'il a dit en dernier. */
  plane: RadarPlane;
  /** Ses positions reçues, à l'heure où on les dessine. */
  track: readonly JourneyPoint[];
  /** La fin de ce chemin, à partir de l'endroit où on le voit. */
  near: readonly JourneyPoint[];
}

/** Celui qui n'a pas changé reste le MÊME objet : la carte n'y touche pas. */
export type PlaneBook = ReadonlyMap<string, FollowedPlane>;

const drawnAt = ({ lon, lat, metres, at }: RadarPlane): JourneyPoint => [round(lon), round(lat), Math.round(metres), at + DELAY_MS];
const round = (degrees: number) => Math.round(degrees * 1e5) / 1e5;

/** Un peu plus tôt, s'il allait déjà droit devant lui à cette vitesse : à la première nouvelle, il avance tout de suite. */
function earlier(plane: RadarPlane): JourneyPoint {
  const { lon, lat, metres, speed, climb, heading, at } = plane;
  const far = heading === null ? 0 : (speed * DELAY_MS) / 1000 / METRES_PER_DEGREE;
  const [east, north] = [Math.sin((heading ?? 0) * RAD), Math.cos((heading ?? 0) * RAD)];
  return [
    round(lon - (far * east) / Math.max(0.05, Math.cos(lat * RAD))),
    round(lat - far * north),
    Math.max(0, Math.round(metres - (climb * DELAY_MS) / 1000)),
    at,
  ];
}

/** Il tourne en rond comme un avion : une courbe qui part et qui arrive dans les deux directions qu'il a dites. */
const TURN = { least: 10, steps: 6, seconds: 150 };

function turn(a: RadarPlane, b: RadarPlane, start: number): JourneyPoint[] {
  const seconds = (b.at - a.at) / 1000;
  if (a.heading === null || b.heading === null || seconds > TURN.seconds || Math.abs(around(b.heading - a.heading)) < TURN.least) return [];
  const wide = Math.max(0.05, Math.cos(a.lat * RAD));
  const [x, y] = [around(b.lon - a.lon) * wide, b.lat - a.lat];
  const pull = ({ speed, heading }: RadarPlane) => {
    const far = (speed * seconds) / METRES_PER_DEGREE;
    return [Math.sin((heading ?? 0) * RAD) * far, Math.cos((heading ?? 0) * RAD) * far];
  };
  const [[ax, ay], [bx, by]] = [pull(a), pull(b)];
  const end = b.at + DELAY_MS;
  return Array.from({ length: TURN.steps - 1 }, (_, i): JourneyPoint => {
    const t = (i + 1) / TURN.steps;
    const [out, on, into] = [t * (1 - t) ** 2, t * t * (3 - 2 * t), t * t * (t - 1)];
    return [
      round(a.lon + (out * ax + on * x + into * bx) / wide),
      round(a.lat + out * ay + on * y + into * by),
      Math.round(a.metres + (b.metres - a.metres) * t),
      Math.round(start + (end - start) * t),
    ];
  });
}

/** Le bout de chemin qui part de l'endroit où il est à cet instant. */
function onwards(track: readonly JourneyPoint[], now: number): readonly JourneyPoint[] {
  let from = track.length - 2;
  while (from > 0 && track[from][3] > now) from--;
  return track.slice(from);
}

function followed(known: FollowedPlane | undefined, plane: RadarPlane, now: number): FollowedPlane {
  if (known) {
    const seconds = (plane.at - known.plane.at) / 1000;
    // La même position, redonnée.
    if (seconds < 3) return known;
    if ((kmBetween(placeOf(known.plane), placeOf(plane)) * 1000) / seconds < TOP_SPEED) {
      const { track } = known;
      const last = track[track.length - 1];
      // Il attendait à sa dernière position : il repart de là, maintenant.
      const waited: JourneyPoint[] = now > last[3] ? [[last[0], last[1], last[2], Math.min(now, plane.at + DELAY_MS)]] : [];
      const start = waited[0]?.[3] ?? last[3];
      const longer = [...track, ...waited, ...turn(known.plane, plane, start), drawnAt(plane)].slice(-MOST_POINTS);
      return { plane, track: longer, near: onwards(longer, now) };
    }
  }
  const track = [earlier(plane), drawnAt(plane)];
  return { plane, track, near: track };
}

/** Encore en chemin, ou tout juste arrivé à sa dernière position. */
const isFresh = ({ track }: FollowedPlane, now: number) => track[track.length - 1][3] + WAIT_MS >= now;

/** Une nouvelle en retard n'est rien ; au-delà, il attend à sa dernière position, et la fiche le dit. */
const LATE_MS = 20_000;
export const isQuiet = ({ track }: Pick<FollowedPlane, 'track'>, now: number): boolean => now > track[track.length - 1][3] + LATE_MS;

/** Ajoute un relevé à ce que l'on savait. Absent de celui-ci (posé, sorti de la case), un avion finit d'abord son chemin. */
export function followPlanes(before: PlaneBook, planes: readonly RadarPlane[], now: number): PlaneBook {
  const book = new Map<string, FollowedPlane>();
  for (const [id, one] of before) if (isFresh(one, now)) book.set(id, one);
  for (const plane of planes) book.set(plane.id, followed(book.get(plane.id), plane, now));
  return book;
}

// ---------------------------------------------------------------------------
// Ce que l'on montre
// ---------------------------------------------------------------------------

/** Au-delà, les avions se recouvriraient (un téléphone en montre 400 au-dessus de l'Europe, vue de haut). */
const MOST = 600;
/** Autour de l'écran, d'avance : on fait glisser la carte sans découvrir de vide. */
const MARGIN = 1.35;

/** Un rang tiré du numéro de l'avion : au hasard, mais toujours le même. */
const rankOf = (id: string) => Math.imul(parseInt(id, 16), 2_654_435_761) >>> 0;

/** Les avions en vol à l'écran, puis juste autour. `count` : combien on en voit ; `more` : trop nombreux, tous n'y sont pas. */
export function planesInView(book: PlaneBook, view: RadarView, now: number, most = MOST): { planes: FollowedPlane[]; count: number; more: boolean } {
  const wider = { ...view, spanKm: view.spanKm * MARGIN };
  const seen: { one: FollowedPlane; rank: number }[] = [];
  const next: { one: FollowedPlane; rank: number }[] = [];
  for (const one of book.values()) {
    if (!isFresh(one, now)) continue;
    const spot = spotAt(one.near, now);
    if (onScreen(spot, view)) seen.push({ one, rank: rankOf(one.plane.id) });
    else if (onScreen(spot, wider)) next.push({ one, rank: rankOf(one.plane.id) });
  }
  const byRank = (a: { rank: number }, b: { rank: number }) => a.rank - b.rank;
  const planes = [...seen.sort(byRank), ...next.sort(byRank)].slice(0, most).map(({ one }) => one);
  return { planes, count: Math.min(seen.length, most), more: seen.length > most };
}

// ---------------------------------------------------------------------------
// D'où il vient, où il va
// ---------------------------------------------------------------------------

export interface FlightLeg {
  from: WorldAirport;
  to: WorldAirport;
}

/** Les aéroports de ce numéro de vol, dans l'ordre (« LFPG-TFFR »). */
export function readFlightRoute(json: unknown): string[] {
  const { airport_codes: codes } = (json ?? {}) as Record<string, unknown>;
  return typeof codes === 'string' && /^[A-Z0-9]{4}(-[A-Z0-9]{4}){1,9}$/.test(codes) ? codes.split('-') : [];
}

/** Direction pour aller de `a` à `b` (0 = nord). */
function headingTo(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const turned = (b.longitude - a.longitude) * RAD;
  const [y1, y2] = [a.latitude * RAD, b.latitude * RAD];
  return Math.atan2(Math.sin(turned) * Math.cos(y2), Math.cos(y1) * Math.sin(y2) - Math.sin(y1) * Math.cos(y2) * Math.cos(turned)) / RAD;
}

/** Détour permis : 120 km, ou 12 % du trajet. */
const DETOUR = { km: 120, share: 1.12 };
/** Près d'un aéroport, il tourne pour se placer ; ailleurs, il va à peu près vers son arrivée. */
const NEAR = { km: 90, degrees: 70 };

/**
 * L'étape qu'il est en train de faire, d'après le trajet habituel de son numéro. `null` : sa position ne colle avec aucune,
 * ou un aéroport est inconnu ; on ne dit alors rien.
 */
export function flightLeg(codes: readonly string[], { byIcao }: WorldAirports, plane: RadarPlane): FlightLeg | null {
  const airports = codes.map((code) => byIcao.get(code));
  const here = placeOf(plane);
  let best: { leg: FlightLeg; share: number } | null = null;
  for (let i = 0; i + 1 < airports.length; i++) {
    const [from, to] = [airports[i], airports[i + 1]];
    if (!from || !to || from === to) continue;
    const [whole, done, left] = [kmBetween(from, to), kmBetween(from, here), kmBetween(here, to)];
    const share = (done + left) / Math.max(1, whole);
    if (done + left - whole > DETOUR.km && share > DETOUR.share) continue;
    const off = plane.heading === null || Math.min(done, left) < NEAR.km ? 0 : Math.abs(around(plane.heading - headingTo(here, to)));
    if (off < NEAR.degrees && (!best || share < best.share)) best = { leg: { from, to }, share };
  }
  return best?.leg ?? null;
}

/** Chemin fait, de 0 à 1, et ce qu'il lui reste (à vol d'oiseau). */
export function legProgress({ from, to }: FlightLeg, spot: { lon: number; lat: number }): { share: number; left: number } {
  const [done, left] = [kmBetween(from, placeOf(spot)), kmBetween(placeOf(spot), to)];
  return { share: done / Math.max(1, done + left), left };
}

/** Kilomètres par seconde, pour dater les bouts de chemin que l'on n'a pas vus. */
const PACE = 0.23;
/** Il monte et descend de 50 mètres par kilomètre. */
const SLOPE = 50;
/** Il n'ira jamais plus loin que sa dernière position reçue. */
const NEVER = 24 * 3_600_000;

const stepsFor = (km: number) => Math.max(8, Math.min(72, Math.round(km / 60)));

/**
 * Tout son voyage : ses positions reçues, reliées par le plus court chemin à l'aéroport d'où il vient et à celui où il va. Il
 * attend toujours à sa dernière position reçue. `planned` : le même chemin, aux heures où il devrait y passer (pour la météo).
 */
export function planeJourney({ plane, track }: FollowedPlane, leg: FlightLeg | null, planned = false): readonly JourneyPoint[] {
  if (!leg) return track;
  const [first, last] = [track[0], track[track.length - 1]];
  const [a, b] = [placeOf({ lon: first[0], lat: first[1] }), placeOf({ lon: last[0], lat: last[1] })];
  const [before, after] = [kmBetween(leg.from, a), kmBetween(b, leg.to)];
  const up = Math.max(1, Math.min(first[2] / SLOPE, before));
  const top = planePhase(plane) === 'climb' ? Math.max(last[2], cruise(kmBetween(leg.from, leg.to))) : last[2];
  const down = Math.max(1, Math.min(top / SLOPE, after));
  const leaves = last[3] + (planned ? 0 : NEVER);
  const path: JourneyPoint[] = [];
  for (let i = 0, steps = stepsFor(before); i < steps; i++) {
    const km = (before * i) / steps;
    const [lon, lat] = alongEarth(leg.from, a, i / steps);
    path.push([round(lon), round(lat), Math.round(first[2] * Math.min(1, km / up)), Math.round(first[3] - ((before - km) / PACE) * 1000)]);
  }
  path.push(...track);
  if (!planned) path.push([last[0], last[1], last[2], leaves]);
  for (let i = 1, steps = stepsFor(after); i <= steps; i++) {
    const km = (after * i) / steps;
    const [lon, lat] = alongEarth(b, leg.to, i / steps);
    const metres = Math.min(last[2] + km * SLOPE, top, (top * (after - km)) / down);
    path.push([round(lon), round(lat), Math.max(0, Math.round(metres)), Math.round(leaves + (km / PACE) * 1000)]);
  }
  return path;
}
