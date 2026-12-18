/** Signaler un message et bloquer un participant : qui peut, ce qui part, ce qui reste sur le téléphone. */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState, type ReportDraft } from '@/data/syncState';
import { makeMessage, makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { blockedBy, blockUser, canReportInTrip, flushReports, reportMessage, setReportSenderForTests, unblockUser } from './moderation';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const TRIP = 'trip-1';

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false };
}

let online = true;
let received: ReportDraft[] = [];

beforeEach(() => {
  db.reset();
  syncState.reset();
  session.set({ currentUserId: 'me', deviceUserId: 'me', blockedByUser: {} });
  for (const id of ['me', 'lea', 'tom']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea'] }));
  db.insert('messages', makeMessage({ id: 'm-lea', tripId: TRIP, senderId: 'lea', text: 'Bonjour' }));
  db.insert('messages', makeMessage({ id: 'm-me', tripId: TRIP, senderId: 'me', text: 'Salut' }));
  syncState.set({ accountUserId: 'me' });
  syncState.addOnlineTrip(TRIP);
  online = true;
  received = [];
  setReportSenderForTests(async (draft) => {
    if (!online) return 'retry';
    received.push(draft);
    return 'sent';
  });
});

afterAll(() => setReportSenderForTests(null));

describe('signaler un message', () => {
  it('part avec seulement le message et la raison', async () => {
    expect(await reportMessage('m-lea', 'me', 'abuse')).toBe('sent');
    expect(received).toEqual([{ messageId: 'm-lea', reason: 'abuse' }]);
    expect(syncState.get().pendingReports).toEqual([]);
  });

  it('refuse son propre message, une raison inconnue, un message inconnu', async () => {
    await expect(reportMessage('m-me', 'me', 'spam')).rejects.toMatchObject({ code: 'invalid' });
    await expect(reportMessage('m-lea', 'me', 'nope' as never)).rejects.toMatchObject({ code: 'invalid' });
    await expect(reportMessage('inconnu', 'me', 'spam')).rejects.toMatchObject({ code: 'not-found' });
    expect(received).toEqual([]);
  });

  it('refuse qui n’est pas du voyage', async () => {
    await expect(reportMessage('m-lea', 'tom', 'spam')).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('seulement en son nom, sur un voyage en ligne', async () => {
    // « Je suis… » Léa : on n'agit pas en ligne au nom d'un autre.
    expect(canReportInTrip(TRIP, 'lea')).toBe(false);
    await expect(reportMessage('m-me', 'lea', 'spam')).rejects.toMatchObject({ code: 'forbidden' });
    syncState.removeOnlineTrip(TRIP);
    expect(canReportInTrip(TRIP, 'me')).toBe(false);
    await expect(reportMessage('m-lea', 'me', 'spam')).rejects.toMatchObject({ code: 'forbidden' });
    expect(received).toEqual([]);
  });

  it('sans réseau, attend puis part une seule fois (même signalé deux fois)', async () => {
    online = false;
    expect(await reportMessage('m-lea', 'me', 'spam')).toBe('queued');
    expect(await reportMessage('m-lea', 'me', 'spam')).toBe('queued');
    expect(syncState.get().pendingReports).toHaveLength(1);
    online = true;
    await flushReports();
    await flushReports();
    expect(received).toEqual([{ messageId: 'm-lea', reason: 'spam' }]);
  });
});

describe('bloquer un participant', () => {
  it('reste sur le téléphone, par personne, et se défait', async () => {
    await blockUser('me', 'lea');
    await blockUser('me', 'lea');
    expect(blockedBy('me')).toEqual(['lea']);
    expect(blockedBy('lea')).toEqual([]);
    expect(received).toEqual([]);
    await unblockUser('me', 'lea');
    expect(blockedBy('me')).toEqual([]);
  });

  it('on ne se bloque pas soi-même', async () => {
    await expect(blockUser('me', 'me')).rejects.toMatchObject({ code: 'invalid' });
  });
});
