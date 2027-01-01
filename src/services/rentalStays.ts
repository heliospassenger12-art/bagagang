/**
 * Les logements LOUÉS (hôtel, location, camping) parmi mes étapes : rien dans une étape ne le dit, et cela change une chose, l'adresse d'une
 * location hors de France peut être cherchée chez OpenStreetMap ; celle de proches, jamais. Gardé sur CET appareil (`session.rentalStaysByKey`).
 * Sans cette marque (étape d'avant, ou créée autrement) : on ne sait pas, donc rien n'est proposé.
 */
import { db } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { companionsKey } from '@/domain/companions';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { requireCanManage, requireTripMember } from './guards';

const MOST_KEPT = 100;

export const isRentalStay = (state: Pick<SessionState, 'rentalStaysByKey'>, tripId: ID, eventId: ID, userId: ID): boolean =>
  ((state.rentalStaysByKey ?? {})[companionsKey(tripId, userId)] ?? []).includes(eventId);

export function markRentalStay(eventId: ID, actorId: ID): void {
  const event = db.get('planEvents', eventId);
  if (!event) throw new ServiceError('not-found', `planEvents/${eventId}`);
  requireTripMember(event.tripId, actorId);
  requireCanManage(event, actorId);
  const all = session.get().rentalStaysByKey ?? {};
  const key = companionsKey(event.tripId, actorId);
  session.set({ rentalStaysByKey: { ...all, [key]: [...(all[key] ?? []).filter((id) => id !== eventId), eventId].slice(-MOST_KEPT) } });
}
