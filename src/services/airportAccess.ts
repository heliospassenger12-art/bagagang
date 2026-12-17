/**
 * « Aller à l'aéroport » / « Aller au port » : ajoute au planning le trajet jusqu'à l'aéroport d'un vol
 * ou jusqu'au port d'un bateau.
 *
 * Règles (décrites par airportAccess.test.ts) :
 * - on ne prépare le trajet que d'un vol que l'on VOIT (`forbidden` sinon) ;
 * - le trajet créé est PRIVÉ et ne concerne que la personne qui agit (chacun vient de chez lui) ;
 * - il finit à l'aéroport, au plus tard au décollage, et porte les deux points GPS (départ, aéroport).
 * Les textes (titre, lieux, notes avec les estimations) sont fournis par l'écran.
 */
import { db } from '@/data/db';
import { isValidLatitude, isValidLongitude, type GeoPoint } from '@/domain/itinerary';
import { PRIVATE } from '@/domain/permissions';
import type { ID, ISODateTime, PlanEvent, PlanEventType } from '@/domain/types';

import { ServiceError } from './errors';
import { requireCanView } from './guards';
import { createPlanEvent } from './planning';

export interface AccessTripInput {
  /** Voiture, taxi, « on me dépose » : `car` ; transports en commun : `bus`. */
  type: Extract<PlanEventType, 'car' | 'bus'>;
  title: string;
  leaveAt: ISODateTime;
  arriveAt: ISODateTime;
  from: GeoPoint;
  fromLabel: string;
  airport: GeoPoint;
  airportLabel: string;
  notes: string;
}

export async function addAccessTripToPlanning(flightId: ID, input: AccessTripInput, actorId: ID): Promise<PlanEvent> {
  const flight = db.get('planEvents', flightId);
  if (!flight) throw new ServiceError('not-found', `planEvents/${flightId}`);
  requireCanView(flight, actorId);
  // Un vol (aéroport) ou un bateau (port).
  if (flight.type !== 'flight' && flight.type !== 'boat') throw new ServiceError('invalid', 'not a flight or boat');
  const leave = Date.parse(input.leaveAt);
  const arrive = Date.parse(input.arriveAt);
  if (!Number.isFinite(leave) || !Number.isFinite(arrive) || arrive < leave || arrive > Date.parse(flight.startsAt)) {
    throw new ServiceError('invalid', 'access times');
  }
  for (const point of [input.from, input.airport]) {
    if (!isValidLatitude(point.latitude) || !isValidLongitude(point.longitude)) throw new ServiceError('invalid', 'point');
  }
  return createPlanEvent(
    flight.tripId,
    {
      type: input.type,
      title: input.title,
      startsAt: new Date(leave).toISOString(),
      startTimezone: flight.startTimezone,
      endsAt: new Date(arrive).toISOString(),
      endTimezone: flight.startTimezone,
      location: input.fromLabel,
      endLocation: input.airportLabel,
      notes: input.notes,
      latitude: input.from.latitude,
      longitude: input.from.longitude,
      endLatitude: input.airport.latitude,
      endLongitude: input.airport.longitude,
      share: PRIVATE,
      attendance: { mode: 'people', userIds: [actorId] },
    },
    actorId,
  );
}
