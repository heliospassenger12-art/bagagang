import { db } from '@/data/db';
import { makeTrip } from '@/domain/testing';

import { everyoneOf, namePeople } from './accountPeople';
import { createExpense } from './expenses';
import { createPlanEvent } from './planning';
import { programShift, shiftProgram } from './shiftProgram';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const spend = (title: string) => createExpense('t', { title, amountMinor: 30000, currency: 'EUR', paidBy: 'me', splitMode: 'equal', shares: [{ userId: 'me', amountMinor: 30000, weight: 1 }], category: 'lodging', date: '2030-03-01' }, 'me');
const step = (title: string, more = {}) =>
  createPlanEvent('t', { type: 'activity', title, startsAt: '2030-03-10T09:00:00.000Z', startTimezone: 'Europe/Rome', endsAt: '2030-03-10T11:00:00.000Z', endTimezone: 'Europe/Rome', ...more } as Parameters<typeof createPlanEvent>[1], 'me');

beforeEach(() => {
  db.reset();
  db.insert('trips', makeTrip({ id: 't', createdBy: 'me', memberIds: ['me'], startDate: '2030-03-10', endDate: '2030-03-14' }));
});

it('les prénoms donnés entrent dans les comptes, et la dépense notée seul se partage', async () => {
  const hotel = await spend('Hôtel');
  const { added, shared } = await namePeople('t', ['Léa', 'Malik'], 'me');
  expect([added.length, shared]).toEqual([2, 1]);
  expect(db.get('expenses', hotel.id)!.shares.map((one) => [one.userId, one.amountMinor])).toEqual(everyoneOf(db.get('trips', 't')!).map((id) => [id, 10000]));
  // Une quatrième personne plus tard ne change plus ce qui est déjà partagé.
  expect((await namePeople('t', ['Zoé'], 'me')).shared).toBe(0);
  expect(db.get('expenses', hotel.id)!.shares).toHaveLength(3);
});

it('un départ changé décale le programme, jamais une réservation', async () => {
  const visit = await step('Colisée');
  const train = await step('Train', { type: 'train', reference: 'QX7R2M' });
  const shift = programShift({ id: 't', startDate: '2030-03-10' }, '2030-03-20', 'me')!;
  expect(shift).toEqual({ days: 10, steps: [visit.id], booked: 1 });
  expect(await shiftProgram(shift, 'me')).toBe(1);
  expect(db.get('planEvents', visit.id)).toMatchObject({ startsAt: '2030-03-20T09:00:00.000Z', endsAt: '2030-03-20T11:00:00.000Z' });
  expect(db.get('planEvents', train.id)!.startsAt).toBe('2030-03-10T09:00:00.000Z');
  expect(programShift({ id: 't', startDate: '2030-03-10' }, '2030-03-10', 'me')).toBeNull();
});
