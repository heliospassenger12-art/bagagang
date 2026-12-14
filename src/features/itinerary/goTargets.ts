/** Destinations proposées par « Y aller » pour un événement : son lieu, ou départ et arrivée d'un transport. */
import { endPointOf, startPointOf } from '@/domain/itinerary';
import type { PlanEvent } from '@/domain/types';
import { t } from '@/i18n';

import type { GoTarget } from './GoThereSheet';

export function goTargetsOf(event: PlanEvent): GoTarget[] {
  const targets: GoTarget[] = [];
  const start = startPointOf(event);
  const end = endPointOf(event);
  if (start) {
    targets.push({
      key: 'start',
      label: t('itinerary.links.targetStart'),
      name: event.location.trim() || event.title,
      point: start,
    });
  }
  if (end) {
    targets.push({
      key: 'end',
      label: t('itinerary.links.targetEnd'),
      name: event.endLocation.trim() || event.title,
      point: end,
    });
  }
  return targets;
}
