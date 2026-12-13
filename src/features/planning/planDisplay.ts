/** Icônes, libellés et navigation du planning (petites aides partagées par ses écrans). */
import { router } from 'expo-router';

import type { ID, PlanEventType } from '@/domain/types';
import { t, type TKey } from '@/i18n';
import type { IconName } from '@/ui';

export const PLAN_TYPE_ICONS: Record<PlanEventType, IconName> = {
  flight: 'airplane-outline',
  train: 'train-outline',
  bus: 'bus-outline',
  car: 'car-outline',
  boat: 'boat-outline',
  lodging: 'bed-outline',
  activity: 'walk-outline',
  other: 'calendar-outline',
};

const TYPE_LABELS: Record<PlanEventType, TKey> = {
  flight: 'planning.types.flight',
  train: 'planning.types.train',
  bus: 'planning.types.bus',
  car: 'planning.types.car',
  boat: 'planning.types.boat',
  lodging: 'planning.types.lodging',
  activity: 'planning.types.activity',
  other: 'planning.types.other',
};

export function planTypeLabel(type: PlanEventType): string {
  return t(TYPE_LABELS[type]);
}

/** « mercredi 12 mai » → « Mercredi 12 mai » (titres de jour). */
export function capitalize(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

/**
 * Retour à l'écran précédent ; si la page a été ouverte seule (lien, web,
 * notification), on va à l'écran « parent » indiqué au lieu de ne rien faire.
 */
export function goBackOr(fallback: string): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function planningPath(tripId: ID): string {
  return `/trip/${tripId}/planning`;
}

export function planEventPath(tripId: ID, eventId: ID): string {
  return `/trip/${tripId}/planning/${eventId}`;
}

export function ticketsPath(tripId: ID): string {
  return `/trip/${tripId}/tickets`;
}

export function ticketPath(tripId: ID, ticketId: ID): string {
  return `/trip/${tripId}/tickets/${ticketId}`;
}
