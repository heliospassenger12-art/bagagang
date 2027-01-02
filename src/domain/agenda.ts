/**
 * « En ce moment » : matchs, concerts, spectacles, fêtes… à un endroit, pendant des dates. Logique PURE, testée dans agenda.test.ts.
 *
 * Trois sources réunies : les matchs (`fixtures.ts`), l'agenda des offices de tourisme français et des villes et régions d'Europe qui
 * ouvrent le leur (`docs/agenda/relever.py`, rangé dans `public/agenda/`) et les grands rendez-vous de chaque année (`seasonalEvents.ts`).
 * Rien n'est inventé : une date pas encore sûre, ou seulement habituelle, le dit.
 */
import { addDays, diffDays, lastTripDay } from './dates';
import type { Fixture } from './fixtures';
import type { FillView } from './globeFill';
import { haversineMeters, type GeoPoint } from './itinerary';
import { rollingTrip } from './oneWay';
import { datedStops, mainDestination, parseRoute } from './roadTrip';
import type { Occurrence, SeasonalEvent, SeasonalKind } from './seasonalEvents';
import { isSpectatorSport, type SpectatorSport } from './sports';
import type { ID, ISODate, Trip } from './types';

/** Dans l'ordre des pastilles. */
export const HAPPENING_KINDS = ['match', 'concert', 'show', 'festival', 'party', 'expo', 'market', 'visit', 'other'] as const;
export type HappeningKind = (typeof HAPPENING_KINDS)[number];

/** Premier et dernier jour. */
export type DaySpan = readonly [first: ISODate, last: ISODate];

export interface Happening {
  id: string;
  kind: HappeningKind;
  /** `null` : le sport n'est pas écrit, ou ce n'est pas un match. */
  sport: SpectatorSport | null;
  league: string;
  title: string;
  /** Salle, stade ou adresse, comme la source l'écrit. */
  venue: string;
  town: string;
  point: GeoPoint;
  spans: readonly DaySpan[];
  time: string | null;
  /** `sure` ; `maybe` : la date peut encore bouger ; `usual` : c'est l'habitude des autres années. */
  when: 'sure' | 'maybe' | 'usual';
  /** `usual` : sa période en mots (« D'habitude : janvier »), sans jour inventé. */
  habit?: string;
  url: string | null;
}

/** Ce qui tombe dans les dates regardées. */
export interface DatedHappening extends Happening {
  /** La première période qui croise ces dates. */
  span: DaySpan;
  /** Combien d'autres jours ou périodes dans ces dates. */
  more: number;
}

export interface DayWindow {
  start: ISODate;
  end: ISODate;
}

// ---------------------------------------------------------------------------
// Lire les fichiers
// ---------------------------------------------------------------------------

const isDay = (value: unknown): value is ISODate => typeof value === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value);
const isWords = (value: unknown, most: number): value is string => typeof value === 'string' && value.length <= most;
const isPoint = (lat: unknown, lon: unknown): boolean => typeof lat === 'number' && typeof lon === 'number' && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
const MOST_ROWS = 20_000;
const FILE_KINDS: Readonly<Record<string, HappeningKind>> = { sport: 'match', concert: 'concert', show: 'show', festival: 'festival', party: 'party', expo: 'expo', market: 'market', visit: 'visit', other: 'other' };

/** Une adresse web ordinaire, sinon rien. */
function webLink(value: unknown): string | null {
  if (!isWords(value, 240) || !/^https?:\/\/[^\s@]+$/i.test(value)) return null;
  return value.replace(/^http:/i, 'https:');
}

/** Lignes d'une case de `public/agenda/` ; une ligne mal formée est sautée. */
export function readAgenda(raw: unknown): Happening[] {
  if (!Array.isArray(raw)) return [];
  const found: Happening[] = [];
  for (const row of raw.slice(0, MOST_ROWS) as unknown[]) {
    if (!Array.isArray(row)) continue;
    const [title, kindName, sport, venue, town, latitude, longitude, days, url] = row as unknown[];
    const kind = typeof kindName === 'string' ? FILE_KINDS[kindName] : undefined;
    if (!kind || !isWords(title, 120) || !title || !isWords(venue, 120) || !isWords(town, 80) || !isPoint(latitude, longitude) || !Array.isArray(days)) continue;
    const spans = (days as unknown[]).flatMap((span): DaySpan[] => (Array.isArray(span) && isDay(span[0]) && isDay(span[1]) && span[0] <= span[1] ? [[span[0], span[1]]] : []));
    if (spans.length === 0) continue;
    found.push({
      id: `a|${title}|${town}`,
      kind,
      sport: kind === 'match' && isSpectatorSport(sport) ? sport : null,
      league: '',
      title,
      venue,
      town,
      point: { latitude: latitude as number, longitude: longitude as number },
      spans,
      time: null,
      when: 'sure',
      url: webLink(url),
    });
  }
  return found;
}

/** Un match des calendriers. Une date provisoire seule compte à un jour près. */
export function ofFixture(match: Fixture): Happening {
  const { id, day, end, time, sport, league, title, venue, point, sure } = match;
  return { id: `m|${id}`, kind: 'match', sport, league, title, venue, town: '', point, spans: [[day, end ?? day]], time, when: sure ? 'sure' : 'maybe', url: null };
}

const SEASONAL: Readonly<Record<SeasonalKind, HappeningKind>> = { celebration: 'party', festival: 'festival', market: 'market', sport: 'match', season: 'party' };

/** Un rendez-vous de chaque année : ses jours habituels. */
export function ofSeasonal(event: SeasonalEvent, { start, end }: Occurrence, point: GeoPoint): Happening {
  const url = `https://fr.wikipedia.org/wiki/${encodeURIComponent(event.wikipedia.replace(/ /g, '_'))}`;
  return { id: `s|${event.id}`, kind: SEASONAL[event.kind], sport: null, league: '', title: event.name, venue: '', town: '', point, spans: [[start, end]], time: null, when: 'usual', url };
}

// ---------------------------------------------------------------------------
// Réunir et choisir
// ---------------------------------------------------------------------------

const words = (text: string): Set<string> => new Set(text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z0-9]{4,}/g) ?? []);
const SAME_GROUND_M = 3_000;

/** Le match de la ville est-il celui du calendrier ? Même sport, même coin, à deux jours près, un mot en commun. */
function sameMatch(calendar: Happening, town: Happening): boolean {
  if (calendar.sport !== town.sport || haversineMeters(calendar.point, town.point) > SAME_GROUND_M) return false;
  const [first, last] = calendar.spans[0];
  if (!town.spans.some(([from, to]) => from <= addDays(last, 2) && to >= addDays(first, -2))) return false;
  const known = words(town.title);
  return [...words(calendar.title)].some((word) => known.has(word));
}

/** Matchs et agenda réunis, sans deux fois le même match : la ville sait mieux le jour exact, le calendrier sait mieux l'affiche. */
export function mergeHappenings(matches: readonly Happening[], agenda: readonly Happening[]): Happening[] {
  const towns = agenda.filter(({ kind, sport }) => kind === 'match' && sport !== null);
  const met = new Set<Happening>();
  const calendar = matches.map((match) => {
    const own = towns.find((one) => sameMatch(match, one));
    if (!own) return match;
    met.add(own);
    const [first, last] = match.spans[0];
    const nearest = own.spans.filter(([from, to]) => from <= addDays(last, 2) && to >= addDays(first, -2));
    return match.when === 'maybe' ? { ...match, spans: nearest, when: 'sure' as const, url: own.url } : { ...match, url: own.url };
  });
  return [...calendar, ...agenda.flatMap((one) => {
    if (!met.has(one)) return [one];
    // La fiche de la ville peut porter toute la saison : les autres jours restent.
    const left = one.spans.filter(([from]) => !calendar.some((match) => match.url === one.url && match.spans.some(([first, last]) => from >= addDays(first, -2) && from <= addDays(last, 2))));
    return left.length > 0 ? [{ ...one, spans: left }] : [];
  })];
}

/** Plus long que cela, on a le temps : après ce qui n'a lieu qu'un jour. */
const LASTING_DAYS = 10;
export const isLasting = ({ span }: Pick<DatedHappening, 'span'>): boolean => diffDays(span[0], span[1]) > LASTING_DAYS;

/** Ce qui tombe pendant ces dates, du plus tôt au plus tard ; les expositions et les longues saisons à la fin. */
export function happeningsDuring(list: readonly Happening[], { start, end }: DayWindow): DatedHappening[] {
  const found: DatedHappening[] = [];
  const seen = new Set<string>();
  for (const one of list) {
    if (seen.has(one.id)) continue;
    const slack = one.when === 'maybe' && one.spans[0][0] === one.spans[0][1] ? 1 : 0;
    const inside = one.spans.filter(([first, last]) => addDays(first, -slack) <= end && addDays(last, slack) >= start);
    if (inside.length === 0) continue;
    seen.add(one.id);
    found.push({ ...one, span: inside[0], more: inside.length - 1 });
  }
  const day = ({ span }: DatedHappening) => (span[0] < start ? start : span[0]);
  return found.sort(
    (a, b) => Number(isLasting(a)) - Number(isLasting(b)) || day(a).localeCompare(day(b)) || HAPPENING_KINDS.indexOf(a.kind) - HAPPENING_KINDS.indexOf(b.kind) || (a.time ?? '99').localeCompare(b.time ?? '99') || a.title.localeCompare(b.title, 'fr'),
  );
}

// ---------------------------------------------------------------------------
// De loin
// ---------------------------------------------------------------------------

/** Une ville ou un stade vu de loin : un bit par jour depuis `from` (en hexadécimal) dit quand il s'y passe quelque chose. */
export interface FarHappening {
  label: string;
  point: GeoPoint;
  /** Le sport d'un stade ; `null` : une ville et son agenda. */
  sport: SpectatorSport | null;
  /** Ce qu'elle a en tout, pour ranger les épingles ; jamais montré. */
  size: number;
  days: string;
}
export interface FarAgenda {
  from: ISODate;
  list: readonly FarHappening[];
}

export function readFarAgenda(raw: unknown): FarAgenda | null {
  const file = raw as { from?: unknown; towns?: unknown; venues?: unknown } | null;
  if (!file || !isDay(file.from) || !Array.isArray(file.towns) || !Array.isArray(file.venues)) return null;
  const read = (row: unknown, ground: boolean): FarHappening[] => {
    if (!Array.isArray(row)) return [];
    const [label, latitude, longitude, third, days] = row as unknown[];
    if (!isWords(label, 120) || !label || !isPoint(latitude, longitude) || !isWords(days, 120) || !/^[0-9a-f]+$/.test(days)) return [];
    const sport = ground && isSpectatorSport(third) ? third : null;
    if (ground && !sport) return [];
    return [{ label, point: { latitude: latitude as number, longitude: longitude as number }, sport, size: typeof third === 'number' ? third : 1, days }];
  };
  return { from: file.from, list: [...(file.towns as unknown[]).flatMap((row) => read(row, false)), ...(file.venues as unknown[]).flatMap((row) => read(row, true))] };
}

/** Se passe-t-il quelque chose là pendant ces dates ? */
export function anyDay(days: string, from: ISODate, { start, end }: DayWindow): boolean {
  const first = Math.max(0, diffDays(from, start));
  const last = Math.min(days.length * 4 - 1, diffDays(from, end));
  for (let day = first; day <= last; day += 1) {
    const digit = parseInt(days[days.length - 1 - (day >> 2)] ?? '0', 16);
    if ((digit >> (day & 3)) & 1) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Les cases à lire
// ---------------------------------------------------------------------------

/** Les cases de `size` degrés sous cette vue, les plus proches du milieu d'abord. */
export function cellsUnder({ lon, lat, dLat, dLon }: FillView, size: number, most: number): string[] {
  const low = (value: number) => Math.floor(value / size) * size;
  const found = new Map<string, number>();
  for (let y = low(Math.max(-89.9, lat - dLat)); y <= Math.min(89.9, lat + dLat); y += size) {
    for (let x = low(lon - dLon); x <= lon + dLon; x += size) {
      const around = x < -180 ? x + 360 : x >= 180 ? x - 360 : x;
      found.set(`${y}_${around}`, Math.hypot(y + size / 2 - lat, x + size / 2 - lon));
    }
  }
  return [...found].sort((a, b) => a[1] - b[1]).slice(0, most).map(([name]) => name);
}

/** Une vue de `km` autour d'un point. */
export function viewAround({ latitude, longitude }: GeoPoint, km: number): FillView {
  const dLat = km / 111.19;
  return { lat: latitude, lon: longitude, dLat, dLon: dLat / Math.max(0.15, Math.cos((latitude * Math.PI) / 180)) };
}

// ---------------------------------------------------------------------------
// Les dates à regarder
// ---------------------------------------------------------------------------

/** « Les deux prochaines semaines » : aujourd'hui compris. */
export const SOON_DAYS = 14;
export const soonWindow = (today: ISODate): DayWindow => ({ start: today, end: addDays(today, SOON_DAYS - 1) });

/** Un séjour à regarder sur le globe : tout le voyage, ou une étape de road trip avec ses propres dates. */
export interface StayPeriod extends DayWindow {
  id: string;
  tripId: ID;
  place: string;
}

const MOST_PERIODS = 16;

/** Les séjours en cours ou à venir, du plus proche au plus lointain. Un aller simple garde les jours que l'on organise. */
export function stayPeriods(trips: readonly Pick<Trip, 'id' | 'destination' | 'startDate' | 'endDate' | 'oneWay'>[], today: ISODate): StayPeriod[] {
  return trips
    .filter((trip) => trip.startDate && trip.endDate && lastTripDay(trip) >= today)
    .map((trip) => rollingTrip(trip, today))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .flatMap((trip): StayPeriod[] => {
      const whole = { start: trip.startDate, end: trip.endDate < trip.startDate ? trip.startDate : trip.endDate };
      const stops = datedStops(parseRoute(trip.destination), trip.startDate);
      if (stops.length === 0) return [{ id: trip.id, tripId: trip.id, place: mainDestination(trip.destination).trim(), ...whole }];
      // Sans ses nuits, une étape peut tomber n'importe quand : tout le voyage compte.
      return stops.map((stop) => ({
        id: `${trip.id}:${stop.index}`,
        tripId: trip.id,
        place: stop.name,
        start: stop.arrival && stop.arrival <= whole.end ? stop.arrival : whole.start,
        end: stop.arrival && stop.departure && stop.departure < whole.end ? stop.departure : whole.end,
      }));
    })
    .filter((stay) => stay.place !== '' && stay.end >= today)
    .map((stay) => ({ ...stay, start: stay.start < today ? today : stay.start }))
    .slice(0, MOST_PERIODS);
}
