/**
 * Matchs à venir, relevés par `docs/matchs/relever.py` et posés avec le site (`public/matchs/`). Logique PURE, testée dans
 * fixtures.test.ts. Rien n'est inventé : une date provisoire le dit, une heure inconnue n'est pas écrite.
 */
import type { GeoPoint } from './itinerary';
import { isSpectatorSport, type SpectatorSport } from './sports';
import type { ISODate } from './types';

export interface Fixture {
  id: string;
  day: ISODate;
  /** Dernier jour d'un tournoi, ou d'une journée encore étalée sur le week-end. */
  end: ISODate | null;
  /** Heure du lieu, ou `null`. */
  time: string | null;
  sport: SpectatorSport;
  league: string;
  title: string;
  venue: string;
  point: GeoPoint;
  /** `false` : la journée n'est pas encore répartie sur le week-end, la date peut bouger d'un jour ou deux. */
  sure: boolean;
}

const MOST_ROWS = 20_000;

const isDay = (value: unknown): value is ISODate => typeof value === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value);
const isWords = (value: unknown): value is string => typeof value === 'string' && value.length <= 120;

/** Lignes d'une case ; une ligne mal formée est ignorée. */
export function readFixtures(raw: unknown): Fixture[] {
  if (!Array.isArray(raw)) return [];
  const found: Fixture[] = [];
  for (const row of raw.slice(0, MOST_ROWS) as unknown[]) {
    if (!Array.isArray(row)) continue;
    const [day, time, sport, league, title, venue, latitude, longitude, sure, , end] = row as unknown[];
    if (!isDay(day) || !isSpectatorSport(sport) || !isWords(league) || !isWords(title) || !title || !isWords(venue)) continue;
    if (typeof latitude !== 'number' || typeof longitude !== 'number' || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) continue;
    found.push({
      id: `${day}|${sport}|${title}|${venue}|${league}`,
      day,
      end: isDay(end) && end > day ? end : null,
      time: typeof time === 'string' && /^\d\d:\d\d$/.test(time) ? time : null,
      sport,
      league,
      title,
      venue,
      point: { latitude, longitude },
      sure: sure === 1,
    });
  }
  return found;
}
