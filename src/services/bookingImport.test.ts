/**
 * « Importer une réservation » : tout ce qui est importé reste PRIVÉ (logement, dépense perso,
 * billets), et rien n'est mis à une heure que le mail ne donnait pas.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { importBooking } from './bookingImport';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteFile: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: id !== 'me' };
}

const LODGING = {
  kind: 'lodging' as const,
  title: 'Logement · Airbnb',
  startDate: '2027-03-12',
  endDate: '2027-03-19',
  startTime: '15:00',
  endTime: '11:00',
  address: 'Rua da Rosa 45, Lisboa',
  reference: 'HMABC12345',
};

beforeEach(() => {
  db.reset();
  session.reset();
  db.insert('users', user('me'));
  db.insert('users', user('lea'));
  db.insert('trips', makeTrip({ id: 'trip-1', memberIds: ['me', 'lea'], timezone: 'Europe/Lisbon', baseCurrency: 'EUR' }));
});

describe('importer une réservation', () => {
  it('met le logement au planning, le prix en dépense perso et les billets, tout en privé', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: LODGING,
        expense: { title: 'Logement · Airbnb', amountMinor: 101250, currency: 'EUR', date: '2027-03-12' },
        tickets: [{ type: 'flight', title: 'Vol Paris → Lisbonne', file: 'tickets/a.pdf', fileKind: 'pdf', fileName: 'a.pdf' }],
      },
      'me',
    );
    const event = db.get('planEvents', result.eventId!);
    expect(event).toMatchObject({
      type: 'lodging',
      location: 'Rua da Rosa 45, Lisboa',
      reference: 'HMABC12345',
      startsAt: '2027-03-12T15:00:00.000Z',
      endsAt: '2027-03-19T11:00:00.000Z',
      visibility: 'private',
      ownerId: 'me',
    });
    expect(event!.reminders.length).toBeGreaterThan(0);
    expect(db.get('expenses', result.expenseId!)).toMatchObject({
      amountMinor: 101250,
      category: 'lodging',
      visibility: 'private',
      shares: [{ userId: 'me', amountMinor: 101250, weight: 1 }],
    });
    expect(result.ticketIds).toHaveLength(1);
    expect(db.get('tickets', result.ticketIds[0])).toMatchObject({ visibility: 'private', file: 'tickets/a.pdf' });
  });

  it("sans heure écrite : début à 0 h et aucun rappel", async () => {
    const { eventId } = await importBooking(
      'trip-1',
      { event: { ...LODGING, startTime: null, endTime: null }, expense: null, tickets: [] },
      'me',
    );
    const event = db.get('planEvents', eventId!);
    expect(event!.startsAt).toBe('2027-03-12T00:00:00.000Z');
    expect(event!.reminders).toEqual([]);
  });

  it('sans date : rien au planning ; hors du voyage : refusé', async () => {
    const result = await importBooking('trip-1', { event: { ...LODGING, startDate: null }, expense: null, tickets: [] }, 'me');
    expect(result.eventId).toBeNull();
    await expect(importBooking('trip-1', { event: LODGING, expense: null, tickets: [] }, 'intrus')).rejects.toMatchObject({
      code: 'forbidden',
    });
  });
});
