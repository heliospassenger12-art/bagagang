import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { makeTrip } from '@/domain/testing';

import { createExpense, deleteExpense } from './expenses';
import { deleteTrip } from './trips';
import { dropHeldFiles, withUndo } from './undo';
import { webFiles } from './webFiles';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));
void webFiles;

const expense = () => createExpense('t', { title: 'Hôtel', amountMinor: 9000, currency: 'EUR', paidBy: 'me', splitMode: 'equal', shares: [{ userId: 'me', amountMinor: 9000, weight: 1 }], category: 'lodging', date: '2030-03-01' }, 'me');

beforeEach(() => {
  jest.useFakeTimers();
  db.reset();
  session.reset();
  db.insert('trips', makeTrip({ id: 't', createdBy: 'me', memberIds: ['me'] }));
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('un voyage supprimé revient entier, et ses fichiers attendent', async () => {
  const spent = await expense();
  db.insert('tickets', { id: 'b', tripId: 't', ownerId: 'me', file: 'tickets/b.pdf', planEventId: null, startsAt: null } as never);
  const before = { trip: db.get('trips', 't'), spent: db.get('expenses', spent.id) };
  const undo = await withUndo('t', () => deleteTrip('t', 'me'));
  expect(db.get('trips', 't')).toBeUndefined();
  expect(session.get().leavingFiles).toEqual(['tickets/b.pdf']);
  undo!();
  expect(db.get('trips', 't')).toEqual(before.trip);
  expect(db.get('expenses', spent.id)).toEqual(before.spent);
  // Le fichier sert de nouveau : il n'est pas effacé quand le délai est passé.
  await dropHeldFiles();
  expect(session.get().leavingFiles).toEqual([]);
  expect(db.get('tickets', 'b')).toBeDefined();
});

it('voyage en ligne : une dépense revient sous un nouvel identifiant, un voyage entier ne revient pas', async () => {
  const spent = await expense();
  jest.spyOn(syncState, 'isTripOnline').mockReturnValue(true);
  const undo = await withUndo('t', () => deleteExpense(spent.id, 'me'));
  undo!();
  const [back] = db.list('expenses');
  expect(back).toMatchObject({ title: 'Hôtel', amountMinor: 9000 });
  expect(back!.id).not.toBe(spent.id);
  expect(await withUndo('t', () => deleteTrip('t', 'me'))).toBeNull();
});
