/**
 * Contrôle hors ligne : le rapport ne porte que sur ce que l'identité affichée a le droit de voir
 * (aucun élément privé d'un autre ne se devine, ni par un nombre ni par un poids), il repère les
 * fichiers manquants, et il ne plante pas dans un navigateur où rien ne se mesure.
 */
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { session } from '@/data/session';
import type { OfflineCategoryId } from '@/domain/offline';
import type { ShareSettings } from '@/domain/permissions';
import { createBlankDesign } from '@/domain/postcards';
import { makeAlbum, makeEvent, makeMessage, makeTrip } from '@/domain/testing';
import type { ID, MediaItem, Postcard, Ticket, User } from '@/domain/types';

import * as albums from './albums';
import * as checklists from './checklists';
import { ServiceError } from './errors';
import * as expenses from './expenses';
import { fileSize } from './files';
import { getOfflineReport, visibleTripData, type OfflineCheck } from './offline';
import * as tickets from './tickets';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({
  deleteFile: jest.fn(async () => undefined),
  fileSize: jest.fn(),
}));
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const TRIP = 'trip-1';
const AT = '2027-05-01T10:00:00.000Z';
const GROUP: ShareSettings = { visibility: 'group', sharedWith: [] };
const PRIVATE: ShareSettings = { visibility: 'private', sharedWith: [] };
const mockFileSize = jest.mocked(fileSize);
const originalOS = Platform.OS;

/** Tailles connues du « téléphone » ; un chemin absent de cette table est un fichier manquant. */
let sizes: Record<string, number> = {};

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

function user(id: ID, isSimulated: boolean): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated };
}

function ticket(id: ID, ownerId: ID, file: string, share = PRIVATE): Ticket {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: TRIP,
    type: 'train',
    title: `Billet ${id}`,
    file,
    fileKind: 'pdf',
    fileName: '',
    barcode: null,
    startsAt: null,
    timezone: null,
    location: '',
    reference: '',
    seat: '',
    passengerName: '',
    notes: '',
    planEventId: null,
    ownerId,
    ...share,
  };
}

function media(id: ID, albumId: ID, authorId: ID): MediaItem {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: TRIP,
    albumId,
    kind: 'photo',
    file: `media/${id}.jpg`,
    thumbnailFile: null,
    width: 10,
    height: 10,
    durationMs: null,
    sizeBytes: null,
    authorId,
    takenAt: AT,
    favoriteBy: [],
  };
}

function postcard(id: ID, ownerId: ID, share = PRIVATE): Postcard {
  const design = createBlankDesign();
  design.front.photos[0] = { ...design.front.photos[0], photo: { file: `postcards/${id}-photo.jpg`, width: 10, height: 10 } };
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: TRIP,
    title: `Carte ${id}`,
    design,
    frontFile: `postcards/${id}-recto.jpg`,
    backFile: null,
    sends: [],
    ownerId,
    ...share,
  };
}

function entry(report: OfflineCheck, id: OfflineCategoryId) {
  const found = report.categories.find((category) => category.id === id);
  if (!found) throw new Error(`catégorie ${id} absente`);
  return found;
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

beforeEach(() => {
  jest.clearAllMocks();
  setPlatform('ios');
  sizes = {};
  mockFileSize.mockImplementation(async (path: string) => (path in sizes ? sizes[path] : null));
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true, simulateReplies: false });
  db.insert('users', user('me', false));
  db.insert('users', user('lea', true));
  db.insert('users', user('malik', true));
  db.insert('users', user('intrus', false));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik'] }));
});

afterAll(() => {
  setPlatform(originalOS);
});

describe('getOfflineReport', () => {
  it('refuse une personne extérieure au voyage et signale un voyage supprimé', async () => {
    await expectError(getOfflineReport(TRIP, 'intrus'), 'forbidden');
    await expectError(getOfflineReport('inconnu', 'me'), 'not-found');
    expect(() => visibleTripData(TRIP, 'intrus')).toThrow(ServiceError);
  });

  it('rend toutes les catégories à zéro pour un voyage vide, sans rien mesurer', async () => {
    const report = await getOfflineReport(TRIP, 'me');
    expect(report.categories.map((category) => category.id)).toEqual([
      'checklists',
      'expenses',
      'planning',
      'tickets',
      'albums',
      'chat',
      'postcards',
      'montages',
    ]);
    expect(report.total).toMatchObject({ count: 0, fileCount: 0, fileBytes: 0, bytes: 0 });
    expect(report).toMatchObject({ complete: true, sizesKnown: true, tripId: TRIP, viewerId: 'me' });
    expect(Number.isNaN(Date.parse(report.checkedAt))).toBe(false);
    expect(mockFileSize).not.toHaveBeenCalled();
  });

  it('compte ce que je vois et mesure les fichiers correspondants', async () => {
    db.insert('tickets', ticket('t-me', 'me', 'tickets/me.pdf'));
    db.insert('tickets', ticket('t-group', 'lea', 'tickets/group.pdf', GROUP));
    db.insert('albums', makeAlbum({ id: 'album-group', tripId: TRIP, ownerId: 'lea', ...GROUP }));
    db.insert('media', media('m1', 'album-group', 'lea'));
    db.insert('messages', makeMessage({ id: 'msg-1', tripId: TRIP, senderId: 'lea', kind: 'photo', mediaFile: 'chat/p.jpg' }));
    db.insert('planEvents', makeEvent({ id: 'ev-1', tripId: TRIP, ownerId: 'me', latitude: 41.9, longitude: 12.5 }));
    db.insert('postcards', postcard('card-me', 'me'));
    sizes = {
      'tickets/me.pdf': 120_000,
      'tickets/group.pdf': 80_000,
      'media/m1.jpg': 2_000_000,
      'chat/p.jpg': 500_000,
      'postcards/card-me-recto.jpg': 300_000,
      'postcards/card-me-photo.jpg': 900_000,
    };

    const report = await getOfflineReport(TRIP, 'me');
    expect(entry(report, 'tickets')).toMatchObject({ count: 2, fileCount: 2, fileBytes: 200_000, complete: true });
    expect(entry(report, 'albums')).toMatchObject({ count: 1, innerCount: 1, fileBytes: 2_000_000 });
    expect(entry(report, 'chat')).toMatchObject({ count: 1, fileBytes: 500_000 });
    expect(entry(report, 'planning')).toMatchObject({ count: 1, innerCount: 1, fileCount: 0 });
    // Carte postale : l'image finale ET la photo utilisée par le dessin.
    expect(entry(report, 'postcards')).toMatchObject({ count: 1, fileCount: 2, fileBytes: 1_200_000 });
    expect(report.total.fileBytes).toBe(3_900_000);
    expect(report.total.bytes).toBe(report.total.dataBytes + 3_900_000);
    expect(report.complete).toBe(true);
    expect(report.sizesKnown).toBe(true);
  });

  it('repère un fichier introuvable et dit à quel élément il appartient', async () => {
    db.insert('tickets', ticket('t-me', 'me', 'tickets/me.pdf'));
    db.insert('tickets', ticket('t-2', 'me', 'tickets/2.pdf'));
    sizes = { 'tickets/2.pdf': 10 };
    const report = await getOfflineReport(TRIP, 'me');
    expect(report.complete).toBe(false);
    expect(report.missing).toEqual([{ path: 'tickets/me.pdf', category: 'tickets', kind: 'ticket-file', itemTitle: 'Billet t-me' }]);
    expect(entry(report, 'tickets')).toMatchObject({ complete: false, fileBytes: 10 });
  });

  it('ne mesure et ne compte JAMAIS les éléments privés d’un autre participant', async () => {
    // Léa garde pour elle un billet, un album avec une photo, une carte postale et une dépense.
    db.insert('tickets', ticket('t-lea', 'lea', 'tickets/lea.pdf'));
    db.insert('albums', makeAlbum({ id: 'album-lea', tripId: TRIP, ownerId: 'lea', ...PRIVATE }));
    db.insert('media', media('m-lea', 'album-lea', 'lea'));
    db.insert('postcards', postcard('card-lea', 'lea'));
    await expenses.createExpense(
      TRIP,
      { title: 'Cadeau surprise', amountMinor: 9900, currency: 'EUR', paidBy: 'lea', splitMode: 'equal', shares: [], category: 'shopping', date: '2027-05-12', isPrivate: true },
      'lea',
    );
    await checklists.createChecklist({ tripId: TRIP, title: 'Secret', kind: 'todo', templateKey: null }, 'lea');
    db.insert('messages', makeMessage({ id: 'msg-pending', tripId: TRIP, senderId: 'lea', status: 'pending', mediaFile: 'chat/lea.jpg', kind: 'photo' }));
    sizes = { 'tickets/lea.pdf': 111, 'media/m-lea.jpg': 222, 'postcards/card-lea-recto.jpg': 333, 'postcards/card-lea-photo.jpg': 444, 'chat/lea.jpg': 555 };

    const mine = await getOfflineReport(TRIP, 'me');
    expect(mine.total).toMatchObject({ count: 0, fileCount: 0, fileBytes: 0, dataBytes: 0, bytes: 0 });
    expect(mockFileSize).not.toHaveBeenCalled();
    expect(JSON.stringify(mine)).not.toMatch(/lea\.pdf|m-lea|card-lea|Secret|Cadeau/);

    // Léa, elle, voit tout ce qui est à elle.
    const hers = await getOfflineReport(TRIP, 'lea');
    // 1 billet, 1 album + 1 photo, 1 carte, 1 dépense, 1 liste (vide), 1 message en attente.
    expect(hers.total.count).toBe(7);
    expect(hers.total.fileBytes).toBe(111 + 222 + 333 + 444 + 555);
  });

  it('un élément apparaît dans le rapport d’un autre dès qu’il est partagé, et en ressort ensuite', async () => {
    db.insert('tickets', ticket('t-lea', 'lea', 'tickets/lea.pdf'));
    db.insert('albums', makeAlbum({ id: 'album-lea', tripId: TRIP, ownerId: 'lea', ...PRIVATE }));
    db.insert('media', media('m-lea', 'album-lea', 'lea'));
    sizes = { 'tickets/lea.pdf': 111, 'media/m-lea.jpg': 222 };
    expect((await getOfflineReport(TRIP, 'me')).total.count).toBe(0);

    await tickets.setTicketShare('t-lea', GROUP, 'lea');
    await albums.setAlbumShare('album-lea', { visibility: 'custom', sharedWith: ['me'] }, 'lea');
    const shared = await getOfflineReport(TRIP, 'me');
    expect(entry(shared, 'tickets')).toMatchObject({ count: 1, fileBytes: 111 });
    expect(entry(shared, 'albums')).toMatchObject({ count: 1, innerCount: 1, fileBytes: 222 });
    // Malik n'est pas dans le partage « à certains » de l'album.
    expect(entry(await getOfflineReport(TRIP, 'malik'), 'albums')).toMatchObject({ count: 0, fileBytes: 0 });

    await tickets.setTicketShare('t-lea', PRIVATE, 'lea');
    expect(entry(await getOfflineReport(TRIP, 'me'), 'tickets')).toMatchObject({ count: 0, fileBytes: 0 });
  });

  it('un participant retiré du voyage n’a plus accès au rapport', async () => {
    db.update('trips', TRIP, { memberIds: ['me', 'malik'] });
    await expectError(getOfflineReport(TRIP, 'lea'), 'forbidden');
  });

  it('dans un navigateur : tailles inconnues, aucun faux « manquant », aucune erreur', async () => {
    setPlatform('web');
    db.insert('tickets', ticket('t-me', 'me', 'blob:http://localhost/1234'));
    db.insert('messages', makeMessage({ id: 'msg-1', tripId: TRIP, senderId: 'me', kind: 'photo', mediaFile: 'data:image/png;base64,AAAA' }));
    const report = await getOfflineReport(TRIP, 'me');
    expect(report).toMatchObject({ complete: true, sizesKnown: false, missing: [] });
    expect(report.total).toMatchObject({ fileCount: 2, unknownFiles: 2, fileBytes: 0 });
    expect(mockFileSize).not.toHaveBeenCalled();
  });

  it('sur téléphone, une adresse complète restée en base est « inconnue », pas « manquante »', async () => {
    db.insert('tickets', ticket('t-me', 'me', 'file:///ancien/chemin.pdf'));
    const report = await getOfflineReport(TRIP, 'me');
    expect(report).toMatchObject({ complete: true, sizesKnown: false });
    expect(mockFileSize).not.toHaveBeenCalled();
  });

  it('ne lève pas d’erreur si la mesure d’un fichier échoue', async () => {
    db.insert('tickets', ticket('t-me', 'me', 'tickets/me.pdf'));
    mockFileSize.mockRejectedValue(new Error('disque illisible'));
    const report = await getOfflineReport(TRIP, 'me');
    expect(report.total).toMatchObject({ fileCount: 1, unknownFiles: 1 });
    expect(report.complete).toBe(true);
  });
});
