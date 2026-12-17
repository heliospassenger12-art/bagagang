/**
 * « Importer une réservation » : tout ce qui est importé reste PRIVÉ (logement, dépense perso,
 * billets), et rien n'est mis à une heure que le mail ne donnait pas.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { importBooking, placeImportedEvent } from './bookingImport';
import { deleteFile } from './files';
import { geocodeAddress } from './places';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteFile: jest.fn(async () => undefined) }));
jest.mock('./places', () => ({ geocodeAddress: jest.fn(async () => null) }));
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
  jest.clearAllMocks();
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

  it('un élément qui échoue n’empêche pas les autres, et son fichier est effacé', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: LODGING,
        // Montant nul : refusé par les dépenses.
        expense: { title: 'Logement', amountMinor: 0, currency: 'EUR', date: '2027-03-12' },
        tickets: [
          { type: 'train', title: '', file: 'tickets/vide.pdf', fileKind: 'pdf' },
          { type: 'train', title: 'Train', file: 'tickets/ok.pdf', fileKind: 'pdf' },
        ],
      },
      'me',
    );
    expect(result.failed).toBe(2);
    expect(result.eventId).not.toBeNull();
    expect(result.expenseId).toBeNull();
    expect(result.ticketIds).toHaveLength(1);
    expect(deleteFile).toHaveBeenCalledWith('tickets/vide.pdf');
    expect(deleteFile).not.toHaveBeenCalledWith('tickets/ok.pdf');
  });

  it("place l'étape sur la carte d'après l'adresse, si le téléphone la trouve", async () => {
    const { eventId } = await importBooking('trip-1', { event: LODGING, expense: null, tickets: [] }, 'me');
    expect(await placeImportedEvent(eventId!, LODGING.address, 'me')).toBe(false);
    expect(db.get('planEvents', eventId!)!.latitude ?? null).toBeNull();
    (geocodeAddress as jest.Mock).mockResolvedValueOnce({ latitude: 38.7139, longitude: -9.1445 });
    expect(await placeImportedEvent(eventId!, LODGING.address, 'me')).toBe(true);
    expect(db.get('planEvents', eventId!)).toMatchObject({ latitude: 38.7139, longitude: -9.1445 });
    // Seul le propriétaire place son étape.
    (geocodeAddress as jest.Mock).mockResolvedValueOnce({ latitude: 1, longitude: 1 });
    expect(await placeImportedEvent(eventId!, LODGING.address, 'lea')).toBe(false);
  });

  it('trajet aller-retour : deux événements, chacun à son heure', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: {
          kind: 'train',
          title: 'Train · SNCF (aller)',
          returnTitle: 'Train · SNCF (retour)',
          startDate: '2027-06-12',
          endDate: '2027-06-15',
          startTime: '07:52',
          endTime: '18:04',
          address: '',
          reference: 'QZXKPL',
        },
        expense: null,
        tickets: [],
      },
      'me',
    );
    // Lisbonne en juin : UTC+1.
    expect(db.get('planEvents', result.eventId!)).toMatchObject({ type: 'train', title: 'Train · SNCF (aller)', startsAt: '2027-06-12T06:52:00.000Z', endsAt: null, visibility: 'private' });
    expect(db.get('planEvents', result.returnEventId!)).toMatchObject({ title: 'Train · SNCF (retour)', startsAt: '2027-06-15T17:04:00.000Z', visibility: 'private' });
  });
});
