/**
 * Planning : petites fonctions PURES utilisées par les écrans (mise en forme
 * des horaires avec fuseau, découpage « à venir / passés », rappels en cours
 * de saisie). Aucune dépendance à React : tout est testé dans planModel.test.ts.
 */
import { formatDateTime, formatDayShort, formatTime, formatTzOffset, groupByDay, timeZoneLabel, tzOffsetMinutes, zonedDayOf } from '@/domain/dates';
import { atMidnight, endTimeKnown, eventDay, eventEnd, startTimeKnown, type EventSpan } from '@/domain/eventTime';
import { slotInstant } from '@/domain/places';
import { formatOffset } from '@/domain/reminders';
import { parallelBlocks } from '@/domain/subgroups';
import type { ISODate, ISODateTime, PlanEvent, PlanEventType, TimeZone } from '@/domain/types';
import { t } from '@/i18n';

/**
 * Ce qu'on ajoute d'abord à la main : une sortie, un repas, un rendez-vous. Trajets et nuits arrivent par « Billets » et « Logement ».
 * Avec « Vol » coché d'avance, un restaurant ajouté sans regarder devenait un avion, avec le trajet vers l'aéroport et ses rappels.
 */
export const NEW_STEP_TYPE: PlanEventType = 'activity';

/** Ordre des types dans le formulaire : le type proposé d'abord. */
export const PLAN_TYPES: readonly PlanEventType[] = [NEW_STEP_TYPE, 'flight', 'train', 'bus', 'car', 'boat', 'lodging', 'other'];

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
 * Complément « · Lisbonne (UTC+0) » ajouté à une heure quand il n'est pas la même heure là-bas que sur le téléphone.
 * Vide sinon : inutile de préciser l'évidence (Rome vit à l'heure de Paris).
 */
export function zoneSuffix(iso: ISODateTime, tz: TimeZone, deviceTz: TimeZone): string {
  if (tz === deviceTz || tzOffsetMinutes(iso, tz) === tzOffsetMinutes(iso, deviceTz)) return '';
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

/** Jour, et heure si on la connaît : « ven. 22 janv. · 08:20 », ou « ven. 22 janv. » pour un billet dont on ne sait que le jour. */
export function dayWithTime(iso: ISODateTime, tz: TimeZone, deviceTz: TimeZone, known = !atMidnight(iso, tz)): string {
  return known ? dateTimeWithZone(iso, tz, deviceTz) : formatDayShort(zonedDayOf(iso, tz));
}

/** Le début d'avant, à côté du nouveau : « 20:00 », ou « sam. 16 mai, 20:00 » s'il était un autre jour. */
export function formerTime(event: PlanEvent, from: ISODateTime): string {
  const tz = event.startTimezone;
  const time = atMidnight(from, tz) ? t('planning.timeMissing').toLowerCase() : formatTime(from, tz);
  const day = zonedDayOf(from, tz);
  return day === eventDay(event) ? time : `${formatDayShort(day)}, ${time}`;
}

/** Ce qui a changé, en une ligne : « sam. 16 mai, 20:00 → 21:00 », « sam. 16 mai → dim. 17 mai ». */
export function moveLine(event: PlanEvent, from: ISODateTime): string {
  const tz = event.startTimezone;
  const [before, after] = [from, event.startsAt].map((iso) => ({ day: formatDayShort(zonedDayOf(iso, tz)), time: atMidnight(iso, tz) ? '' : formatTime(iso, tz) }));
  if (before.day === after.day) return `${after.day}, ${before.time && after.time ? `${before.time} → ${after.time}` : after.time || t('planning.timeMissing').toLowerCase()}`;
  const sameTime = before.time === after.time;
  const side = ({ day, time }: typeof before) => (sameTime || !time ? day : `${day}, ${time}`);
  return `${side(before)} → ${side(after)}`;
}

/**
 * Horaires d'une carte du planning, toujours à l'heure du lieu :
 * « 07:10 », « 07:10 → 09:15 », « 15:00 → dim. 10 janv. · 11:00 » (fin un autre jour),
 * « 18:05 · New York (UTC−5) → 07:40 · Paris (UTC+1) » (fuseaux différents).
 * `shownOn` : le jour sous lequel la carte est rangée ; après celui du début (le logement de ce soir), « Jusqu'au … ».
 */
export function eventTimeRange(event: EventSpan, deviceTz: TimeZone, shownOn?: ISODate): string {
  const { startsAt, startTimezone, endsAt } = event;
  const known = startTimeKnown(event);
  if (!endsAt) return known ? timeWithZone(startsAt, startTimezone, deviceTz) : t('planning.timeMissing');
  const endTimezone = event.endTimezone ?? startTimezone;
  const [startDay, endDay] = [eventDay(event), zonedDayOf(endsAt, endTimezone)];
  const sameDay = startDay === endDay;
  const endKnown = endTimeKnown(event);
  if (!known || (shownOn && shownOn > startDay)) {
    const lastDay = sameDay || shownOn === endDay;
    if (!endKnown) return lastDay ? t(sameDay ? 'planning.timeMissing' : 'planning.list.lastDay') : t('planning.list.until', { when: formatDayShort(endDay) });
    const zone = zoneSuffix(endsAt, endTimezone, deviceTz);
    return lastDay ? t('planning.list.untilTime', { time: `${formatTime(endsAt, endTimezone)}${zone}` }) : t('planning.list.until', { when: `${formatDateTime(endsAt, endTimezone)}${zone}` });
  }
  const end = sameDay ? formatTime(endsAt, endTimezone) : endKnown ? formatDateTime(endsAt, endTimezone) : formatDayShort(endDay);
  if (endTimezone === startTimezone) {
    // Même fuseau au départ et à l'arrivée : on ne l'écrit qu'une fois, à la fin.
    return `${formatTime(startsAt, startTimezone)} → ${end}${zoneSuffix(startsAt, startTimezone, deviceTz)}`;
  }
  return `${timeWithZone(startsAt, startTimezone, deviceTz)} → ${end}${zoneSuffix(endsAt, endTimezone, deviceTz)}`;
}

/** Ces mots sont dans le titre, entiers (« Nice » n'est pas dans « Niceville »). */
function saysAlready(title: string, words: string): boolean {
  const at = title.indexOf(words);
  return at >= 0 && !/[\p{L}\d]$/u.test(title.slice(0, at)) && !/^[\p{L}\d]/u.test(title.slice(at + words.length));
}

/**
 * Sous le titre d'une carte : « Paris CDG → Rome FCO », « → Rome FCO », l'adresse, ou rien. Jamais ce que le titre dit déjà :
 * rien sous « Train Paris → Lyon », et l'adresse seule pour « Le Stern, 1 rue du Dôme » sous « Le Stern ».
 */
export function routeLabel(event: Pick<PlanEvent, 'title' | 'location' | 'endLocation'>): string {
  const [title, from, to] = [event.title.trim(), event.location.trim(), event.endLocation.trim()];
  const route = from && to ? `${from} → ${to}` : to ? `→ ${to}` : from;
  if (!title || !route) return route;
  if (saysAlready(title, route)) return '';
  return route.startsWith(`${title}, `) ? route.slice(title.length + 2) : route;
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

/** Un événement est « passé » quand sa fin est derrière nous (sans heure connue : le soir de son jour, voir `eventEnd`). */
export function isPastEvent(event: EventSpan, now: Date): boolean {
  return eventEnd(event) < now.getTime();
}

/**
 * Moment qui range un événement dans la frise. Commencé un jour d'avant et pas fini, il est rangé AUJOURD'HUI, jamais
 * sous « Hier » : à l'heure où il finit si c'est aujourd'hui, sinon ce soir, après le reste de la journée.
 */
function timelineMoment(event: PlanEvent, now: Date): { iso: ISODateTime; tz: TimeZone } {
  const tz = event.endTimezone ?? event.startTimezone;
  const today = zonedDayOf(now.toISOString(), tz);
  if (eventDay(event) >= today) return { iso: event.startsAt, tz: event.startTimezone };
  const end = event.endsAt ? Date.parse(event.endsAt) : eventEnd(event);
  return { iso: new Date(Math.min(end, Date.parse(slotInstant(today, 24 * 60 - 1, tz)))).toISOString(), tz };
}

/** Range les événements par jour (dans le fuseau de chacun) et sépare ceux qui sont passés. */
export function buildTimeline(events: readonly PlanEvent[], now: Date): Timeline {
  const pastEvents = events.filter((event) => isPastEvent(event, now));
  const upcoming = events.filter((event) => !isPastEvent(event, now)).map((event) => ({ event, ...timelineMoment(event, now) }));
  return {
    upcoming: groupByDay(
      upcoming,
      ({ iso }) => iso,
      ({ tz }) => tz,
    ).map(({ day, items }) => ({ day, events: items.map(({ event }) => event) })),
    past: groupByDay(
      pastEvents,
      (event) => event.startsAt,
      (event) => event.startTimezone,
    )
      .map(({ day, items }) => ({ day, events: items }))
      .reverse(),
    pastCount: pastEvents.length,
  };
}

/** Lignes de la liste du planning (une seule `FlatList` pour les titres de jour et les cartes). */
export type TimelineRow =
  | { kind: 'day'; key: string; day: ISODate; past: boolean }
  | { kind: 'event'; key: string; day: ISODate; event: PlanEvent; past: boolean }
  /** Activités qui ont lieu EN MÊME TEMPS (deux programmes) : affichées côte à côte. */
  | { kind: 'parallel'; key: string; day: ISODate; events: PlanEvent[]; past: boolean }
  /** « Proposition de séjour », billets, excursions : pendant le voyage, après les journées (avant, en haut de l'écran). */
  | { kind: 'shortcuts'; key: string }
  | { kind: 'pastToggle'; key: string; count: number; open: boolean };

export function timelineRows(timeline: Timeline, pastOpen: boolean, shortcuts = false): TimelineRow[] {
  const rows: TimelineRow[] = [];
  const pushDays = (days: TimelineDay[], past: boolean) => {
    for (const { day, events } of days) {
      rows.push({ kind: 'day', key: `${past ? 'past' : 'next'}-${day}`, day, past });
      for (const block of parallelBlocks(events)) {
        if (block.length === 1) rows.push({ kind: 'event', key: block[0].id, day, event: block[0], past });
        else rows.push({ kind: 'parallel', key: `parallel-${block.map((event) => event.id).join('-')}`, day, events: block, past });
      }
    }
  };
  pushDays(timeline.upcoming, false);
  if (shortcuts) rows.push({ kind: 'shortcuts', key: 'shortcuts' });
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
