/**
 * « Donner mon avis » : anonyme, gardé sur le téléphone sans réseau, jamais envoyé deux fois.
 */
import { syncState, type FeedbackDraft } from '@/data/syncState';

import { flushFeedback, sendFeedback, setFeedbackSenderForTests } from './feedback';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

let online = true;
let received: FeedbackDraft[] = [];

beforeEach(() => {
  syncState.reset();
  online = true;
  received = [];
  setFeedbackSenderForTests(async (draft) => {
    if (!online) return 'retry';
    if (!received.some((item) => item.id === draft.id)) received.push(draft);
    return 'sent';
  });
});

afterAll(() => setFeedbackSenderForTests(null));

describe('avis des testeurs', () => {
  it('part tout de suite, sans aucune donnée personnelle', async () => {
    expect(await sendFeedback({ mood: 'good', message: '  Super appli  ' })).toBe('sent');
    expect(received).toHaveLength(1);
    expect(Object.keys(received[0]).sort()).toEqual(['appVersion', 'id', 'message', 'mood', 'platform']);
    expect(received[0]).toMatchObject({ mood: 'good', message: 'Super appli' });
    expect(syncState.get().pendingFeedback).toEqual([]);
  });

  it('refuse un message vide ou trop long', async () => {
    await expect(sendFeedback({ mood: null, message: '   ' })).rejects.toMatchObject({ code: 'invalid' });
    await expect(sendFeedback({ mood: null, message: 'x'.repeat(2001) })).rejects.toMatchObject({ code: 'invalid' });
    expect(received).toEqual([]);
  });

  it('sans réseau, attend sur le téléphone puis part une seule fois', async () => {
    online = false;
    expect(await sendFeedback({ mood: 'bad', message: 'Bug sur les dépenses' })).toBe('queued');
    expect(syncState.get().pendingFeedback).toHaveLength(1);
    await flushFeedback();
    expect(received).toEqual([]);
    online = true;
    await flushFeedback();
    await flushFeedback();
    expect(received.map((item) => item.message)).toEqual(['Bug sur les dépenses']);
    expect(syncState.get().pendingFeedback).toEqual([]);
  });
});
