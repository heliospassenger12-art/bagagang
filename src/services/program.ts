/**
 * Brouillon de programme → planning. Le brouillon (src/domain/programDraft.ts) ne touche à rien :
 * c'est seulement quand quelqu'un valide les créneaux cochés qu'ils deviennent des événements du
 * planning, par le service du planning (mêmes contrôles : participant du voyage, partage normalisé).
 */
import type { GeoPoint } from '@/domain/itinerary';
import type { ShareSettings } from '@/domain/permissions';
import type { ID, ISODateTime, PlanEvent } from '@/domain/types';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';
import { createPlanEvent } from './planning';

/** Un créneau validé, prêt à entrer au planning (titre déjà traduit par l'écran). */
export interface DraftPlanItem {
  title: string;
  startsAt: ISODateTime;
  endsAt: ISODateTime;
  /** Lieu précis (envie tirée d'un lieu), sinon rien. */
  point?: GeoPoint | null;
  location?: string;
  notes?: string;
  /** Créneau sans rien de précis (repas « à choisir ») : aucun rappel, pour ne pas sonner en série. */
  noReminder?: boolean;
}

/**
 * Au plus 300 créneaux d'un coup : 60 jours avec déjeuner et dîner (120), plus les envies et les
 * événements choisis. Une simple barrière contre un envoi absurde, jamais atteinte en usage normal.
 */
export const MAX_DRAFT_ITEMS = 300;

/**
 * Ajoute les créneaux validés au planning, avec le partage choisi à l'écran (le groupe, en général :
 * c'est le programme de tous). Renvoie les événements créés.
 */
export async function addDraftToPlanning(
  tripId: ID,
  items: readonly DraftPlanItem[],
  share: ShareSettings,
  actorId: ID,
): Promise<PlanEvent[]> {
  const trip = requireTripMember(tripId, actorId);
  if (items.length === 0 || items.length > MAX_DRAFT_ITEMS) throw new ServiceError('invalid', 'items');
  const created: PlanEvent[] = [];
  for (const item of items) {
    created.push(
      await createPlanEvent(
        tripId,
        {
          type: 'activity',
          title: item.title,
          startsAt: item.startsAt,
          startTimezone: trip.timezone,
          endsAt: item.endsAt,
          endTimezone: trip.timezone,
          location: item.location ?? '',
          notes: item.notes ?? '',
          ...(item.point ? { latitude: item.point.latitude, longitude: item.point.longitude } : {}),
          share,
          ...(item.noReminder ? { reminders: [] } : {}),
        },
        actorId,
      ),
    );
  }
  return created;
}
