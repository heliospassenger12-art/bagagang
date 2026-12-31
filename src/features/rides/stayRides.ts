/** Ce que la proposition de séjour et le programme savent des endroits : où l'on dort chaque jour, et les trajets d'un endroit au suivant. */
import { zonedDayOf } from '@/domain/dates';
import { TRAVEL_DAY_MINUTES, type SlotDay, type SlotEvent } from '@/domain/freeSlot';
import { endPointOf, haversineMeters, startPointOf, type GeoPoint } from '@/domain/itinerary';
import type { DraftDay, DraftSlot } from '@/domain/programDraft';
import type { RidePoint } from '@/domain/rides';
import { datedStops, parseRoute, stopOnDay } from '@/domain/roadTrip';
import { daysNear } from '@/domain/stayDays';
import type { ISODate, PlanEvent, Trip } from '@/domain/types';
import type { RideAnswer } from '@/services/rides';

import type { RidePlace, RideStep } from './RideLine';

/** Plus loin, ce n'est plus un trajet en ville (un vol, une autre étape). */
const MAX_KM = 60;
/** Plus près, c'est au même endroit. */
const MIN_M = 60;
/** Autour d'une étape où l'on ne fait que passer. */
const PASSING_M = 40_000;

/** Le logement où l'on se réveille ce jour-là, s'il est placé sur la carte. */
function lodgingOn(events: readonly SlotEvent[], day: ISODate, tz: string, waking: boolean): GeoPoint | null {
  const nights = events
    .filter((event) => event.type === 'lodging' && startPointOf(event))
    .map((event) => ({ event, from: zonedDayOf(event.startsAt, tz), to: event.endsAt ? zonedDayOf(event.endsAt, tz) : '9999-12-31' }))
    .sort((a, b) => b.from.localeCompare(a.from));
  const slept = nights.find(({ from, to }) => from < day && day <= to) ?? (waking ? undefined : nights.find(({ from, to }) => from <= day && day <= to));
  return slept ? startPointOf(slept.event) : null;
}

/** D'où partent et où reviennent les journées : le logement, sinon le centre de l'étape. */
export function stayBases(days: readonly ISODate[], trip: Pick<Trip, 'destination' | 'startDate' | 'timezone'>, events: readonly PlanEvent[], center: GeoPoint | null, pointOf: (name: string) => GeoPoint | null): Record<ISODate, GeoPoint | null> {
  const stops = datedStops(parseRoute(trip.destination), trip.startDate);
  return Object.fromEntries(
    days.map((day) => {
      const stop = stops.length > 0 ? stopOnDay(stops, day, days[days.length - 1]) : null;
      return [day, lodgingOn(events, day, trip.timezone, false) ?? (stops.length > 0 ? stop && pointOf(stop.name) : center)];
    }),
  );
}

/** Les jours où l'on est près d'un lieu : celui où l'on traverse sa ville sans y dormir, sinon ceux où l'on dort au plus près. */
export function daysNearPlace(point: GeoPoint, days: readonly ISODate[], trip: Pick<Trip, 'destination' | 'startDate' | 'timezone'>, events: readonly PlanEvent[], pointOf: (name: string) => GeoPoint | null): SlotDay[] {
  const byDay = stayBases(days, trip, events, null, pointOf);
  const bases = days.map((day) => byDay[day] ?? null);
  const nearest = Math.min(PASSING_M, ...bases.map((base) => (base ? haversineMeters(base, point) : Infinity)));
  const passing = datedStops(parseRoute(trip.destination), trip.startDate).find(({ name, nights, arrival }) => {
    const place = nights === 0 && arrival !== null && days.includes(arrival) ? pointOf(name) : null;
    return place !== null && haversineMeters(place, point) < nearest;
  });
  if (passing?.arrival) return [{ day: passing.arrival }];
  return daysNear(bases, point).map(({ day, arriving }) => ({ day: days[day] as ISODate, ...(arriving ? { from: TRAVEL_DAY_MINUTES } : null) }));
}

/** Où l'on arrive et d'où l'on repart, pour ce qui est déjà au programme (hors logement). */
export function plannedPoints(events: readonly SlotEvent[]): Record<string, { from: GeoPoint; to: GeoPoint }> {
  return Object.fromEntries(
    events.flatMap((event) => {
      const from = startPointOf(event) ?? endPointOf(event);
      return from && event.type !== 'lodging' ? [[event.id, { from, to: endPointOf(event) ?? from }]] : [];
    }),
  );
}

interface Stop {
  rowKey: string;
  at: string;
  from: RidePlace;
  to: RidePlace;
}

const slotPlace = (slot: DraftSlot): RidePlace | null => {
  const place = slot.kind === 'event' ? { name: slot.event.title, point: slot.event.point } : slot.wish && { name: slot.wish.title, point: slot.wish.point };
  return place?.point ? { name: place.name, point: place.point } : null;
};

type Leg = Omit<RideStep, 'answer'>;

/** Les trajets d'une journée, rangés par la ligne où l'on arrive. Une ligne sans lieu (repas libre) ne coupe pas la chaîne. */
export function dayLegs(day: DraftDay, options: { rowKey: (slot: DraftSlot) => string; kept: (slot: DraftSlot) => boolean; events: readonly (SlotEvent & { title: string })[]; timezone: string; homeName: string }): Map<string, Leg> {
  const byId = new Map(options.events.map((event) => [event.id, event]));
  const points = plannedPoints(options.events);
  const stops: Stop[] = [
    ...day.slots.flatMap((slot) => {
      const place = options.kept(slot) ? slotPlace(slot) : null;
      return place ? [{ rowKey: options.rowKey(slot), at: slot.startsAt, from: place, to: place }] : [];
    }),
    ...day.planned.flatMap((item) => {
      const place = points[item.id];
      const name = byId.get(item.id)?.title ?? '';
      return place ? [{ rowKey: `planned-${item.id}`, at: item.startsAt, from: { name, point: place.from }, to: { name, point: place.to } }] : [];
    }),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const home = lodgingOn(options.events, day.day, options.timezone, true);
  let before: RidePlace | null = home ? { name: options.homeName, point: { ...home, home: true } } : null;
  const legs = new Map<string, Leg>();
  for (const stop of stops) {
    if (before) {
      const meters = haversineMeters(before.point, stop.from.point);
      if (meters >= MIN_M && meters <= MAX_KM * 1000) legs.set(stop.rowKey, { key: `${day.day}-${stop.rowKey}`, from: before, to: stop.from });
    }
    before = stop.to;
  }
  return legs;
}

/** Tous les endroits dont il faut connaître les lignes, une fois chacun. */
export function legPoints(days: readonly ReadonlyMap<string, Leg>[]): RidePoint[] {
  const all = new Map<string, RidePoint>();
  for (const legs of days) for (const { from, to } of legs.values()) for (const { point } of [from, to]) all.set(`${point.latitude},${point.longitude},${point.home === true}`, point);
  return [...all.values()];
}

export const withAnswer = (leg: Leg, find: (from: RidePoint, to: RidePoint) => RideAnswer): RideStep => ({ ...leg, answer: find(leg.from.point, leg.to.point) });
