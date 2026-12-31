/**
 * Quand chacun voyage : de quoi ne rien proposer pendant un trajet, ni avant que le gang soit là.
 *
 * Mes transports viennent du programme, de mes billets et de ce que j'ai dit au gang (« Mon trajet ») ; ceux des autres, seulement de
 * ce que je vois déjà (leur étape partagée, le trajet qu'ils montrent). Les heures DITES au gang passent avant celles du programme :
 * ce sont les plus fraîches. Rien n'est montré de plus : le train d'un autre ne fait que décaler les visites. Fichier PUR.
 */
import type { SlotEvent } from './freeSlot';
import { isTransport } from './itinerary';
import { journeyTimes, journeyTitle, VEHICLE_OF_EVENT, type Journey, type JourneyVehicle } from './journey';
import { myTransports } from './myTransports';
import type { SharedJourney } from './onTheWay';
import { canView } from './permissions';
import type { GangLeg } from './programDraft';
import { attendeesOf } from './subgroups';
import type { ChatMessage, ID, PlanEvent, PlanEventType, Subgroup, Ticket, Trip } from './types';

const EVENT_OF_VEHICLE = Object.fromEntries(Object.entries(VEHICLE_OF_EVENT).map(([type, vehicle]) => [vehicle, type])) as Record<JourneyVehicle, PlanEventType>;

/** Un trajet dit au gang, comme une étape. Une arrivée estimée ne se montre pas : elle reste à calculer. */
function legOf(id: ID, journey: Journey): SlotEvent {
  const { start, end } = journeyTimes(journey);
  const { vehicle, from, to } = journey;
  const guessed = journey.estimated && !journey.arrivedAt;
  return {
    id,
    type: EVENT_OF_VEHICLE[vehicle],
    startsAt: new Date(start).toISOString(),
    endsAt: guessed ? null : new Date(end).toISOString(),
    latitude: from.latitude,
    longitude: from.longitude,
    endLatitude: to.latitude,
    endLongitude: to.longitude,
  };
}

export interface MyTimeInput {
  events: readonly PlanEvent[];
  tickets: readonly Ticket[];
  messages: readonly ChatMessage[];
  trip: Trip;
  me: ID;
  subgroups: readonly Subgroup[];
}

/** Une chose qui prend mon temps. `page` : elle n'est pas au programme, on la retrouve dans mes billets ou sur « Qui est en route ? ». */
export interface MyTime extends SlotEvent {
  title: string;
  page?: 'ticket' | 'journey';
}

/** Ce qui prend MON temps : là où je vais, et tous mes transports, même un billet pas encore au programme ou un trajet dit sans billet. */
export function myTime(input: MyTimeInput): MyTime[] {
  const { events, trip, me, subgroups } = input;
  return [
    ...events.filter((event) => !isTransport(event.type) && canView(event, me, trip) && attendeesOf(event, trip, subgroups).includes(me)),
    // `now: 0` : un train déjà pris compte encore, il dit quand on est arrivé.
    ...myTransports({ ...input, now: 0 }).flatMap(({ id, eventId, ticketId, source, shown }): MyTime[] => {
      const journey = shown?.attachment.journey;
      const leg = journey ? legOf(id, journey) : source && { ...source, id, endsAt: source.endsAt ?? null };
      const page = eventId ? undefined : ticketId ? 'ticket' : 'journey';
      return leg ? [{ ...leg, title: source?.title ?? (journey ? journeyTitle(journey) : ''), ...(page ? { page } : {}) }] : [];
    }),
  ];
}

/** Les trajets des autres : leurs étapes de transport que je vois, corrigées par ce qu'ils ont dit, puis les trajets dits sans étape. */
export function othersLegs(events: readonly PlanEvent[], journeys: readonly SharedJourney[], { trip, me, subgroups }: Pick<MyTimeInput, 'trip' | 'me' | 'subgroups'>): GangLeg[] {
  const told = journeys.filter(({ userId }) => userId !== me);
  const used = new Set<ID>();
  const planned = events
    .filter((event) => isTransport(event.type) && canView(event, me, trip))
    .flatMap((event) =>
      attendeesOf(event, trip, subgroups)
        .filter((who) => who !== me)
        .map((who): GangLeg => {
          const said = told.find(({ userId, attachment }) => userId === who && (attachment.refId === event.id || attachment.refId === event.ticketId));
          if (said) used.add(said.id);
          return { ...(said ? legOf(event.id, said.journey) : event), who };
        }),
    );
  return [...planned, ...told.filter(({ id }) => !used.has(id)).map(({ id, userId, journey }): GangLeg => ({ ...legOf(id, journey), who: userId }))];
}
