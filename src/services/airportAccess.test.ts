/**
 * « Aller à l'aéroport » : qui peut préparer le trajet d'un vol, et ce qui est ajouté au planning.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, PlanEvent, User } from '@/domain/types';

import { addAccessTripToPlanning, type AccessTripInput } from './airportAccess';
import { ServiceError } from './errors';
import { setTravelDefaults } from './profile';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteAllFiles: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({
  cancelAllReminders: jest.fn(async () => undefined),
  scheduleReminders: jest.fn(async () => []),
  cancelReminders: jest.fn(async () => undefined),
}));
jest.mock('./reminderSync', () => ({ syncRemindersForCurrentUser: jest.fn(async () => undefined) }));

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false };
}

function flight(id: string, overrides: Partial<PlanEvent> = {}): PlanEvent {
  return {
    id, createdAt: 'x', updatedAt: 'x', tripId: 'trip-1', type: 'flight', title: 'Vol MRS → FCO',
    startsAt: '2027-05-01T08:00:00.000Z', startTimezone: 'Europe/Paris', endsAt: null, endTimezone: null,
    location: 'Marseille', endLocation: 'Rome', reference: '', notes: '', reminders: [],
    ownerId: 'me', visibility: 'group', sharedWith: [], ...overrides,
  } as PlanEvent;
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

const input: AccessTripInput = {
  type: 'car', title: 'Route vers l’aéroport', leaveAt: '2027-05-01T04:45:00.000Z', arriveAt: '2027-05-01T06:00:00.000Z',
  from: { latitude: 43.1242, longitude: 5.928 }, fromLabel: 'Maison', airport: { latitude: 43.4393, longitude: 5.2214 },
  airportLabel: 'Marseille Provence', notes: 'Essence ≈ 18 €',
};

beforeEach(() => {
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true });
  for (const id of ['me', 'lea', 'intrus']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: 'trip-1', memberIds: ['me', 'lea'] }));
  db.insert('trips', makeTrip({ id: 'trip-2', memberIds: ['intrus'], createdBy: 'intrus' }));
  db.insert('planEvents', flight('vol-groupe'));
  db.insert('planEvents', flight('vol-prive-me', { visibility: 'private' }));
  db.insert('planEvents', flight('hotel', { type: 'lodging' }));
  db.insert('planEvents', flight('ferry', { type: 'boat', title: 'Ferry Toulon → Ajaccio', location: 'Port de Toulon' }));
});

describe('addAccessTripToPlanning', () => {
  it('prépare aussi le trajet jusqu’au port d’un bateau (privé, pour soi seul)', async () => {
    const created = await addAccessTripToPlanning('ferry', { ...input, title: 'Route vers le port', airportLabel: 'Port de Toulon' }, 'lea');
    expect(created).toMatchObject({ visibility: 'private', ownerId: 'lea', endLocation: 'Port de Toulon' });
    expect(Date.parse(created.endsAt ?? '')).toBeLessThanOrEqual(Date.parse('2027-05-01T08:00:00.000Z'));
  });

  it('ajoute un trajet PRIVÉ pour soi seul, de chez soi à l’aéroport', async () => {
    const created = await addAccessTripToPlanning('vol-groupe', input, 'lea');
    expect(created).toMatchObject({
      type: 'car', ownerId: 'lea', visibility: 'private', location: 'Maison', endLocation: 'Marseille Provence',
      latitude: 43.1242, endLatitude: 43.4393, startTimezone: 'Europe/Paris', notes: 'Essence ≈ 18 €',
    });
    expect(created.attendeeIds ?? [created.ownerId]).toEqual(['lea']);
  });

  it('jamais pour un vol que l’on ne voit pas', async () => {
    await expectError(addAccessTripToPlanning('vol-prive-me', input, 'lea'), 'forbidden');
    await expectError(addAccessTripToPlanning('vol-groupe', input, 'intrus'), 'forbidden');
    await expectError(addAccessTripToPlanning('inconnu', input, 'me'), 'not-found');
  });

  it('seulement un vol, arrivée avant le décollage', async () => {
    await expectError(addAccessTripToPlanning('hotel', input, 'me'), 'invalid');
    await expectError(addAccessTripToPlanning('vol-groupe', { ...input, arriveAt: '2027-05-01T08:30:00.000Z' }, 'me'), 'invalid');
    await expectError(addAccessTripToPlanning('vol-groupe', { ...input, leaveAt: '2027-05-01T06:30:00.000Z' }, 'me'), 'invalid');
    await expectError(addAccessTripToPlanning('vol-groupe', { ...input, from: { latitude: 120, longitude: 0 } }, 'me'), 'invalid');
  });
});

describe('setTravelDefaults (fiche privée)', () => {
  it('retient le départ et la voiture de la personne', async () => {
    await setTravelDefaults('me', { home: { label: ' Maison ', latitude: 43.124216, longitude: 5.92801 }, carConsumptionL100: 6.46, fuelPriceMinor: 179 }, 'me');
    expect(db.list('profiles')[0]).toMatchObject({ homeLabel: 'Maison', carConsumptionL100: 6.5, fuelPriceMinor: 179 });
    await setTravelDefaults('me', { home: null }, 'me');
    expect(db.list('profiles')[0]).toMatchObject({ homeLabel: null, homeLatitude: null, carConsumptionL100: 6.5 });
  });
  it('« Je connais le trajet » : réglage privé, réversible, réservé au titulaire', async () => {
    await setTravelDefaults('me', { airportAccessOff: true }, 'me');
    expect(db.list('profiles')[0]).toMatchObject({ userId: 'me', airportAccessOff: true });
    await setTravelDefaults('me', { airportAccessOff: false }, 'me');
    expect(db.list('profiles')[0]).toMatchObject({ airportAccessOff: false });
    await expectError(setTravelDefaults('lea', { airportAccessOff: true }, 'me'), 'forbidden');
  });
  it('jamais pour quelqu’un d’autre ; valeurs absurdes refusées', async () => {
    await expectError(setTravelDefaults('lea', { carConsumptionL100: 6 }, 'me'), 'forbidden');
    await expectError(setTravelDefaults('me', { carConsumptionL100: 0 }, 'me'), 'invalid');
    await expectError(setTravelDefaults('me', { fuelPriceMinor: 1.5 }, 'me'), 'invalid');
    await expectError(setTravelDefaults('me', { home: { label: 'x', latitude: 95, longitude: 0 } }, 'me'), 'invalid');
  });
});
