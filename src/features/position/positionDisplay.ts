import { deviceTimeZone, formatDateTime, formatTime, zonedDayOf } from '@/domain/dates';
import { appleMapsDirectionsUrl, formatDistance, googleMapsDirectionsUrl, haversineMeters, suggestedTravelMode, type GeoPoint } from '@/domain/itinerary';
import { shareEnd, type Fix, type ShareLength } from '@/domain/livePosition';
import type { ID, Trip } from '@/domain/types';
import { timeLeft } from '@/features/journey/journeyDisplay';
import { t } from '@/i18n';

/** Quelqu'un sur la carte : sa dernière position, et quand il l'a donnée. */
export interface MapPerson {
  id: ID;
  name: string;
  color: string;
  avatar?: string | null;
  fix: Fix;
  at: number;
}

const FRESH_MS = 90_000;
/** En dessous, la précision du téléphone n'intéresse personne. */
const ROUGH_METERS = 100;

/** « à l'instant », « il y a 12 min » : une position n'est jamais montrée sans son âge. */
export function ageText(at: number, now: number): string {
  const age = now - at;
  return age < FRESH_MS ? t('position.age.now') : t('position.age.ago', { time: timeLeft(age) });
}

/** « à 350 m · il y a 3 min · ± 180 m ». */
export function whereText({ fix, at }: Pick<MapPerson, 'fix' | 'at'>, mine: GeoPoint | null, now: number): string {
  const parts = [ageText(at, now)];
  if (mine) parts.unshift(t('position.away', { distance: formatDistance(haversineMeters(mine, fix)) }));
  if (fix.accuracy !== null && fix.accuracy > ROUGH_METERS) parts.push(t('position.rough', { distance: formatDistance(fix.accuracy) }));
  return parts.join(' · ');
}

/** « Jusqu'à 18:42 », ou avec le jour si ce n'est pas aujourd'hui. */
export function untilText(endsAt: number, now: number): string {
  const tz = deviceTimeZone();
  const [end, today] = [endsAt, now].map((at) => new Date(at).toISOString());
  return t('position.share.until', { time: zonedDayOf(end, tz) === zonedDayOf(today, tz) ? formatTime(end, tz) : formatDateTime(end, tz) });
}

/** L'heure de fin se compte depuis l'appui, pas depuis l'ouverture de la feuille. */
export function endFromNow(length: ShareLength, trip: Pick<Trip, 'startDate' | 'endDate' | 'oneWay'>): number {
  const now = Date.now();
  return shareEnd(length, now, trip, deviceTimeZone()) ?? now + 60 * 60_000;
}

/** L'itinéraire jusqu'à quelqu'un, dans Plans ou Google Maps. */
export function joinUrl(to: GeoPoint, mine: GeoPoint | null, platform: string): string {
  const mode = suggestedTravelMode(mine ? haversineMeters(mine, to) : 0);
  return platform === 'ios' ? appleMapsDirectionsUrl(to, mode) : googleMapsDirectionsUrl(to, mode);
}
