import { todayPlan } from './todayPlan';
import type { PlanEvent } from './types';

const trip = { memberIds: ['lea', 'max'] };
const at = (time: string) => Date.parse(`2027-01-16T${time}:00+01:00`);
const event = (id: string, start: string, end: string | null, patch: Partial<PlanEvent> = {}): PlanEvent =>
  ({
    id,
    tripId: 't',
    ownerId: 'lea',
    visibility: 'group',
    sharedWith: [],
    type: 'activity',
    title: id,
    startsAt: new Date(start).toISOString(),
    endsAt: end ? new Date(end).toISOString() : null,
    startTimezone: 'Europe/Paris',
    endTimezone: 'Europe/Paris',
    ...patch,
  }) as PlanEvent;

const museum = event('musee', '2027-01-16T09:30:00+01:00', '2027-01-16T11:30:00+01:00');
const square = event('place', '2027-01-16T14:00:00+01:00', '2027-01-16T16:00:00+01:00');
const market = event('halles', '2027-01-17T10:00:00+01:00', '2027-01-17T12:00:00+01:00');
const home = event('maison', '2027-01-15T16:00:00+01:00', '2027-01-18T11:00:00+01:00', { type: 'lodging' });
const all = [market, home, square, museum];
const plan = (time: string, events = all, user = 'lea') => {
  const { now, next, nextIsTomorrow } = todayPlan(events, user, trip, [], at(time));
  return [now?.id ?? null, next?.id ?? null, nextIsTomorrow];
};

describe('maintenant et ensuite', () => {
  it('suit la journée, sans jamais citer le logement', () => {
    expect(plan('08:00')).toEqual([null, 'musee', false]);
    expect(plan('10:20')).toEqual(['musee', 'place', false]);
    expect(plan('11:30')).toEqual([null, 'place', false]);
    expect(plan('18:00')).toEqual([null, 'halles', true]);
  });

  it('se tait au-delà de demain, et ne dit pas « en cours » sans heure de fin', () => {
    const later = event('tard', '2027-01-19T10:00:00+01:00', null);
    expect(plan('18:00', [later])).toEqual([null, null, false]);
    expect(plan('10:20', [event('cafe', '2027-01-16T10:00:00+01:00', null)])).toEqual([null, null, false]);
  });

  it('dit à part ce qui est prévu aujourd’hui sans heure, et ne le fait pas commencer à minuit', () => {
    const train = event('train', '2027-01-16T00:00:00+01:00', null, { type: 'train', reminders: [] });
    const today = todayPlan([train, square], 'lea', trip, [], at('08:00'));
    expect([today.now, today.someTime?.id, today.next?.id]).toEqual([null, 'train', 'place']);
    // Avant minuit, il est « demain ».
    const eve = todayPlan([train], 'lea', trip, [], Date.parse('2027-01-15T20:00:00+01:00'));
    expect([eve.someTime, eve.next?.id, eve.nextIsTomorrow]).toEqual([null, 'train', true]);
  });

  it('ne montre pas aux autres ce qui est privé ou ce où ils ne vont pas', () => {
    expect(plan('10:20', [{ ...museum, visibility: 'private' }], 'max')).toEqual([null, null, false]);
    expect(plan('10:20', [{ ...museum, attendeeMode: 'people', attendeeIds: ['lea'] }], 'max')).toEqual([null, null, false]);
  });
});
