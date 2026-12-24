/** Icônes et libellés des excursions guidées, et des événements en général (une excursion est rangée comme une activité). */
import { isExcursion, meetingTimeKnown, readExcursion, type ExcursionKind } from '@/domain/excursion';
import type { ID, PlanEvent } from '@/domain/types';
import { t } from '@/i18n';
import type { IconName } from '@/ui';

import { PLAN_TYPE_ICONS, planTypeLabel } from './planDisplay';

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

/** Chez soi ou chez des proches : un logement créé sans rappel ni billet. Ni heures ni rappels à l'écran, seulement l'adresse. */
export function isHomeStay(event: PlanEvent): boolean {
  return event.type === 'lodging' && event.reminders.length === 0 && !event.ticketId;
}

/** Heure d'une carte ; « Heure à préciser » pour une excursion dont le rendez-vous n'est pas encore connu (jamais « 00:00 ») ; « Tout le séjour » chez soi. */
export function planEventWhen(event: PlanEvent, time: string): string {
  if (isHomeStay(event)) return t('stay.where.allStay');
  return isExcursion(event) && !meetingTimeKnown(event) ? t('planning.excursion.detail.timeMissing') : time;
}
