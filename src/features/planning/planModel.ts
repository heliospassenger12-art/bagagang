/**
 * Planning : petites fonctions PURES utilisées par les écrans (mise en forme
 * des horaires avec fuseau, découpage « à venir / passés », rappels en cours
 * de saisie). Aucune dépendance à React : tout est testé dans planModel.test.ts.
 */
import { formatDateTime, formatTime, formatTzOffset, groupByDay, timeZoneLabel, zonedDayOf } from '@/domain/dates';
import { formatOffset } from '@/domain/reminders';
import { parallelBlocks } from '@/domain/subgroups';
import type { ISODate, ISODateTime, PlanEvent, PlanEventType, TimeZone } from '@/domain/types';

/** Ordre des types dans le formulaire. */
export const PLAN_TYPES: readonly PlanEventType[] = [
  'flight',
  'train',
  'bus',
  'car',
  'boat',
  'lodging',
  'activity',
  'other',
];

/** Types qui ont un lieu de départ ET un lieu d'arrivée (la règle vit dans le domaine, l'itinéraire s'en sert aussi). */
export { isTransport } from '@/domain/itinerary';

/** Ville d'un fuseau, sans le pays : « Rome (Italie) » → « Rome ». Court, pour tenir à côté d'une heure. */
export function zoneCity(tz: TimeZone): string {
  return timeZoneLabel(tz).replace(/\s*\([^)]*\)\s*$/, '');
}

/** « Rome (Italie) · UTC+1 » : libellé complet d'un fuseau à un instant donné (champ du formulaire). */
export function zoneFullLabel(iso: ISODateTime, tz: TimeZone): string {
  const offset = formatTzOffset(iso, tz);
  return offset ? `${timeZoneLabel(tz)} · ${offset}` : timeZoneLabel(tz);
}

/**
 * Complément « · Rome (UTC+1) » ajouté à une heure quand le fuseau du lieu
 * n'est pas celui du téléphone. Vide sinon : inutile de préciser l'évidence.
 */
export function zoneSuffix(iso: ISODateTime, tz: TimeZone, deviceTz: TimeZone): string {
  if (tz === deviceTz) return '';
  return ` · ${zoneCity(tz)} (${formatTzOffset(iso, tz)})`;
}

/** Heure locale du lieu : « 08:30 » ou « 08:30 · Paris (UTC+2) ». */
export function timeWithZone(iso: ISODateTime, tz: TimeZone, deviceTz: TimeZone): string {
  return `${formatTime(iso, tz)}${zoneSuffix(iso, tz, deviceTz)}`;
}

/** Jour et heure locale du lieu : « mer. 12 mai · 08:30 » (+ fuseau s'il diffère de celui du téléphone). */
export function dateTimeWithZone(iso: ISODateTime, tz: TimeZone, deviceTz: TimeZone): string {
  return `${formatDateTime(iso, tz)}${zoneSuffix(iso, tz, deviceTz)}`;
}

type EventTimes = Pick<PlanEvent, 'startsAt' | 'startTimezone' | 'endsAt' | 'endTimezone'>;

/**
 * Horaires d'une carte du planning, toujours à l'heure du lieu :
 * « 07:10 », « 07:10 → 09:15 », « 15:00 → dim. 10 janv. · 11:00 » (fin un autre jour),
 * « 18:05 · New York (UTC−5) → 07:40 · Paris (UTC+1) » (fuseaux différents).
 */
export function eventTimeRange(event: EventTimes, deviceTz: TimeZone): string {
  const { startsAt, startTimezone, endsAt } = event;
  if (!endsAt) return timeWithZone(startsAt, startTimezone, deviceTz);
  const endTimezone = event.endTimezone ?? startTimezone;
  const sameDay = zonedDayOf(startsAt, startTimezone) === zonedDayOf(endsAt, endTimezone);
  const end = sameDay ? formatTime(endsAt, endTimezone) : formatDateTime(endsAt, endTimezone);
  if (endTimezone === startTimezone) {
    // Même fuseau au départ et à l'arrivée : on ne l'écrit qu'une fois, à la fin.
    return `${formatTime(startsAt, startTimezone)} → ${end}${zoneSuffix(startsAt, startTimezone, deviceTz)}`;
  }
  return `${timeWithZone(startsAt, startTimezone, deviceTz)} → ${end}${zoneSuffix(endsAt, endTimezone, deviceTz)}`;
}

/** « Paris CDG → Rome FCO », « Paris CDG », « → Rome FCO » ou chaîne vide. */
export function routeLabel(event: Pick<PlanEvent, 'location' | 'endLocation'>): string {
  const from = event.location.trim();
  const to = event.endLocation.trim();
  if (from && to) return `${from} → ${to}`;
  if (to) return `→ ${to}`;
  return from;
}

export interface TimelineDay {
  day: ISODate;
  events: PlanEvent[];
}

export interface Timeline {
  /** Jours à venir (ou en cours), du plus proche au plus lointain. */
  upcoming: TimelineDay[];
  /** Jours passés, du plus récent au plus ancien. */
  past: TimelineDay[];
  pastCount: number;
}

/** Un événement est « passé » quand sa fin (ou son début s'il n'a pas de fin) est derrière nous. */
export function isPastEvent(event: Pick<PlanEvent, 'startsAt' | 'endsAt'>, now: Date): boolean {
  const ms = Date.parse(event.endsAt ?? event.startsAt);
  return !Number.isNaN(ms) && ms < now.getTime();
}

/** Range les événements par jour (dans le fuseau de chacun) et sépare ceux qui sont passés. */
export function buildTimeline(events: readonly PlanEvent[], now: Date): Timeline {
  const pastEvents = events.filter((event) => isPastEvent(event, now));
  const upcomingEvents = events.filter((event) => !isPastEvent(event, now));
  const group = (list: PlanEvent[]): TimelineDay[] =>
    groupByDay(
      list,
      (event) => event.startsAt,
      (event) => event.startTimezone,
    ).map(({ day, items }) => ({ day, events: items }));
  return {
    upcoming: group(upcomingEvents),
    past: group(pastEvents).reverse(),
    pastCount: pastEvents.length,
  };
}

/** Lignes de la liste du planning (une seule `FlatList` pour les titres de jour et les cartes). */
export type TimelineRow =
  | { kind: 'day'; key: string; day: ISODate; past: boolean }
  | { kind: 'event'; key: string; event: PlanEvent; past: boolean }
  /** Activités qui ont lieu EN MÊME TEMPS (deux programmes) : affichées côte à côte. */
  | { kind: 'parallel'; key: string; events: PlanEvent[]; past: boolean }
  | { kind: 'pastToggle'; key: string; count: number; open: boolean };

export function timelineRows(timeline: Timeline, pastOpen: boolean): TimelineRow[] {
  const rows: TimelineRow[] = [];
  const pushDays = (days: TimelineDay[], past: boolean) => {
    for (const { day, events } of days) {
      rows.push({ kind: 'day', key: `${past ? 'past' : 'next'}-${day}`, day, past });
      for (const block of parallelBlocks(events)) {
        if (block.length === 1) rows.push({ kind: 'event', key: block[0].id, event: block[0], past });
        else rows.push({ kind: 'parallel', key: `parallel-${block.map((event) => event.id).join('-')}`, events: block, past });
      }
    }
  };
  pushDays(timeline.upcoming, false);
  if (timeline.pastCount > 0) {
    rows.push({ kind: 'pastToggle', key: 'past-toggle', count: timeline.pastCount, open: pastOpen });
    if (pastOpen) pushDays(timeline.past, true);
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Rappels en cours de saisie (formulaire)
// ---------------------------------------------------------------------------

export interface ReminderDraft {
  /** Minutes avant le début. */
  offsetMinutes: number;
  label: string;
}

/** Délais proposés dans la feuille « Ajouter un rappel » : à l'heure, 15 min … 2 jours. */
export const REMINDER_PRESET_OFFSETS = [0, 15, 30, 60, 120, 180, 1440, 2880] as const;
export type ReminderPresetOffset = (typeof REMINDER_PRESET_OFFSETS)[number];

/** Du plus lointain au plus proche du départ, comme ils sonneront. */
export function sortReminders(list: readonly ReminderDraft[]): ReminderDraft[] {
  return [...list].sort((a, b) => b.offsetMinutes - a.offsetMinutes);
}

/** Ajoute un rappel ; s'il en existe déjà un au même délai, son texte est remplacé (pas de doublon). */
export function upsertReminder(list: readonly ReminderDraft[], draft: ReminderDraft): ReminderDraft[] {
  const offsetMinutes = Math.max(0, Math.round(draft.offsetMinutes));
  const cleaned: ReminderDraft = { offsetMinutes, label: draft.label.trim() };
  return sortReminders([...list.filter((reminder) => reminder.offsetMinutes !== offsetMinutes), cleaned]);
}

export function removeReminder(list: readonly ReminderDraft[], offsetMinutes: number): ReminderDraft[] {
  return list.filter((reminder) => reminder.offsetMinutes !== offsetMinutes);
}

/** « 3 h avant · Départ pour l’aéroport ». */
export function reminderLine(reminder: ReminderDraft): string {
  const when = formatOffset(reminder.offsetMinutes);
  return reminder.label.trim() ? `${when} · ${reminder.label.trim()}` : when;
}
