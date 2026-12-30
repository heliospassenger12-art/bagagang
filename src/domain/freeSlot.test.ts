import { firstFreeSlot, TRAVEL_DAY_MINUTES } from './freeSlot';
import { slotInstant } from './places';
import type { PlanEvent } from './types';

const trip = { startDate: '2027-01-08', endDate: '2027-01-11', timezone: 'Europe/Rome' };

function at(day: string, hour: number, minute = 0): string {
  return slotInstant(day, hour * 60 + minute, trip.timezone);
}

function ev(id: string, type: PlanEvent['type'], startsAt: string, endsAt: string | null): Pick<PlanEvent, 'id' | 'type' | 'startsAt' | 'endsAt'> {
  return { id, type, startsAt, endsAt };
}

describe('créneau proposé par défaut', () => {
  it('sans rien au programme : 9 h le premier jour', () => {
    expect(firstFreeSlot({ trip, events: [] })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
  });

  it('jamais pendant le vol d’arrivée : une heure après l’atterrissage, arrondi à la demi-heure', () => {
    const flight = ev('vol', 'flight', at('2027-01-08', 7, 10), at('2027-01-08', 9, 15));
    expect(firstFreeSlot({ trip, events: [flight] })).toEqual({ day: '2027-01-08', minutes: 10 * 60 + 30 });
  });

  it('pas avant l’arrivée même si la matinée est libre (vol l’après-midi)', () => {
    const flight = ev('vol', 'flight', at('2027-01-08', 14), at('2027-01-08', 16));
    expect(firstFreeSlot({ trip, events: [flight] })).toEqual({ day: '2027-01-08', minutes: 17 * 60 });
  });

  it('arrivée tard le soir : le lendemain matin', () => {
    const flight = ev('vol', 'flight', at('2027-01-08', 19), at('2027-01-08', 21, 30));
    expect(firstFreeSlot({ trip, events: [flight] })).toEqual({ day: '2027-01-09', minutes: 9 * 60 });
  });

  it('évite les autres activités, mais pas l’hôtel', () => {
    const hotel = ev('hotel', 'lodging', at('2027-01-08', 15), at('2027-01-11', 11));
    const visit = ev('visite', 'activity', at('2027-01-08', 9), at('2027-01-08', 11));
    expect(firstFreeSlot({ trip, events: [hotel, visit], durationMin: 90 })).toEqual({ day: '2027-01-08', minutes: 11 * 60 });
  });

  it('jour imposé : le premier créneau libre de ce jour-là', () => {
    const visit = ev('visite', 'activity', at('2027-01-10', 9), null);
    expect(firstFreeSlot({ trip, events: [visit], day: '2027-01-10' })).toEqual({ day: '2027-01-10', minutes: 10 * 60 });
  });

  it('le vol retour ne repousse pas le début du séjour', () => {
    const back = ev('retour', 'flight', at('2027-01-11', 9), at('2027-01-11', 11));
    expect(firstFreeSlot({ trip, events: [back] })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
  });

  it('road trip : seulement les jours où l’on est sur place, l’après-midi du jour où l’on arrive', () => {
    const days = [{ day: '2027-01-10', from: TRAVEL_DAY_MINUTES }, { day: '2027-01-11' }];
    expect(firstFreeSlot({ trip, events: [], days })).toEqual({ day: '2027-01-10', minutes: 14 * 60 });
    const evening = ev('visite', 'activity', at('2027-01-10', 13), at('2027-01-10', 21, 30));
    expect(firstFreeSlot({ trip, events: [evening], days })).toEqual({ day: '2027-01-11', minutes: 9 * 60 });
    // Un jour demandé reste le jour demandé ; sans jour connu, tous se valent.
    expect(firstFreeSlot({ trip, events: [], days, day: '2027-01-09' })).toEqual({ day: '2027-01-09', minutes: 9 * 60 });
    expect(firstFreeSlot({ trip, events: [], days: [] })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
  });

  it('voyage sans jour : rien', () => {
    expect(firstFreeSlot({ trip: { ...trip, endDate: '2027-01-01' }, events: [] })).toBeNull();
  });
});
