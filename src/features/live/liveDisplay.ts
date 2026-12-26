import { formatTime } from '@/domain/dates';
import { LIVE_SECONDS, type LiveKind } from '@/domain/liveTransit';
import { t } from '@/i18n';
import type { IconName } from '@/ui';

import type { DepartureTime, LiveFilter } from './liveMap';

export const KIND_ICONS: Record<LiveKind, IconName> = { metro: 'subway', tram: 'train', train: 'train', bus: 'bus', boat: 'boat' };
export const FILTER_ICONS: Record<LiveFilter, IconName> = { all: 'apps-outline', metro: 'subway-outline', tram: 'train-outline', train: 'train-outline', bus: 'bus-outline', boat: 'boat-outline' };

/** « en direct », ou l'âge de la position : on ne fait jamais passer une vieille position pour du direct. */
export function ageNote(age: number | null): { text: string; live: boolean } {
  if (age === null) return { text: t('live.undated'), live: false };
  if (age <= LIVE_SECONDS) return { text: t('live.live'), live: true };
  return { text: t('live.seen', { count: Math.max(2, Math.round(age / 60)) }), live: false };
}

/** « à l'approche », « 4 min », et l'heure au-delà d'une heure. */
export function timeLabel({ minutes, at, live }: DepartureTime, timezone: string): string {
  if (minutes >= 60) return formatTime(new Date(at).toISOString(), timezone);
  if (minutes < 1) return t(live ? 'live.soon' : 'live.underMinute');
  return t('live.minutes', { count: minutes });
}

/** « puis 5 et 12 min ». */
export function thenLabel(times: readonly DepartureTime[], timezone: string): string {
  const rest = times.slice(1);
  if (rest.length === 0) return '';
  const and = ` ${t('live.andThen')} `;
  const list = rest.every((time) => time.minutes < 60)
    ? t('live.minutes', { count: rest.map((time) => time.minutes).join(and) })
    : rest.map((time) => timeLabel(time, timezone)).join(and);
  return t('live.then', { list });
}
