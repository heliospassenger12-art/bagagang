/**
 * Photos et billets partagés, d'un site à l'autre (choix 5A du 30/12) : ce qui part, quand, et ce qui reste. Le faux serveur
 * applique les règles de la base ; `phone…` = un appareil dont l'app tourne dans un navigateur, sauf `native`.
 */
import { db, useDbStore, type TableState } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { syncState, type SyncState } from '@/data/syncState';
import { DEFAULT_MONTAGE_EDIT } from '@/domain/montageEdit';
import { makeAlbum, makeMessage, makeTrip } from '@/domain/testing';
import type { Album, ID, MediaItem, Montage, Ticket } from '@/domain/types';
import { linkAccount } from '@/services/account';
import * as filesModule from '@/services/files';
import { createInvite, inviteLink, joinTripWithCode, shareTripOnline } from '@/services/onlineTrips';

import { setRemoteForTests, settleForTests, startSync, stopSync, syncNow } from './engine';
import { createFakeServer, type FakeServer } from './fakeRemote';
import { RemoteFailure, type Remote } from './remote';
import { failedDownloads, fileRows, setSiteForTests, type SiteShelf } from './siteFiles';
import { resetVaultForTests } from './vault';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-crypto', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  const node = require('crypto') as typeof import('crypto');
  return { getRandomBytes: (count: number) => new Uint8Array(node.randomBytes(count)), randomUUID: () => node.randomUUID() };
});

const ALICE = 'a1111111-1111-4111-8111-111111111111';
const BRUNO = 'b2222222-2222-4222-8222-222222222222';
const TRIP = 'd4444444-4444-4444-8444-444444444444';
const GROUP = 'a1000000-0000-4000-8000-000000000001';
const SECRET = 'a1000000-0000-4000-8000-000000000002';
const AT = '2027-05-01T10:00:00.000Z';

const uuid = (letter: string, index: number) => `${letter}0000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
const online = (file: string) => `${TRIP}/${file}`;

interface Device {
  tables: TableState;
  session: SessionState;
  sync: SyncState;
  native: boolean;
  /** Mémoire du moteur : fichiers pas reçus, lignes déjà vues. */
  failed: [string, number][];
  seen: [ID, unknown][];
}
let server: FakeServer;
/** Ce que l'écran de l'appareil joué en ce moment demande, et ce qu'on lui a dit manquant. */
const asked = new Set<string>();
const lacking = new Set<string>();
const listeners = new Set<() => void>();

const here = () => (server.phoneFiles[syncState.get().accountUserId ?? ''] ??= new Set());
const shelf: SiteShelf = {
  present: async () => here(),
  asked: () => new Set([...asked].filter((file) => !here().has(file))),
  onAsked: (listener) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  lack: (file) => void lacking.add(file),
};

/** Un écran montre ce fichier. */
function show(file: string): void {
  asked.add(file);
  listeners.forEach((listener) => listener());
}

async function settle(): Promise<void> {
  // Ce qui vient d'être partagé part au premier passage, sa ligne au second.
  for (let pass = 0; pass < 3; pass += 1) {
    await syncNow();
    await settleKeepingFailures();
  }
}

/** Comme `settleForTests`, sans oublier les fichiers qu'on n'a pas pu recevoir. */
async function settleKeepingFailures(): Promise<void> {
  const failures = new Map(failedDownloads);
  await settleForTests();
  failures.forEach((at, path) => failedDownloads.set(path, at));
}

function snapshot(native = false): Device {
  const state = useDbStore.getState();
  const tables = {} as TableState;
  db.tableNames().forEach((name) => {
    (tables as Record<string, unknown>)[name] = state[name];
  });
  return {
    tables: structuredClone(tables),
    session: { ...session.get() },
    sync: structuredClone(syncState.get()),
    native,
    failed: [...failedDownloads],
    seen: [...fileRows],
  };
}

/** Prend un autre appareil en main. */
async function takePhone(device: Device): Promise<void> {
  await settleForTests();
  db.replaceAll(structuredClone(device.tables));
  session.reset();
  session.set(device.session);
  syncState.reset();
  syncState.set(structuredClone(device.sync));
  resetVaultForTests();
  [asked, lacking].forEach((files) => files.clear());
  fileRows.clear();
  device.failed.forEach(([path, at]) => failedDownloads.set(path, at));
  device.seen.forEach(([id, at]) => fileRows.set(id, at));
  setSiteForTests(device.native ? null : shelf);
  setRemoteForTests(server.as(device.sync.accountUserId as ID));
}

async function newPhone(account: ID, name: string): Promise<void> {
  await settleForTests();
  db.reset();
  session.reset();
  syncState.reset();
  resetVaultForTests();
  [asked, lacking].forEach((files) => files.clear());
  fileRows.clear();
  const local = `${account.slice(0, 1)}0000000-0000-4000-8000-0000000000ff`;
  db.insert('users', { id: local, createdAt: AT, updatedAt: AT, name, color: '#F2603F', isSimulated: false });
  session.set({ deviceUserId: local, currentUserId: local, onboardingDone: true });
  setRemoteForTests(server.as(account));
  await linkAccount(account, 'essai@example.com');
  await settle();
}

const album = (id: ID, over: Partial<Album> = {}) => makeAlbum({ id, tripId: TRIP, ownerId: ALICE, visibility: 'group', ...over });

/** Une photo ajoutée sur l'appareil joué en ce moment (son fichier y est). */
function addPhoto(index: number, over: Partial<MediaItem> = {}): MediaItem {
  const item: MediaItem = {
    id: uuid('e', index), createdAt: AT, updatedAt: AT, tripId: TRIP, albumId: GROUP, kind: 'photo', file: `media/${index}.jpg`,
    thumbnailFile: null, width: 2048, height: 1536, durationMs: null, sizeBytes: 900_000, authorId: syncState.get().accountUserId as ID,
    takenAt: AT, favoriteBy: [], ...over,
  };
  here().add(item.file);
  if (item.thumbnailFile) here().add(item.thumbnailFile);
  db.insert('media', item);
  return item;
}

function addTicket(over: Partial<Ticket> = {}): Ticket {
  const ticket: Ticket = {
    id: uuid('f', 1), createdAt: AT, updatedAt: AT, tripId: TRIP, ownerId: ALICE, visibility: 'private', sharedWith: [], type: 'train',
    title: 'Train', file: 'tickets/train.pdf', fileKind: 'pdf', fileName: 'train.pdf', barcode: null, startsAt: null, timezone: null, location: '',
    reference: '', seat: '', passengerName: '', notes: '', planEventId: null, ...over,
  };
  here().add(ticket.file as string);
  db.insert('tickets', ticket);
  return ticket;
}

/** Alice met le voyage en ligne depuis le site ; Bruno le rejoint, depuis le site lui aussi. */
async function twoFriends(): Promise<{ alice: Device; bruno: Device }> {
  await newPhone(ALICE, 'Alice');
  db.insert('trips', makeTrip({ id: TRIP, name: 'Lyon', memberIds: [ALICE], createdBy: ALICE }));
  db.insert('albums', album(GROUP));
  db.insert('albums', album(SECRET, { visibility: 'private' }));
  await shareTripOnline(TRIP, ALICE);
  await settle();
  const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
  const alone = snapshot();
  await newPhone(BRUNO, 'Bruno');
  await joinTripWithCode(link, BRUNO);
  await settle();
  const bruno = snapshot();
  await takePhone(alone);
  await settle();
  return { alice: snapshot(), bruno };
}

/** Remplace une opération du serveur pour l'appareil joué en ce moment. */
function withRemote(change: (real: Remote) => Partial<Remote>): void {
  const real = server.as(syncState.get().accountUserId as ID);
  setRemoteForTests({ ...real, ...change(real) });
}

beforeEach(() => {
  server = createFakeServer();
  server.sealing = true;
  resetVaultForTests();
  setSiteForTests(shelf);
});
afterEach(async () => {
  stopSync();
  await settleForTests();
  setRemoteForTests(undefined);
  setSiteForTests(undefined);
  jest.restoreAllMocks();
});

describe('ce qui part du site', () => {
  it('la photo d’un album partagé part chiffrée, et arrive quand un autre l’ouvre', async () => {
    const { bruno } = await twoFriends();
    const photo = addPhoto(1);
    await settle();
    expect([...server.files.keys()]).toEqual([online(photo.file)]);
    expect(server.sealedFiles.has(online(photo.file))).toBe(true);

    await takePhone(bruno);
    await settle();
    expect(db.get('media', photo.id)?.file).toBe(photo.file);
    // Rien n'arrive tant qu'aucun écran ne la montre : la connexion est comptée.
    expect(here().has(photo.file)).toBe(false);
    show(photo.file);
    await settle();
    expect(here().has(photo.file)).toBe(true);
    expect(lacking.size).toBe(0);
  });

  it('ni une photo privée, ni une vidéo, ni un billet privé', async () => {
    await twoFriends();
    addPhoto(1, { albumId: SECRET });
    addPhoto(2, { kind: 'video', file: 'media/film.mp4', thumbnailFile: 'thumbnails/film.jpg' });
    addTicket();
    await settle();
    expect(server.files.size).toBe(0);
    // Les lignes, elles, sont bien parties : mes autres appareils savent que ces photos existent.
    expect(server.tables.media.size).toBe(2);
    expect(syncState.get()).toMatchObject({ outbox: [], rejectedCount: 0 });
  });

  it('un album rempli AVANT d’être partagé part quand on le partage, et l’iPhone de l’autre n’attend pas', async () => {
    const { bruno } = await twoFriends();
    const photo = addPhoto(1, { albumId: SECRET });
    await settle();
    db.update('albums', SECRET, { visibility: 'group' });
    // La ligne arrive chez Bruno avant le fichier : premier essai raté, et il n'insiste pas.
    withRemote(() => ({ uploadFile: () => Promise.reject(new RemoteFailure('coupure')) }));
    await settle();
    const alice = snapshot();
    await takePhone({ ...bruno, native: true });
    const downloadFile = jest.fn(server.as(BRUNO).downloadFile);
    withRemote(() => ({ downloadFile }));
    await settle();
    expect(db.get('media', photo.id)).toBeDefined();
    expect(downloadFile).toHaveBeenCalledTimes(1);
    const waiting = snapshot(true);

    await takePhone(alice);
    await settle();
    expect(server.files.has(online(photo.file))).toBe(true);
    // Alice renvoie la ligne une fois le fichier déposé : Bruno le redemande tout de suite.
    await takePhone(waiting);
    await settle();
    expect(here().has(photo.file)).toBe(true);
  });

  it('seul dans le voyage, rien ne part ; dès que quelqu’un rejoint, les photos partent', async () => {
    await newPhone(ALICE, 'Alice');
    db.insert('trips', makeTrip({ id: TRIP, name: 'Lyon', memberIds: [ALICE], createdBy: ALICE }));
    db.insert('albums', album(GROUP));
    await shareTripOnline(TRIP, ALICE);
    addPhoto(1);
    await settle();
    expect(server.files.size).toBe(0);
    const link = inviteLink(await createInvite(TRIP, ALICE), TRIP);
    const alice = snapshot();
    await newPhone(BRUNO, 'Bruno');
    await joinTripWithCode(link, BRUNO);
    await settle();
    await takePhone(alice);
    await settle();
    expect(server.files.size).toBe(1);
  });

  it('le billet partagé après coup part, et arrive d’office chez l’autre : il le lui faut sans réseau', async () => {
    const { bruno } = await twoFriends();
    const ticket = addTicket();
    await settle();
    db.update('tickets', ticket.id, { visibility: 'group' });
    await settle();
    expect(server.sealedFiles.has(online('tickets/train.pdf'))).toBe(true);
    await takePhone(bruno);
    await settle();
    expect(here().has('tickets/train.pdf')).toBe(true);
  });

  it('la photo d’un message part aussi', async () => {
    const { bruno } = await twoFriends();
    here().add('chat/quai.jpg');
    db.insert('messages', makeMessage({ id: uuid('c', 1), tripId: TRIP, senderId: ALICE, kind: 'photo', mediaFile: 'chat/quai.jpg', status: 'sent' }));
    await settle();
    await takePhone(bruno);
    show('chat/quai.jpg');
    await settle();
    expect(here().has('chat/quai.jpg')).toBe(true);
  });

  it('un voyage en clair, d’avant le chiffrement : le site n’y dépose rien', async () => {
    server.sealing = false;
    await twoFriends();
    addPhoto(1);
    await settle();
    expect(server.tables.media.size).toBe(1);
    expect(server.files.size).toBe(0);
  });

  it('un iPhone dépose tout comme avant, chiffré, même ce qui est privé', async () => {
    const { alice } = await twoFriends();
    await takePhone({ ...alice, native: true });
    addPhoto(1, { albumId: SECRET });
    await settle();
    expect(server.sealedFiles.has(online('media/1.jpg'))).toBe(true);
  });
});

describe('sans déranger', () => {
  it('un message écrit pendant l’envoi d’un album part après la photo en cours, pas après tout l’album', async () => {
    await twoFriends();
    const sent: string[] = [];
    withRemote((real) => ({
      uploadFile: async (...args) => {
        sent.push(args[1]);
        if (sent.length === 1) db.insert('messages', makeMessage({ id: uuid('c', 1), tripId: TRIP, senderId: ALICE, text: 'On arrive !', status: 'sent' }));
        return real.uploadFile(...args);
      },
      save: (table, row) => {
        if (table === 'messages') sent.push('message');
        return real.save(table, row);
      },
    }));
    [1, 2, 3].forEach((index) => addPhoto(index));
    await settle();
    expect(sent).toEqual(['media/1.jpg', 'message', 'media/2.jpg', 'media/3.jpg']);
    expect(syncState.get().outbox).toEqual([]);
  });

  it('une photo effacée par erreur s’efface aussi en ligne sans attendre la fin de l’album', async () => {
    await twoFriends();
    const mistake = addPhoto(1);
    await settle();
    const order: string[] = [];
    withRemote((real) => ({
      uploadFile: async (...args) => {
        order.push(args[1]);
        if (order.length === 1) db.insert('messages', makeMessage({ id: uuid('c', 1), tripId: TRIP, senderId: ALICE, text: 'Coucou', status: 'sent' }));
        return real.uploadFile(...args);
      },
      deleteByIds: (table, ids) => {
        order.push(`efface ${table}`);
        return real.deleteByIds(table, ids);
      },
    }));
    [2, 3, 4].forEach((index) => addPhoto(index));
    db.remove('media', mistake.id);
    await settle();
    expect(order).toEqual(['media/2.jpg', 'efface media', 'media/3.jpg', 'media/4.jpg']);
  });

  it('une coupure en plein envoi : la photo attend et repart, une seule fois', async () => {
    await twoFriends();
    const sent: string[] = [];
    let cut = true;
    withRemote((real) => ({
      uploadFile: async (...args) => {
        if (cut) throw new RemoteFailure('Failed to fetch');
        sent.push(args[1]);
        return real.uploadFile(...args);
      },
    }));
    addPhoto(1);
    await settle();
    expect(server.tables.media.size).toBe(0);
    cut = false;
    await settle();
    await settle();
    expect(sent).toEqual(['media/1.jpg']);
    expect(server.tables.media.size).toBe(1);
  });

  it('une photo refusée (trop lourde) : la ligne part, l’album le saura, et on n’insiste pas', async () => {
    await twoFriends();
    const uploadFile = jest.fn(() => Promise.reject(new RemoteFailure('file too heavy', null, 413)));
    withRemote(() => ({ uploadFile }));
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    addPhoto(1);
    await settle();
    await settle();
    expect(uploadFile).toHaveBeenCalledTimes(1);
    expect(syncState.get().refusedFiles).toEqual([online('media/1.jpg')]);
    expect(server.tables.media.size).toBe(1);
  });

  it('un fichier que ce navigateur ne sait plus lire ne fait pas repartir la ligne à chaque passage', async () => {
    await twoFriends();
    const saves: string[] = [];
    withRemote((real) => ({
      uploadFile: async () => false,
      save: (table, row) => {
        if (table === 'media') saves.push(String(row.id));
        return real.save(table, row);
      },
    }));
    addPhoto(1);
    await syncNow();
    await syncNow();
    await syncNow();
    expect(saves).toHaveLength(1);
  });

  it('un film attend que ses photos soient parties', async () => {
    await twoFriends();
    const order: string[] = [];
    withRemote((real) => ({
      uploadFile: async (...args) => {
        order.push(args[1]);
        // Un message arrive pendant l'envoi : la deuxième photo attend le passage suivant.
        if (order.length === 1) db.insert('messages', makeMessage({ id: uuid('c', 1), tripId: TRIP, senderId: ALICE, text: 'Coucou', status: 'sent' }));
        return real.uploadFile(...args);
      },
      save: (table, row) => {
        if (table === 'montages') order.push('film');
        return real.save(table, row);
      },
    }));
    const photos = [addPhoto(1), addPhoto(2)];
    const film: Montage = {
      id: uuid('9', 1), createdAt: AT, updatedAt: AT, tripId: TRIP, ownerId: ALICE, visibility: 'group', sharedWith: [], title: 'Film',
      theme: 'summary', mediaIds: photos.map((photo) => photo.id), musicMood: 'chill', templateKey: 'classic', status: 'draft', resultFile: null,
      resultThumbnailFile: null, durationMs: null, sizeBytes: null, sends: [], edit: DEFAULT_MONTAGE_EDIT,
    } as unknown as Montage;
    db.insert('montages', film);
    await settle();
    expect(order).toEqual(['media/1.jpg', 'media/2.jpg', 'film']);
    expect(syncState.get()).toMatchObject({ outbox: [], rejectedCount: 0 });
  });

  it('une photo sortie d’un album puis l’album effacé, pendant un long envoi : la photo n’est pas emportée', async () => {
    await twoFriends();
    const moved = addPhoto(1, { albumId: SECRET });
    await settle();
    withRemote((real) => ({
      uploadFile: async (...args) => {
        // Un message pendant l'envoi : le reste des photos attend le passage suivant.
        if (args[1] === 'media/2.jpg') db.insert('messages', makeMessage({ id: uuid('c', 1), tripId: TRIP, senderId: ALICE, text: 'Coucou', status: 'sent' }));
        return real.uploadFile(...args);
      },
    }));
    addPhoto(2);
    db.update('media', moved.id, { albumId: GROUP });
    db.remove('albums', SECRET);
    await settle();
    expect(db.get('media', moved.id)?.albumId).toBe(GROUP);
    expect(server.tables.media.has(moved.id)).toBe(true);
    expect(server.tables.albums.has(SECRET)).toBe(false);
  });
});

describe('ce qui arrive sur le site', () => {
  it('ma photo venue de mon iPhone n’est pas renvoyée depuis le site', async () => {
    const { alice } = await twoFriends();
    const photo = addPhoto(1);
    await settle();
    // Le même compte, dans un autre navigateur : il connaît la ligne, pas le fichier.
    server.phoneFiles[ALICE] = new Set();
    await takePhone(alice);
    await settle();
    show(photo.file);
    const uploadFile = jest.fn();
    withRemote(() => ({ uploadFile }));
    await settle();
    expect(here().has(photo.file)).toBe(true);
    expect(uploadFile).not.toHaveBeenCalled();
  });

  it('pas encore en ligne : l’écran le sait ; la photo arrive dès que l’auteur l’a déposée', async () => {
    const { alice, bruno } = await twoFriends();
    withRemote(() => ({ uploadFile: () => Promise.reject(new RemoteFailure('trop lourde', null, 413)) }));
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const photo = addPhoto(1);
    await settle();
    await takePhone(bruno);
    await settle();
    show(photo.file);
    await settle();
    expect([...lacking]).toEqual([photo.file]);
    expect(alice.sync.uploadedFiles).toEqual([]);
  });

  it('un écran qui demande une photo n’attend pas le prochain passage', async () => {
    const { bruno } = await twoFriends();
    const photo = addPhoto(1);
    await settle();
    await takePhone(bruno);
    await settle();
    startSync();
    await settleForTests();
    show(photo.file);
    await settleForTests();
    expect(here().has(photo.file)).toBe(true);
  });

  it('retirée du partage pendant qu’elle arrive : elle ne reste pas ici', async () => {
    const { bruno } = await twoFriends();
    const photo = addPhoto(1);
    await settle();
    await takePhone(bruno);
    await settle();
    const dropped = jest.spyOn(filesModule, 'deleteFile').mockResolvedValue(undefined);
    withRemote((real) => ({
      downloadFile: async (...args) => {
        const got = await real.downloadFile(...args);
        db.applyRemote({ table: 'media', op: 'delete', id: photo.id, row: null, at: AT });
        return got;
      },
    }));
    show(photo.file);
    await settle();
    expect(dropped).toHaveBeenCalledWith(photo.file);
  });

  it('un voyage qui n’est pas en ligne : personne ne peut l’envoyer, l’écran le dit', async () => {
    await twoFriends();
    show('media/ailleurs.jpg');
    await settle();
    expect([...lacking]).toEqual(['media/ailleurs.jpg']);
  });
});
