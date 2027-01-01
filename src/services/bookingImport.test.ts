/**
 * « Importer une réservation » : tout ce qui est importé reste PRIVÉ (logement, dépense perso,
 * billets), sauf le logement ou l'activité (et le prix) donnés à « Tout le gang » ; et rien n'est mis à une heure
 * que le mail ne donnait pas.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { startTimeKnown } from '@/domain/eventTime';
import { isExcursion, readExcursion } from '@/domain/excursion';
import { GROUP } from '@/domain/permissions';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { importBooking, placeImportedEvent } from './bookingImport';
import { addToPackingList } from './checklists';
import { deleteFile } from './files';
import { geocodeAddress } from './places';
import { createPlanEvent } from './planning';
import { attachTicketToEvent, createTicket, deleteTicket, relinkMyTickets, setTicketShare, updateTicket } from './tickets';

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
  it('billet déjà prévu par une autre réservation : daté, mais pas de second événement ; activité = dépense activités', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: null,
        expense: { title: 'Musée', amountMinor: 5200, currency: 'EUR', date: '2027-03-14', kind: 'activity' },
        tickets: [{ type: 'train', title: 'Train', day: '2027-03-12', time: '18:04', planned: true }],
      },
      'me',
    );
    expect(result.failed).toBe(0);
    expect(db.get('tickets', result.ticketIds[0])?.startsAt).toBe('2027-03-12T18:04:00.000Z');
    expect(db.list('planEvents')).toHaveLength(0);
    expect(db.get('expenses', result.expenseId!)).toMatchObject({ category: 'activities', visibility: 'private' });
  });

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

  it('« Tout le gang » : le logement et son prix sont partagés ; le document et les trajets restent privés', async () => {
    const paid = { title: 'Logement', amountMinor: 42000, currency: 'EUR' as const, date: '2027-03-12' };
    const stay = await importBooking('trip-1', { event: LODGING, expense: paid, tickets: [{ type: 'hotel', title: 'Confirmation', file: 'tickets/h.pdf', fileKind: 'pdf', planned: true }] }, 'me', GROUP);
    expect(db.get('planEvents', stay.eventId!)).toMatchObject({ visibility: 'group' });
    expect(db.get('tickets', stay.ticketIds[0])).toMatchObject({ visibility: 'private' });
    // Partagé entre tous ceux du voyage, au centime près.
    const price = db.get('expenses', stay.expenseId!)!;
    expect(price).toMatchObject({ visibility: 'group', paidBy: 'me', splitMode: 'equal' });
    expect(price.shares.map((one) => one.userId).sort()).toEqual([...db.get('trips', 'trip-1')!.memberIds].sort());
    expect(price.shares.reduce((sum, one) => sum + one.amountMinor, 0)).toBe(42000);

    const train = await importBooking('trip-1', { event: { ...LODGING, kind: 'train', title: 'Train', outbound: { from: 'Porto', to: 'Lisbonne', arrival: '18:10', arrivalDays: 0 } }, expense: null, tickets: [] }, 'me', GROUP);
    expect(db.get('planEvents', train.eventId!)).toMatchObject({ visibility: 'private' });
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

  it('billet dont le jour et l’heure sont lus dans le document : daté, et mis au planning', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: LODGING,
        expense: null,
        tickets: [
          // Le train du même jour que l'arrivée au logement : une autre sorte, donc son propre événement.
          { type: 'train', title: 'Billet train', file: 'tickets/t.pdf', fileKind: 'pdf', day: '2027-03-12', time: '08:14', reference: 'QX7R2M' },
          // Le PDF de la réservation elle-même : daté, mais le logement est déjà au planning.
          { type: 'hotel', title: 'Confirmation', file: 'tickets/h.pdf', fileKind: 'pdf', day: '2027-03-12', time: '15:00' },
          // Jour sans heure : on n'invente pas d'heure, le billet reste sans date.
          { type: 'concert', title: 'Concert', file: 'tickets/c.pdf', fileKind: 'pdf', day: '2027-03-14', time: null },
        ],
      },
      'me',
    );
    const [train, hotel, show] = result.ticketIds.map((id) => db.get('tickets', id)!);
    expect(train).toMatchObject({ startsAt: '2027-03-12T08:14:00.000Z', timezone: 'Europe/Lisbon', visibility: 'private' });
    expect(db.get('planEvents', train.planEventId!)).toMatchObject({ type: 'train', startsAt: '2027-03-12T08:14:00.000Z', reference: 'QX7R2M', visibility: 'private' });
    // La confirmation s'ouvre depuis le logement : une seule fiche.
    expect(hotel).toMatchObject({ startsAt: '2027-03-12T15:00:00.000Z', planEventId: result.eventId });
    expect(db.get('planEvents', result.eventId!)?.ticketId).toBe(hotel.id);
    expect(show).toMatchObject({ startsAt: null, planEventId: null });
    // Deux événements en tout : le logement et le train.
    expect(db.list('planEvents', (event) => event.tripId === 'trip-1')).toHaveLength(2);
    expect(result.failed).toBe(0);
  });

  it('billet du trajet importé : pas de second événement, ni à l’aller ni au retour', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: { kind: 'train', title: 'Train · SNCF (aller)', returnTitle: 'Train · SNCF (retour)', startDate: '2027-03-12', endDate: '2027-03-19', startTime: '08:14', endTime: '17:02', address: '', reference: 'QX7R2M' },
        expense: null,
        tickets: [
          { type: 'train', title: 'Aller', file: 'tickets/a.pdf', fileKind: 'pdf', day: '2027-03-12', time: '08:14' },
          { type: 'train', title: 'Retour', file: 'tickets/r.pdf', fileKind: 'pdf', day: '2027-03-19', time: '17:02' },
          // Une carte Wallet du même trajet, déjà datée : même règle.
          { type: 'train', title: 'Carte', file: 'tickets/w.pkpass', fileKind: 'pkpass', startsAt: '2027-03-12T08:14:00.000Z' },
          // Un autre jour : c'est un autre trajet, il a son événement.
          { type: 'train', title: 'Excursion', file: 'tickets/e.pdf', fileKind: 'pdf', day: '2027-03-15', time: '09:30' },
        ],
      },
      'me',
    );
    const tickets = result.ticketIds.map((id) => db.get('tickets', id)!);
    expect(tickets.map((ticket) => Boolean(ticket.startsAt))).toEqual([true, true, true, true]);
    // Chacun s'ouvre depuis son trajet ; l'aller garde le premier de ses deux billets.
    expect(tickets.slice(0, 3).map((ticket) => ticket.planEventId)).toEqual([result.eventId, result.returnEventId, result.eventId]);
    expect(db.get('planEvents', result.eventId!)?.ticketId).toBe(tickets[0].id);
    expect(db.get('planEvents', result.returnEventId!)?.ticketId).toBe(tickets[1].id);
    expect([result.eventId, result.returnEventId]).not.toContain(tickets[3].planEventId);
    // Aller, retour, et l'excursion.
    expect(db.list('planEvents', (event) => event.tripId === 'trip-1')).toHaveLength(3);
  });

  it('un seul document pour l’aller et le retour : les deux trajets l’ouvrent, partagent son réglage et partent avec lui', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: { kind: 'train', title: 'Aller', returnTitle: 'Retour', startDate: '2027-03-12', endDate: '2027-03-19', startTime: '08:14', endTime: '17:02', address: '', reference: 'QX7R2M' },
        expense: null,
        tickets: [{ type: 'train', title: 'Billet', file: 'tickets/a.pdf', fileKind: 'pdf', day: '2027-03-12', time: '08:14', planned: true }],
      },
      'me',
    );
    const [ticketId] = result.ticketIds;
    const both = () => [result.eventId, result.returnEventId].map((id) => db.get('planEvents', id));
    expect(both().map((event) => event?.ticketId)).toEqual([ticketId, ticketId]);
    expect(db.get('tickets', ticketId)?.planEventId).toBe(result.eventId);

    await setTicketShare(ticketId, GROUP, 'me');
    expect(both().map((event) => event?.visibility)).toEqual(['group', 'group']);

    await deleteTicket(ticketId, 'me');
    expect(db.list('planEvents')).toHaveLength(0);
  });

  it('supprimer la confirmation d’un logement garde le logement ; la partager ne le partage pas', async () => {
    const result = await importBooking('trip-1', { event: LODGING, expense: null, tickets: [{ type: 'hotel', title: 'Confirmation', file: 'tickets/h.pdf', fileKind: 'pdf', planned: true }] }, 'me');
    const [ticketId] = result.ticketIds;
    expect(db.get('tickets', ticketId)).toMatchObject({ planEventId: result.eventId, startsAt: '2027-03-12T15:00:00.000Z' });
    await setTicketShare(ticketId, GROUP, 'me');
    expect(db.get('planEvents', result.eventId)).toMatchObject({ type: 'lodging', visibility: 'private' });
    await updateTicket(ticketId, { type: 'other' }, 'me');
    expect(db.get('planEvents', result.eventId)?.type).toBe('lodging');
    await deleteTicket(ticketId, 'me');
    expect(db.get('planEvents', result.eventId)).toMatchObject({ type: 'lodging', ticketId: null });
  });

  it('réservations importées avant cette version : reliées au démarrage, une seule fois, et seulement les miennes', async () => {
    const event = await createPlanEvent('trip-1', { type: 'train', title: 'Aller', startsAt: '2027-03-12T08:14:00.000Z', startTimezone: 'Europe/Lisbon', reference: 'QX7R2M' }, 'me');
    const ticket = await createTicket('trip-1', { type: 'train', title: 'Billet', reference: 'QX7R2M' }, 'me');
    const hers = await createTicket('trip-1', { type: 'train', title: 'Le sien', reference: 'QX7R2M' }, 'lea');
    relinkMyTickets();
    expect(db.get('planEvents', event.id)?.ticketId).toBeNull();

    session.set({ currentUserId: 'me' });
    relinkMyTickets();
    expect(db.get('planEvents', event.id)?.ticketId).toBe(ticket.id);
    expect(db.get('tickets', ticket.id)).toMatchObject({ planEventId: event.id, startsAt: event.startsAt, visibility: 'private' });
    expect(db.get('tickets', hers.id)?.planEventId).toBeNull();
    const before = db.get('tickets', ticket.id);
    relinkMyTickets();
    expect(db.get('tickets', ticket.id)).toBe(before);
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

  it('vol Paris → Lisbonne : chaque heure est celle de sa ville, avec sa gare et son arrivée', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: {
          kind: 'flight',
          title: 'Vol Paris Orly → Lisbonne',
          returnTitle: 'Vol Lisbonne → Paris Orly',
          startDate: '2027-05-14',
          endDate: '2027-05-23',
          startTime: '11:35',
          endTime: '18:05',
          address: '',
          reference: 'ZK7L2M',
          outbound: { from: 'Paris Orly (ORY) Terminal 1', to: 'Lisbonne (LIS) Terminal 1', arrival: '13:10', arrivalDays: 0 },
          inbound: { from: 'Lisbonne (LIS) Terminal 1', to: 'Paris Orly (ORY) Terminal 1', arrival: '21:35', arrivalDays: 0 },
        },
        expense: null,
        tickets: [],
      },
      'me',
    );
    // Paris en mai : UTC+2 ; Lisbonne : UTC+1.
    expect(db.get('planEvents', result.eventId!)).toMatchObject({
      startsAt: '2027-05-14T09:35:00.000Z',
      startTimezone: 'Europe/Paris',
      endsAt: '2027-05-14T12:10:00.000Z',
      endTimezone: 'Europe/Lisbon',
      location: 'Paris Orly (ORY) Terminal 1',
      endLocation: 'Lisbonne (LIS) Terminal 1',
    });
    expect(db.get('planEvents', result.returnEventId!)).toMatchObject({
      startsAt: '2027-05-23T17:05:00.000Z',
      startTimezone: 'Europe/Lisbon',
      endsAt: '2027-05-23T19:35:00.000Z',
      endTimezone: 'Europe/Paris',
      location: 'Lisbonne (LIS) Terminal 1',
    });
  });

  it('arrivée le lendemain, puis arrivée sans heure de départ : rien n’est inventé', async () => {
    const base = { kind: 'bus' as const, title: 'Bus', startDate: '2027-03-12', endDate: null, startTime: '22:40', endTime: null, address: '', reference: '' };
    const night = await importBooking('trip-1', { event: { ...base, outbound: { from: 'Porto', to: 'Lisbonne', arrival: '06:10', arrivalDays: 1 } }, expense: null, tickets: [] }, 'me');
    expect(db.get('planEvents', night.eventId!)).toMatchObject({ startsAt: '2027-03-12T22:40:00.000Z', endsAt: '2027-03-13T06:10:00.000Z' });
    const unknown = await importBooking('trip-1', { event: { ...base, startTime: null, outbound: { from: 'Porto', to: 'Lisbonne', arrival: '06:10', arrivalDays: 0 } }, expense: null, tickets: [] }, 'me');
    expect(db.get('planEvents', unknown.eventId!)).toMatchObject({ endsAt: null, reminders: [], endLocation: 'Lisbonne' });
  });
});

describe('importer une excursion', () => {
  const EXCURSION = {
    kind: 'excursion' as const,
    title: 'Safari · Essai Savane',
    startDate: '2027-03-14',
    endDate: '2027-03-14',
    startTime: '08:30',
    endTime: '17:00',
    address: 'Parking Essai',
    reference: 'ESSAI-1',
    outing: { kind: 'safari' as const, provider: 'Essai Savane', startTime: '09:00', bring: ['eau'], otherAddress: '' },
    notes: 'Essai',
  };

  it('devient une activité privée du rendez-vous au retour, reliée à son billet ; prix en « activités »', async () => {
    const result = await importBooking(
      'trip-1',
      {
        event: EXCURSION,
        expense: { title: 'Safari', amountMinor: 12000, currency: 'EUR', date: '2027-03-14' },
        tickets: [{ type: 'other', title: 'Safari', day: '2027-03-14', time: '08:30', planned: true }],
      },
      'me',
    );
    expect(result.failed).toBe(0);
    expect(db.list('planEvents')).toHaveLength(1);
    const event = db.get('planEvents', result.eventId!)!;
    expect(event).toMatchObject({
      type: 'activity',
      visibility: 'private',
      startsAt: '2027-03-14T08:30:00.000Z',
      endsAt: '2027-03-14T17:00:00.000Z',
      location: 'Parking Essai',
      ticketId: result.ticketIds[0],
    });
    expect(readExcursion(event)).toEqual({ kind: 'safari', provider: 'Essai Savane', startTime: '09:00', bring: ['eau'], notes: 'Essai' });
    expect(event.reminders.map((reminder) => reminder.offsetMinutes).sort((a, b) => a - b)).toEqual([60, 1440]);
    expect(db.get('tickets', result.ticketIds[0])).toMatchObject({ planEventId: event.id, visibility: 'private' });
    expect(db.get('expenses', result.expenseId!)?.category).toBe('activities');
  });

  it('sans heure écrite : aucun rappel, la fiche dira « heure à préciser »', async () => {
    const { eventId } = await importBooking('trip-1', { event: { ...EXCURSION, startTime: null, endTime: null, endDate: null }, expense: null, tickets: [] }, 'me');
    const event = db.get('planEvents', eventId!)!;
    expect(event.reminders).toEqual([]);
    expect(startTimeKnown(event)).toBe(false);
  });
});

describe('billet et valise d’une excursion', () => {
  const excursion = () =>
    createPlanEvent(
      'trip-1',
      { type: 'activity', title: 'Essai', startsAt: '2027-03-14T08:30:00.000Z', startTimezone: 'Europe/Lisbon', notes: '[Excursion · Safari]', share: GROUP },
      'me',
    );

  it('le billet se relie à l’excursion sans devenir visible du groupe, et sans la transformer ni la supprimer', async () => {
    const event = await excursion();
    const ticket = await createTicket('trip-1', { type: 'other', title: 'Essai billet' }, 'me');
    await attachTicketToEvent(ticket.id, event.id, 'me');
    expect(db.get('tickets', ticket.id)).toMatchObject({ planEventId: event.id, visibility: 'private', startsAt: event.startsAt });
    expect(db.get('planEvents', event.id)?.ticketId).toBe(ticket.id);

    await updateTicket(ticket.id, { type: 'boat' }, 'me');
    expect(isExcursion(db.get('planEvents', event.id)!)).toBe(true);
    await setTicketShare(ticket.id, { visibility: 'custom', sharedWith: ['lea'] }, 'me');
    expect(db.get('planEvents', event.id)?.visibility).toBe('group');
    // Le billet perd sa date : l'excursion garde son rendez-vous.
    await updateTicket(ticket.id, { startsAt: null }, 'me');
    expect(db.get('planEvents', event.id)).toMatchObject({ ticketId: null, startsAt: event.startsAt });
    expect(db.get('tickets', ticket.id)?.planEventId).toBeNull();
  });

  it('le second voyageur a aussi son billet, l’étape garde le premier ; jamais celui d’un autre', async () => {
    const event = await excursion();
    const [first, second] = [await createTicket('trip-1', { type: 'other', title: 'Essai 1' }, 'me'), await createTicket('trip-1', { type: 'other', title: 'Essai 2' }, 'me')];
    await attachTicketToEvent(first.id, event.id, 'me');
    await attachTicketToEvent(second.id, event.id, 'me');
    expect(db.get('planEvents', event.id)?.ticketId).toBe(first.id);
    expect(db.get('tickets', second.id)).toMatchObject({ planEventId: event.id, startsAt: event.startsAt });
    // Le premier supprimé, l'excursion ouvre le second.
    await deleteTicket(first.id, 'me');
    expect(db.get('planEvents', event.id)?.ticketId).toBe(second.id);
    const hers = await createTicket('trip-1', { type: 'other', title: 'Essai 3' }, 'lea');
    await expect(attachTicketToEvent(hers.id, event.id, 'me')).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('« à emporter » rejoint une valise privée, sans doublon', async () => {
    const first = await addToPackingList({ tripId: 'trip-1', checklistId: null, newTitle: 'Ma valise' }, ['Crème solaire', 'eau'], 'me');
    expect(first.added).toBe(2);
    expect(db.get('checklists', first.checklistId)).toMatchObject({ kind: 'packing', visibility: 'private', ownerId: 'me' });
    const again = await addToPackingList({ tripId: 'trip-1', checklistId: first.checklistId, newTitle: '' }, ['creme solaire', 'Jumelles', ' '], 'me');
    expect(again.added).toBe(1);
    expect(db.list('checklistItems').map((item) => item.label)).toEqual(['Crème solaire', 'eau', 'Jumelles']);
  });
});
