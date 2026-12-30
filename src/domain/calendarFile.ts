/**
 * Une étape du programme sous forme de fichier de calendrier (« .ics », norme RFC 5545) : l'agenda du téléphone la range,
 * puis sonne à l'heure des rappels, même quand BagaGang est fermé. Sert au site, qui ne sait pas envoyer de notification.
 * Fichier PUR.
 *
 * Un agenda se partage souvent (famille, travail) : n'y vont que le titre, les heures, le lieu et les rappels, jamais les
 * notes ni le numéro de réservation.
 */
import { addDays, zonedDayOf } from './dates';
import { endTimeKnown, eventDay, eventEnd, startTimeKnown } from './eventTime';
import type { ISODate, PlanEvent } from './types';

/** Longueur d'une ligne, en octets, avant de la couper (la suite commence par une espace). */
const LINE_BYTES = 75;

const instant = (ms: number) => `${new Date(ms).toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
const day = (date: ISODate) => date.replace(/-/g, '');

/** Un texte écrit par quelqu'un ne peut ni ouvrir une nouvelle ligne du fichier, ni en changer le sens. */
function plain(text: string): string {
  return text
    .replace(/\r\n?|[\u0085\u2028\u2029]/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .trim()
    .replace(/[\\;,]/g, '\\$&')
    .replace(/\n/g, '\\n');
}

function bytesOf(letter: string): number {
  const code = letter.codePointAt(0) ?? 0;
  return code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
}

/** Coupe une ligne trop longue, jamais au milieu d'une lettre. */
function fold(line: string): string {
  let bytes = 0;
  let out = '';
  for (const letter of line) {
    const size = bytesOf(letter);
    if (bytes + size > LINE_BYTES) {
      out += '\r\n ';
      bytes = 1;
    }
    out += letter;
    bytes += size;
  }
  return out;
}

export interface CalendarOptions {
  now: Date;
  /** Écrit dans la description quand on ne connaît pas l'heure de fin : l'agenda, lui, en exige une. */
  endUnknown: string;
  /** Arrivée d'un trajet, écrite dans la description. */
  arrival: (place: string) => string;
}

/** Le fichier d'une étape, ou `null` si sa date est illisible. */
export function calendarFile(event: PlanEvent, options: CalendarOptions): string | null {
  const start = Date.parse(event.startsAt);
  const end = eventEnd(event);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;

  const timed = startTimeKnown(event);
  const lastDay = event.endsAt ? zonedDayOf(event.endsAt, event.endTimezone ?? event.startTimezone) : eventDay(event);
  // Jour seul : une journée entière. Sinon des instants UTC, que l'agenda montre à l'heure du téléphone.
  const when = timed
    ? [`DTSTART:${instant(start)}`, `DTEND:${instant(Math.max(end, start + 60_000))}`]
    : [`DTSTART;VALUE=DATE:${day(eventDay(event))}`, `DTEND;VALUE=DATE:${day(addDays(lastDay, 1))}`];

  const details = [event.endLocation.trim() ? options.arrival(event.endLocation.trim()) : '', timed && !endTimeKnown(event) ? options.endUnknown : ''].filter(Boolean);
  const changed = Math.max(0, Math.round((Date.parse(event.updatedAt) - Date.parse(event.createdAt)) / 60_000)) || 0;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BagaGang//Programme//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // Toujours le même nom pour la même étape : un agenda qui sait le faire remplace l'ancienne au lieu d'en ajouter une.
    `UID:${plain(event.id)}@bagagang`,
    `SEQUENCE:${changed}`,
    `DTSTAMP:${instant(options.now.getTime())}`,
    ...when,
    `SUMMARY:${plain(event.title)}`,
    ...(event.location.trim() ? [`LOCATION:${plain(event.location)}`] : []),
    ...(details.length > 0 ? [`DESCRIPTION:${plain(details.join('\n'))}`] : []),
    ...(timed ? event.reminders : [])
      // Un rappel déjà passé sonnerait peut-être tout de suite.
      .filter((reminder) => start - reminder.offsetMinutes * 60_000 > options.now.getTime())
      .flatMap((reminder) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${plain(reminder.label || event.title)}`, `TRIGGER:-PT${Math.max(0, Math.round(reminder.offsetMinutes))}M`, 'END:VALARM']),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

/** Nom du fichier : le titre, sans accents ni signes (« vol-paris-rome.ics »). */
export function calendarFileName(title: string): string {
  const name = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return `${name || 'bagagang'}.ics`;
}
