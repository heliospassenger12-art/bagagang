import { deviceTimeZone, formatDateTime, formatTime, zonedDayOf } from '@/domain/dates';
import { appleMapsDirectionsUrl, formatDistance, googleMapsDirectionsUrl, haversineMeters, suggestedTravelMode, type GeoPoint } from '@/domain/itinerary';
import { shareEnd, type Fix, type ShareLength } from '@/domain/livePosition';
import type { ID, Trip } from '@/domain/types';
import { timeLeft } from '@/features/journey/journeyDisplay';
import { joinNames } from '@/features/planning/subgroupDisplay';
import { t, tn } from '@/i18n';
import type { MyShare } from '@/services/livePositions';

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

export interface MySharing {
  mine: readonly Pick<MyShare, 'viewerId' | 'endsAt'>[];
  /** Le serveur a répondu : aucun autre de mes appareils ne partage à mon insu. */
  known: boolean;
  /** Un arrêt fait sans réseau n'est pas encore arrivé au serveur. */
  stopping: boolean;
  now: number;
}

/** Qui voit où JE suis, en une ligne ; `null` : on n'en est pas sûr, et on ne rassure pas à tort. */
export function seenByText({ mine, known, stopping, now }: MySharing, others: readonly { id: ID; name: string }[]): { text: string; seen: boolean } | null {
  if (mine.length === 0) {
    if (stopping) return { text: t('position.me.stopping'), seen: true };
    return known ? { text: t('position.me.nobody'), seen: false } : null;
  }
  const names = others.filter(({ id }) => mine.some(({ viewerId }) => viewerId === id)).map(({ name }) => name);
  const who = names.length === 0 ? t('position.card.mine') : others.length > 1 && names.length === others.length ? t('position.me.everyone') : tn('position.me.seen', names.length, { names: joinNames(names) });
  // Des fins différentes se lisent dans « En cours », personne par personne.
  const [until, ...rest] = [...new Set(mine.map(({ endsAt }) => untilText(endsAt, now)))];
  const parts = [who, rest.length === 0 && `${until.charAt(0).toLowerCase()}${until.slice(1)}`, stopping && t('position.me.waitingStop')];
  return { text: parts.filter(Boolean).join(' · '), seen: true };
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
