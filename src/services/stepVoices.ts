/**
 * Ce que chacun dit lui-même d'une étape partagée : « J'y vais » ou « Je n'y vais pas », et un autre jour ou une autre heure
 * (règles : `src/domain/stepVoices.ts`). On n'écrit jamais dans l'étape de quelqu'un d'autre : en ligne, cela part dans ma
 * carte scellée du voyage (`sync/stepCards.ts`), et le téléphone de l'auteur reprend l'heure dans son étape (`adoptMoves`).
 */
import { db } from '@/data/db';
import { syncState } from '@/data/syncState';
import { canAnswer, canReschedule, movedTo, withAnswer, withMove, withVoices } from '@/domain/stepVoices';
import type { ID, ISODateTime, PlanEvent } from '@/domain/types';

import { ServiceError } from './errors';
import { requireRow, requireTripMember } from './guards';
import { syncJourneysForCurrentUser } from './journeys';
import { updatePlanEvent } from './planning';
import { syncRemindersForCurrentUser } from './reminderSync';

/** Un voyage en ligne d'avant le chiffrement n'a pas de carte scellée : rien ne peut y porter ce que chacun dit. */
export function carriesVoices(tripId: ID): boolean {
  return !syncState.isTripOnline(tripId) || !!syncState.get().tripKeys[tripId];
}

function write(event: PlanEvent): PlanEvent {
  db.putAside('planEvents', event);
  syncJourneysForCurrentUser();
  void syncRemindersForCurrentUser();
  return event;
}

/** « J'y vais » (ou pas), pour soi seulement : une étape partagée que l'on voit. */
export async function answerPlanEvent(eventId: ID, going: boolean, actorId: ID): Promise<PlanEvent> {
  const event = requireRow('planEvents', eventId);
  const trip = requireTripMember(event.tripId, actorId);
  if (!canAnswer(event, actorId, trip)) throw new ServiceError('forbidden', 'answer');
  if (!carriesVoices(trip.id)) throw new ServiceError('invalid', 'clear trip');
  const now = new Date();
  return write(withVoices(event, withAnswer(event, actorId, going, now), trip, now));
}

/** Un autre jour ou une autre heure, la durée ne change pas : l'auteur, ou toute personne du gang qui voit l'étape. */
export async function movePlanEvent(eventId: ID, startsAt: ISODateTime, actorId: ID): Promise<PlanEvent> {
  const event = requireRow('planEvents', eventId);
  const trip = requireTripMember(event.tripId, actorId);
  if (!canReschedule(event, actorId, trip)) throw new ServiceError('forbidden', 'schedule');
  if (Number.isNaN(Date.parse(startsAt))) throw new ServiceError('invalid', 'startsAt');
  const start = new Date(startsAt).toISOString();
  if (event.ownerId === actorId) return updatePlanEvent(eventId, movedTo(event, start), actorId);
  if (!carriesVoices(trip.id)) throw new ServiceError('invalid', 'clear trip');
  if (Date.parse(start) === Date.parse(event.startsAt)) return event;
  const now = new Date();
  return write(withVoices(event, withMove(event, actorId, start, now), trip, now));
}

/**
 * Mes étapes dont quelqu'un d'autre a changé l'heure : je la reprends. Tout le monde la reçoit alors avec l'étape elle-même, y
 * compris une ancienne version de l'app, et elle reste si la personne quitte le voyage. Une étape refusée ne bloque pas les autres.
 */
export async function adoptMoves(ownerId: ID): Promise<void> {
  for (const { id, startsAt, endsAt } of db.list('planEvents', (event) => event.ownerId === ownerId && !!event.authored)) {
    await updatePlanEvent(id, { startsAt, endsAt }, ownerId).catch((error) => console.warn('[voyage] heure non reprise', error));
  }
}
