import { formatDateTime, formatDayShort, formatTime, zonedDayOf } from '@/domain/dates';
import { journeyPhase, journeyTimes, type Journey, type JourneyVehicle } from '@/domain/journey';
import type { SharedJourney } from '@/domain/onTheWay';
import type { ID, User } from '@/domain/types';
import { durationLabel } from '@/features/airport/airportModel';
import { t, tn } from '@/i18n';
import type { IconName } from '@/ui';

/** Les mots et les icônes des trajets montrés au gang. */

export const VEHICLE_ICONS: Record<JourneyVehicle, IconName> = { plane: 'airplane', train: 'train', coach: 'bus', car: 'car-sport', boat: 'boat' };

const MINUTE = 60_000;

/** « 1 h 10 », « 42 min », « moins d'une minute ». */
export function timeLeft(ms: number): string {
  return ms < MINUTE ? t('journey.moments') : durationLabel(Math.ceil(ms / MINUTE));
}

/** « Léa », « Léa et vous », « Léa et 2 autres » : les autres d'abord, moi à la fin. */
export function rideNames(people: readonly Pick<SharedJourney, 'userId'>[], usersById: Record<ID, User>, me: ID): string {
  const others = people.filter(({ userId }) => userId !== me).map(({ userId }) => usersById[userId]?.name ?? '?');
  const mine = others.length < people.length;
  if (others.length === 0) return t('journey.you');
  if (people.length === 1) return others[0];
  if (people.length === 2) return t('journey.names.two', { first: others[0], last: mine ? t('journey.you').toLowerCase() : others[1] });
  return tn('journey.names.others', people.length - 1, { first: others[0] });
}

/** Où en est ce trajet, en une phrase. */
export function rideStatus(journey: Journey, now: number): string {
  const { start, end } = journeyTimes(journey);
  switch (journeyPhase(journey, now)) {
    case 'planned':
      return t('journey.status.planned', { date: formatDateTime(new Date(start).toISOString(), journey.from.timezone) });
    case 'soon':
      return t('journey.status.soon', { time: timeLeft(start - now) });
    case 'moving': {
      const time = timeLeft(end - now);
      return t('journey.status.moving', { time: journey.estimated ? t('journey.about', { time }) : time });
    }
    case 'arrived':
      return t('journey.status.arrived');
    default:
      return t('journey.status.due');
  }
}

/** Les deux heures à écrire, chacune à l'heure de sa ville, et le retard à l'arrivée. */
export function rideTimes(journey: Journey): { departure: string; arrival: string; late: string | null } {
  const { start, end } = journeyTimes(journey);
  const time = (ms: number, zone: string) => formatTime(new Date(ms).toISOString(), zone);
  const arrival = time(end, journey.to.timezone);
  // Une fois à bon port, l'heure est la vraie, et le retard n'intéresse plus personne.
  const late = journey.delay && !journey.arrivedAt ? Math.max(journey.delay.arrival, journey.delay.departure) : 0;
  return {
    departure: time(start, journey.from.timezone),
    arrival: journey.estimated && !journey.arrivedAt ? t('journey.about', { time: arrival }) : arrival,
    late: late > 0 ? t('journey.late', { time: durationLabel(late) }) : null,
  };
}

/** « 15:06 → 16:56 » : assez court pour tenir partout. */
export function rideHours(journey: Journey): string {
  const { departure, arrival } = rideTimes(journey);
  return `${departure} → ${arrival}`;
}

/** Dans la liste du gang, les heures d'abord : « 15:06 → 16:56 · ven. 15 janv. », puis « 15:06 → 16:56 · arrive dans 42 min ». */
export function rideWhen(journey: Journey, now: number): string {
  const status = rideStatus(journey, now);
  const start = new Date(journeyTimes(journey).start).toISOString();
  const rest = journeyPhase(journey, now) === 'planned' ? formatDayShort(zonedDayOf(start, journey.from.timezone)) : status.charAt(0).toLowerCase() + status.slice(1);
  return `${rideHours(journey)} · ${rest}`;
}

export const rideTitle = ({ from, to }: Pick<Journey, 'from' | 'to'>): string => `${from.name} → ${to.name}`;

/** Lu par VoiceOver : qui, comment, d'où, où et quand. */
export function rideLabel(names: string, journey: Journey, now: number): string {
  return t('journey.rideA11y', { names, vehicle: t(`journey.vehicle.${journey.vehicle}`).toLowerCase(), from: journey.from.name, to: journey.to.name, status: rideStatus(journey, now) });
}

export const journeyPath = (tripId: ID, rideId?: ID): string => `/trip/${tripId}/journey${rideId ? `?ride=${rideId}` : ''}`;

/** Où l'on règle ce que le gang verra. */
export function journeySharePath(tripId: ID, from: { eventId?: ID | null; ticketId?: ID | null; messageId?: ID | null }): string {
  const { eventId, ticketId, messageId } = from;
  const query = messageId ? `edit=${messageId}` : eventId ? `event=${eventId}` : ticketId ? `ticket=${ticketId}` : 'car=1';
  return `/trip/${tripId}/journey/share?${query}`;
}
