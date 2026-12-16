/** Coup de main de l'IA : qui peut demander, ce qui part, ce qui revient. Aucun vrai appel. */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import type { AiHintsRequest } from '@/domain/aiHints';
import type { DraftWish } from '@/domain/programDraft';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { AiHelpError, askWishHints, canUseAi, clearAiHelpCache, type AiInvoker } from './aiHelp';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const TRIP = 'trip-1';

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false, phone: '+33600000000' };
}

function wish(key: string, extra: Partial<DraftWish> = {}): DraftWish {
  return { key, title: key.replace(/^idea:/, ''), votes: 1, outdoor: null, durationMin: null, point: null, ...extra };
}

function fakeInvoker(status: number | null, data: unknown = null) {
  const calls: AiHintsRequest[] = [];
  const invoke: AiInvoker = async (body) => {
    calls.push(body);
    return { data, status };
  };
  return { invoke, calls };
}

async function expectProblem(promise: Promise<unknown>, problem: AiHelpError['problem']) {
  await expect(promise).rejects.toMatchObject({ name: 'AiHelpError', problem });
}

beforeEach(() => {
  clearAiHelpCache();
  db.reset();
  syncState.reset();
  for (const id of ['me', 'lea']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea'], destination: 'Rome, Italie', startDate: '2027-05-10' }));
  session.set({ currentUserId: 'me', deviceUserId: 'me' });
  syncState.set({ accountUserId: 'me' });
  syncState.addOnlineTrip(TRIP);
});

describe('coup de main de l’IA', () => {
  it('n’envoie que la destination, le mois et les titres ; garde ce qui revient de sûr', async () => {
    const { invoke, calls } = fakeInvoker(200, {
      wishes: [
        { key: 'idea:concert', durationMin: 120, moment: 'evening', outdoor: false },
        { key: 'idea:inventee', durationMin: 60, moment: 'morning', outdoor: true },
      ],
    });
    const hints = await askWishHints(TRIP, [wish('idea:concert', { point: { latitude: 41.9, longitude: 12.5 } })], 'me', { invoke, configured: true });
    expect(hints).toEqual([{ key: 'idea:concert', durationMin: 120, moment: 'evening', outdoor: false }]);
    expect(calls).toEqual([{ tripId: TRIP, destination: 'Rome, Italie', month: 5, wishes: [{ key: 'idea:concert', title: 'concert' }] }]);
    // Ni prénom, ni numéro, ni position dans ce qui part.
    const sent = JSON.stringify(calls);
    expect(sent).not.toMatch(/lea|\+336|41\.9/);
  });

  it('mêmes envies : la réponse gardée sert, sans nouvel appel', async () => {
    const { invoke, calls } = fakeInvoker(200, { wishes: [{ key: 'idea:a', durationMin: 60, moment: 'any', outdoor: null }] });
    await askWishHints(TRIP, [wish('idea:a')], 'me', { invoke, configured: true });
    await askWishHints(TRIP, [wish('idea:a')], 'me', { invoke, configured: true });
    expect(calls).toHaveLength(1);
  });

  it('seulement connecté, voyage en ligne, en son nom', async () => {
    const { invoke, calls } = fakeInvoker(200, { wishes: [] });
    await expectProblem(askWishHints(TRIP, [wish('idea:a')], 'me', { invoke, configured: false }), 'needs-account');
    session.set({ currentUserId: 'lea' });
    await expectProblem(askWishHints(TRIP, [wish('idea:a')], 'lea', { invoke, configured: true }), 'needs-account');
    session.set({ currentUserId: 'me' });
    syncState.set({ onlineTripIds: [] });
    expect(canUseAi(TRIP, 'me', true)).toBe(false);
    await expectProblem(askWishHints(TRIP, [wish('idea:a')], 'me', { invoke, configured: true }), 'needs-account');
    expect(calls).toHaveLength(0);
  });

  it('limite du jour, pas de réseau, service pas réglé ou réponse vide : une raison claire', async () => {
    await expectProblem(askWishHints(TRIP, [wish('idea:a')], 'me', { invoke: fakeInvoker(429).invoke, configured: true }), 'limit');
    await expectProblem(askWishHints(TRIP, [wish('idea:a')], 'me', { invoke: fakeInvoker(null).invoke, configured: true }), 'network');
    await expectProblem(askWishHints(TRIP, [wish('idea:a')], 'me', { invoke: fakeInvoker(503).invoke, configured: true }), 'unavailable');
    await expectProblem(askWishHints(TRIP, [wish('idea:a')], 'me', { invoke: fakeInvoker(200, { wishes: [] }).invoke, configured: true }), 'unavailable');
  });
});
