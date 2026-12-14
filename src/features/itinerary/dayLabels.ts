/** Libellés des jours de l'itinéraire (sélecteur, titres). */
import { formatDayLong, formatDayShort } from '@/domain/dates';
import type { ItineraryDay } from '@/domain/itinerary';
import type { ISODate } from '@/domain/types';
import { t } from '@/i18n';

/** « Jour 1 · ven. 8 janv. », ou « Avant · … » / « Après · … » hors des dates du voyage. */
export function dayChipLabel(day: Pick<ItineraryDay, 'day' | 'kind' | 'dayNumber'>): string {
  const date = formatDayShort(day.day);
  if (day.kind === 'before') return t('itinerary.days.before', { date });
  if (day.kind === 'after') return t('itinerary.days.after', { date });
  return t('itinerary.days.day', { number: day.dayNumber ?? '', date });
}

/** « Samedi 9 janvier » (titre d'une journée). */
export function dayTitle(day: ISODate): string {
  const text = formatDayLong(day);
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}
