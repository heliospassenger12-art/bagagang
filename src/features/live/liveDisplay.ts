import { formatTime } from '@/domain/dates';
import { kindsOf, LIVE_SECONDS, type LiveKind, type LiveLine, type LivePlan, type LiveWay } from '@/domain/liveTransit';
import { t } from '@/i18n';
import type { IconName } from '@/ui';

import type { DepartureTime, LiveFilter } from './liveMap';

/** Funiculaire : une pente. Téléphérique : une cabine sur son câble. */
export const KIND_ICONS: Record<LiveKind, IconName> = { metro: 'subway', tram: 'train', train: 'train', funicular: 'trending-up', cable: 'git-commit', bus: 'bus', boat: 'boat' };
export const FILTER_ICONS: Record<LiveFilter, IconName> = {
  all: 'apps-outline', metro: 'subway-outline', tram: 'train-outline', train: 'train-outline', funicular: 'trending-up-outline', cable: 'git-commit-outline', bus: 'bus-outline', boat: 'boat-outline',
};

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

/** D'un bout à l'autre : « Perrache ↔ Vaulx-en-Velin », « Boucle · Nation » ; vide si la source ne donne pas les arrêts. */
export function endsLabel(plan: LivePlan, { stops }: LiveWay): string {
  if (stops.length < 2) return '';
  const from = plan.stops[stops[0]].name;
  const to = plan.stops[stops[stops.length - 1]].name;
  return from === to ? t('linePlan.loop', { name: from }) : t('linePlan.ends', { from, to });
}

/** Le nom que les gens du coin donnent à leurs trains, écrit dans le titre de la ligne : « RER A » → « RER ». */
const localWord = ({ kind, name, title }: LiveLine) => (kind === 'train' && name && title.endsWith(` ${name}`) ? title.slice(0, -name.length - 1) : '');

/** « Métro A », « RER B », « Funiculaire de Montmartre » : une ligne sans numéro prend son nom, sinon ses deux bouts. */
export function lineTitle(plan: LivePlan, line: LiveLine): string {
  const kind = localWord(line) || t(`live.kind.${line.kind}`);
  return line.name ? `${kind} ${line.name}` : line.title || endsLabel(plan, line.ways[0]) || kind;
}

/** Où va la ligne, à côté de son numéro : son titre s'il dit autre chose que ce numéro, sinon ses deux bouts. */
export function lineRoute(plan: LivePlan, line: LiveLine): string {
  // « RER A », « Lianes 31 » à côté du numéro n'apprennent rien.
  const echo = line.name && ` ${line.title}`.toLowerCase().endsWith(` ${line.name.toLowerCase()}`);
  if (line.title && !echo) return line.title;
  return endsLabel(plan, line.ways[0]) || lineTitle(plan, line);
}

/** « Trams », « Trains »… ou « RER » à Paris, où toutes les lignes de train portent ce nom. */
export function groupLabel(plan: LivePlan, kind: LiveKind): string {
  const words = [...new Set(plan.lines.filter((line) => line.kind === kind).map(localWord))];
  return (words.length === 1 && words[0]) || t(`live.filters.${kind}`);
}

/** 1, 2, 10, 27, T100 : comme on compte, pas comme on épelle. Les lignes sans numéro à la fin. */
const byNumber = (a: LiveLine, b: LiveLine) => Number(!a.name) - Number(!b.name) || a.name.localeCompare(b.name, 'fr', { numeric: true });

/** Les lignes sous leur titre : « Métros », « Trams »… et, pour les trains, le mot du coin (« RER », « Transilien »). */
export function lineGroups(plan: LivePlan): { label: string; lines: LiveLine[] }[] {
  return kindsOf(plan).flatMap((kind) => {
    const groups = new Map<string, LiveLine[]>();
    for (const line of plan.lines) {
      if (line.kind !== kind) continue;
      const word = localWord(line);
      groups.set(word, [...(groups.get(word) ?? []), line]);
    }
    return [...groups].map(([word, lines]) => ({ label: word || t(`live.filters.${kind}`), lines: [...lines].sort(byNumber) }));
  });
}

/** Les trois premiers genres d'une ville, sans les bus : « Métro, tram et funiculaire », « Métro, tram et RER ». */
export function kindsLabel(plan: LivePlan): string {
  const kinds = kindsOf(plan).filter((kind) => kind !== 'bus').slice(0, 3);
  const names = kinds.map((kind, i) => {
    const word = kind === 'train' ? plan.lines.map(localWord).find(Boolean) : '';
    return word || (i ? t(`live.kind.${kind}`).toLowerCase() : t(`live.kind.${kind}`));
  });
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ${t('linePlan.kindsAnd')} ${names[names.length - 1]}`;
}
