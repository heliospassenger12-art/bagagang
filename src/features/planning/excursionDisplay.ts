/** Icônes et libellés des excursions guidées, et des événements en général (une excursion est rangée comme une activité). */
import { formatDayShort, formatTzOffset, zonedDayOf } from '@/domain/dates';
import { eventDay, isHomeStay, startTimeKnown } from '@/domain/eventTime';
import { readExcursion, type ExcursionKind } from '@/domain/excursion';
import type { ID, PlanEvent, TimeZone, Trip } from '@/domain/types';
import { t } from '@/i18n';
import type { IconName } from '@/ui';

import { PLAN_TYPE_ICONS, planTypeLabel } from './planDisplay';
import { dayWithTime } from './planModel';

export const EXCURSION_ICONS: Record<ExcursionKind, IconName> = {
  boat: 'boat-outline',
  safari: 'telescope-outline',
  hike: 'footsteps-outline',
  snowmobile: 'speedometer-outline',
  sledDogs: 'paw-outline',
  sleigh: 'snow-outline',
  dayTrip: 'bus-outline',
  other: 'compass-outline',
};

export function excursionKindLabel(kind: ExcursionKind): string {
  return t(`planning.excursion.kinds.${kind}`);
}

/** Icône d'un événement : celle de l'excursion si c'en est une, sinon celle de son type. */
export function planEventIcon(event: Pick<PlanEvent, 'type' | 'notes'>): IconName {
  const excursion = readExcursion(event);
  return excursion ? EXCURSION_ICONS[excursion.kind] : PLAN_TYPE_ICONS[event.type];
}

/** « Excursion », ou le type de l'événement. */
export function planEventLabel(event: Pick<PlanEvent, 'type' | 'notes'>): string {
  return readExcursion(event) ? t('planning.excursion.label') : planTypeLabel(event.type);
}

export function newExcursionPath(tripId: ID): string {
  return `/trip/${tripId}/planning/new?excursion=1`;
}

export function excursionsPath(tripId: ID): string {
  return `/trip/${tripId}/discover/excursions`;
}

export { isHomeStay };

type TripDates = Pick<Trip, 'startDate' | 'endDate' | 'oneWay'>;

/** Ce logement vaut-il pour tout le voyage ? (Sinon — road trip, nuits partagées entre deux toits — on dit ses jours.) */
export function coversTrip(event: PlanEvent, trip: TripDates): boolean {
  if (eventDay(event) > trip.startDate) return false;
  return !event.endsAt || trip.oneWay === true || zonedDayOf(event.endsAt, event.endTimezone ?? event.startTimezone) >= trip.endDate;
}

/** Heure d'une carte : « Tout le séjour » (ou ses jours) chez soi, « Heure à préciser » quand on ne sait que le jour (jamais « 00:00 »). */
export function planEventWhen(event: PlanEvent, time: string, trip: TripDates | undefined): string {
  if (isHomeStay(event)) {
    if (!event.endsAt || !trip || coversTrip(event, trip)) return t('stay.where.allStay');
    return `${formatDayShort(eventDay(event))} → ${formatDayShort(zonedDayOf(event.endsAt, event.endTimezone ?? event.startTimezone))}`;
  }
  return startTimeKnown(event) || event.type === 'lodging' ? time : t('planning.timeMissing');
}

/** Le jour et l'heure d'une étape envoyée dans la discussion : « sam. 16 mai · 20:00 », « sam. 16 mai · Heure à préciser ». */
export function stepWhen(event: PlanEvent, deviceTz: TimeZone, trip: TripDates | undefined): string {
  if (isHomeStay(event)) return planEventWhen(event, '', trip);
  const known = startTimeKnown(event);
  const { startsAt, startTimezone } = event;
  // Même heure ici et là-bas (Paris, Rome) : nommer la ville n'apprend rien, et la carte est étroite.
  const sameClock = formatTzOffset(startsAt, startTimezone) === formatTzOffset(startsAt, deviceTz);
  const when = dayWithTime(startsAt, startTimezone, sameClock ? startTimezone : deviceTz, known);
  return known ? when : `${when} · ${t('planning.timeMissing')}`;
}
