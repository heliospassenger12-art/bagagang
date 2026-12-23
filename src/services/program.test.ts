/** Brouillon de programme → planning : seulement à la validation, par le service du planning. */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { ServiceError } from './errors';
import { addDraftToPlanning } from './program';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const TRIP = 'trip-1';
const GROUP = { visibility: 'group' as const, sharedWith: [] };

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

beforeEach(() => {
  db.reset();
  for (const id of ['me', 'lea', 'stranger']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea'], timezone: 'Europe/Rome' }));
  session.set({ currentUserId: 'me', deviceUserId: 'me' });
});

describe('ajouter le brouillon au planning', () => {
  it('crée une activité par créneau validé, partagée comme choisi, avec le point du lieu', async () => {
    const events = await addDraftToPlanning(
      TRIP,
      [
        { title: 'Colisée', startsAt: '2027-05-10T07:30:00.000Z', endsAt: '2027-05-10T10:00:00.000Z', point: { latitude: 41.8902, longitude: 12.4922 } },
        { title: 'Déjeuner', startsAt: '2027-05-10T10:30:00.000Z', endsAt: '2027-05-10T12:00:00.000Z' },
      ],
      GROUP,
      'me',
    );
    expect(events.map((event) => [event.title, event.type, event.visibility, event.ownerId, event.latitude ?? null])).toEqual([
      ['Colisée', 'activity', 'group', 'me', 41.8902],
      ['Déjeuner', 'activity', 'group', 'me', null],
    ]);
    expect(db.list('planEvents')).toHaveLength(2);
  });

  it('un repas « à choisir » (sans lieu) entre au planning SANS rappel ; une vraie activité garde les siens', async () => {
    const [meal, visit] = await addDraftToPlanning(
      TRIP,
      [
        { title: 'Essai déjeuner', startsAt: '2027-05-10T10:30:00.000Z', endsAt: '2027-05-10T12:00:00.000Z', noReminder: true },
        { title: 'Essai visite', startsAt: '2027-05-10T13:00:00.000Z', endsAt: '2027-05-10T15:00:00.000Z' },
      ],
      GROUP,
      'me',
    );
    expect(meal.reminders).toEqual([]);
    expect(visit.reminders.length).toBeGreaterThan(0);
  });

  it('refuse un non-participant, une liste vide, et un créneau qui finit avant de commencer', async () => {
    const item = { title: 'Kayak', startsAt: '2027-05-10T07:30:00.000Z', endsAt: '2027-05-10T09:30:00.000Z' };
    await expectError(addDraftToPlanning(TRIP, [item], GROUP, 'stranger'), 'forbidden');
    await expectError(addDraftToPlanning(TRIP, [], GROUP, 'me'), 'invalid');
    await expectError(addDraftToPlanning(TRIP, [{ ...item, endsAt: '2027-05-10T06:00:00.000Z' }], GROUP, 'me'), 'invalid');
  });
});
