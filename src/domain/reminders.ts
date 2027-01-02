/** Rappels du planning : rappels proposés par défaut et calcul des dates de notification. */
import { formatDateTime } from './dates';
import type { ID, ISODateTime, PlanEvent, PlanEventType } from './types';

export interface ReminderPreset {
  offsetMinutes: number;
  label: string;
}

const DAY = 24 * 60;

const PRESETS: Record<PlanEventType, ReminderPreset[]> = {
  flight: [
    { offsetMinutes: DAY, label: 'Enregistrement en ligne' },
    { offsetMinutes: 180, label: 'Départ pour l’aéroport' },
    { offsetMinutes: 45, label: 'Embarquement' },
  ],
  train: [
    { offsetMinutes: 60, label: 'Départ pour la gare' },
    { offsetMinutes: 20, label: 'Accès au quai' },
  ],
  bus: [
    { offsetMinutes: 45, label: 'Départ pour l’arrêt' },
    { offsetMinutes: 15, label: 'Embarquement' },
  ],
  boat: [
    { offsetMinutes: 120, label: 'Départ pour le port' },
    { offsetMinutes: 45, label: 'Embarquement' },
  ],
  car: [{ offsetMinutes: 30, label: 'Départ en voiture' }],
  lodging: [{ offsetMinutes: 120, label: 'Check-in' }],
  activity: [{ offsetMinutes: 60, label: 'Activité à venir' }],
  other: [{ offsetMinutes: 30, label: 'Rappel' }],
};

/** Rappels proposés d'office selon le type d'événement (modifiables ensuite). */
export function defaultReminders(type: PlanEventType): ReminderPreset[] {
  return PRESETS[type].map((preset) => ({ ...preset }));
}

/** « 45 min avant », « 3 h avant », « 1 j avant », « À l’heure ». */
export function formatOffset(offsetMinutes: number): string {
  const minutes = Math.max(0, Math.round(offsetMinutes));
  if (minutes === 0) return 'À l’heure';
  if (minutes % DAY === 0) return `${minutes / DAY} j avant`;
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours} h avant` : `${hours} h ${String(rest).padStart(2, '0')} avant`;
  }
  return `${minutes} min avant`;
}

/** Instant où la notification doit partir. */
export function reminderFireDate(startsAt: ISODateTime, offsetMinutes: number): Date {
  return new Date(new Date(startsAt).getTime() - offsetMinutes * 60_000);
}

/** Texte d'un rappel discret : ce qu'il faut faire est dans le titre (« Embarquement ») ; le vol, le lieu et l'heure restent dans l'app. */
export const DISCREET_REMINDER = 'Ouvrez BagaGang pour le détail.';

export interface UpcomingReminder {
  /** Identifiant stable `eventId:reminderId`, utilisé pour ne pas programmer deux fois le même rappel. */
  key: string;
  eventId: ID;
  reminderId: ID;
  fireAt: Date;
  title: string;
  body: string;
}

/**
 * Tous les rappels encore à venir pour une liste d'événements, du plus proche
 * au plus lointain. Le texte indique l'heure LOCALE de l'événement (dans son
 * fuseau), pas celle du téléphone.
 *
 * `details` faux : texte discret. Une notification se lit sur l'écran VERROUILLÉ, par n'importe qui : elle ne dit alors ni où
 * l'on va, ni quand, ni avec quel vol.
 */
export function upcomingReminders(events: readonly PlanEvent[], now: Date, details: boolean): UpcomingReminder[] {
  const result: UpcomingReminder[] = [];
  for (const event of events) {
    for (const reminder of event.reminders) {
      const fireAt = reminderFireDate(event.startsAt, reminder.offsetMinutes);
      if (Number.isNaN(fireAt.getTime()) || fireAt.getTime() <= now.getTime()) continue;
      const when = formatDateTime(event.startsAt, event.startTimezone);
      const place = event.location ? ` · ${event.location}` : '';
      result.push({
        key: `${event.id}:${reminder.id}`,
        eventId: event.id,
        reminderId: reminder.id,
        fireAt,
        title: reminder.label,
        body: details ? `${event.title} — ${when}${place}` : DISCREET_REMINDER,
      });
    }
  }
  return result.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime() || (a.key < b.key ? -1 : 1));
}
