/** « Assistance demandée » : reste sur le téléphone, une coche par personne, seulement pour un billet que l'on voit. */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { Ticket } from '@/domain/types';

import { assistanceAsked, setAssistanceAsked } from './assistance';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const ticket: Ticket = {
  id: 'vol', createdAt: 'x', updatedAt: 'x', tripId: 'v', type: 'flight', title: 'Vol', file: null, fileKind: null, fileName: '', barcode: null, startsAt: null, timezone: 'UTC',
  location: '', reference: '', seat: '', passengerName: '', notes: '', planEventId: null, ownerId: 'lea', visibility: 'private', sharedWith: [],
};

beforeEach(() => {
  db.reset();
  session.set({ assistanceAskedByKey: {} });
  db.insert('trips', makeTrip({ id: 'v', memberIds: ['lea', 'malik'] }));
  db.insert('tickets', ticket);
});

it('se coche et se décoche, sans toucher au billet', async () => {
  await setAssistanceAsked('vol', true, 'lea');
  expect(assistanceAsked(session.get(), ticket, 'lea')).toBe(true);
  expect(assistanceAsked(session.get(), ticket, 'malik')).toBe(false);
  expect(db.get('tickets', 'vol')).toEqual(ticket);
  await setAssistanceAsked('vol', false, 'lea');
  expect(assistanceAsked(session.get(), ticket, 'lea')).toBe(false);
});

it('refusé pour un billet privé d’une autre personne', async () => {
  await expect(setAssistanceAsked('vol', true, 'malik')).rejects.toMatchObject({ code: 'forbidden' });
  await expect(setAssistanceAsked('vol', true, 'inconnue')).rejects.toMatchObject({ code: 'forbidden' });
});
