/** Événements locaux : qui peut chercher, ce qui part, ce qui revient. Aucun vrai appel. */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import type { EventsRequest } from '@/domain/localEvents';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { clearLocalEventsCache, eventsSearchUrl, findLocalEvents, LocalEventsError, type EventsInvoker } from './localEvents';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const TRIP = 'trip-1';
const DAYS = ['2027-05-10', '2027-05-11'];
const POINT = { latitude: 41.902782, longitude: 12.496366 };

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false, phone: '+33600000000' };
}

function fakeInvoker(status: number | null, data: unknown = null) {
  const calls: EventsRequest[] = [];
  const invoke: EventsInvoker = async (body) => {
    calls.push(body);
    return { data, status };
  };
  return { invoke, calls };
}

async function expectProblem(promise: Promise<unknown>, problem: LocalEventsError['problem']) {
  await expect(promise).rejects.toMatchObject({ name: 'LocalEventsError', problem });
}

const ONE = {
  events: [{ id: 'a', title: 'Concert', day: DAYS[0], time: '21:00', venue: 'Auditorium', url: 'https://www.ticketmaster.it/a', category: 'music' }],
};

beforeEach(() => {
  clearLocalEventsCache();
  db.reset();
  syncState.reset();
  for (const id of ['me', 'lea']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea'], destination: 'Rome, Italie', startDate: DAYS[0] }));
  session.set({ currentUserId: 'me', deviceUserId: 'me' });
  syncState.set({ accountUserId: 'me' });
  syncState.addOnlineTrip(TRIP);
});

describe('événements locaux', () => {
  it('n’envoie que le point arrondi et les dates ; garde les événements vérifiés ; une seule fois', async () => {
    const { invoke, calls } = fakeInvoker(200, ONE);
    const events = await findLocalEvents(TRIP, POINT, DAYS, 'me', { invoke, configured: true });
    expect(events.map((event) => event.id)).toEqual(['a']);
    expect(calls).toEqual([{ tripId: TRIP, latitude: 41.9, longitude: 12.5, startDate: DAYS[0], endDate: DAYS[1] }]);
    expect(JSON.stringify(calls)).not.toMatch(/lea|me"|\+336|41\.9027/);
    await findLocalEvents(TRIP, POINT, DAYS, 'me', { invoke, configured: true });
    expect(calls).toHaveLength(1);
  });

  it('seulement connecté, voyage en ligne, en son nom', async () => {
    const { invoke, calls } = fakeInvoker(200, ONE);
    await expectProblem(findLocalEvents(TRIP, POINT, DAYS, 'me', { invoke, configured: false }), 'needs-account');
    session.set({ currentUserId: 'lea' });
    await expectProblem(findLocalEvents(TRIP, POINT, DAYS, 'lea', { invoke, configured: true }), 'needs-account');
    session.set({ currentUserId: 'me' });
    syncState.set({ onlineTripIds: [] });
    await expectProblem(findLocalEvents(TRIP, POINT, DAYS, 'me', { invoke, configured: true }), 'needs-account');
    expect(calls).toHaveLength(0);
  });

  it('limite du jour, pas de réseau, service pas réglé : une raison claire ; liste vide acceptée', async () => {
    await expectProblem(findLocalEvents(TRIP, POINT, DAYS, 'me', { invoke: fakeInvoker(429).invoke, configured: true }), 'limit');
    await expectProblem(findLocalEvents(TRIP, POINT, DAYS, 'me', { invoke: fakeInvoker(null).invoke, configured: true }), 'network');
    await expectProblem(findLocalEvents(TRIP, POINT, DAYS, 'me', { invoke: fakeInvoker(503).invoke, configured: true }), 'unavailable');
    await expect(findLocalEvents(TRIP, POINT, DAYS, 'me', { invoke: fakeInvoker(200, { events: [] }).invoke, configured: true })).resolves.toEqual([]);
  });

  it('recherche web neutre : ville et mois seulement', () => {
    expect(eventsSearchUrl('Rome, Italie', 'mai 2027')).toBe(
      'https://www.google.com/search?q=%C3%A9v%C3%A9nements%20concerts%20expositions%20Rome%2C%20Italie%20mai%202027',
    );
  });
});
