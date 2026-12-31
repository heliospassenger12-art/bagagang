import { useMemo, useState } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { myTime, othersLegs, type MyTime } from '@/domain/gangLegs';
import { journeyIn, sharedJourneys } from '@/domain/onTheWay';
import type { GangLeg } from '@/domain/programDraft';
import type { ID } from '@/domain/types';
import { journeyPath } from '@/features/journey/journeyDisplay';

import { planEventPath, ticketPath } from './planDisplay';
import { useSubgroups } from './subgroupDisplay';

type Whose = Pick<TripContext, 'tripId' | 'trip' | 'me'>;

const useTold = (tripId: ID) => useRows('messages', (message) => message.tripId === tripId && journeyIn(message) !== null, [tripId]);

/** Ce qui prend mon temps dans ce voyage : là où je vais, et tous mes transports (programme, billets, trajets dits au gang). */
export function useMyTime({ tripId, trip, me }: Whose): MyTime[] {
  const events = useRows('planEvents', (event) => event.tripId === tripId, [tripId]);
  const tickets = useRows('tickets', (ticket) => ticket.tripId === tripId && ticket.ownerId === me.id, [tripId, me.id]);
  const messages = useTold(tripId);
  const subgroups = useSubgroups(tripId);
  return useMemo(() => myTime({ events, tickets, messages, trip, me: me.id, subgroups }), [events, tickets, messages, trip, me.id, subgroups]);
}

/** Les trajets des autres, parmi ceux que je vois déjà : de quoi attendre le gang avant de visiter. */
export function useOthersLegs({ tripId, trip, me }: Whose): GangLeg[] {
  const events = useRows('planEvents', (event) => event.tripId === tripId, [tripId]);
  const messages = useTold(tripId);
  const subgroups = useSubgroups(tripId);
  const blocked = useSession((state) => state.blockedByUser[me.id]);
  const [now] = useState(() => Date.now());
  return useMemo(() => othersLegs(events, sharedJourneys(messages, { trip, me: me.id, blocked, now }), { trip, me: me.id, subgroups }), [events, messages, trip, me.id, blocked, now, subgroups]);
}

/** Où retrouver une chose qui prend mon temps : sa fiche au programme, mon billet, ou le trajet dit au gang. */
export function myTimePath(tripId: ID, { id, page }: Pick<MyTime, 'id' | 'page'>): string {
  if (page === 'ticket') return ticketPath(tripId, id);
  return page === 'journey' ? journeyPath(tripId, id) : planEventPath(tripId, id);
}
