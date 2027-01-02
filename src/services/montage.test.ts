/**
 * Tests du service des mini-montages : règles privé / partagé à chaque écriture, pour chaque
 * participant, fuite impossible d'un média privé par un montage partagé, et « pont » avec CapCut
 * (envoi vers Photos, ouverture de l'app, retour de la vidéo) avec des modules natifs simulés.
 */
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { MAX_MONTAGE_MEDIA, visibleMontageMedia } from '@/domain/montage';
import { DEFAULT_MONTAGE_EDIT, applyMontageStyle, setClipEdit } from '@/domain/montageEdit';
import { canView } from '@/domain/permissions';
import { makeAlbum, makeTrip } from '@/domain/testing';
import type { ID, MediaItem, Montage, User } from '@/domain/types';

import { ServiceError } from './errors';
import { copyToCache, deleteFile, importFile } from './files';
import { saveToPhotoLibrary } from './media';
import { eraseLocationInCopy } from './locationFreeCopy';
import * as montages from './montage';
import { canUseSheet, openPhotosSheet, readForSheet } from './photosSheet';
import { shareFile } from './share';
import { removeMember } from './trips';
import * as webApp from './webApp';

const mockRequestPermissions = jest.fn();
const mockAlbumGet = jest.fn();
const mockAlbumCreate = jest.fn();
const mockAssetCreate = jest.fn();
const mockGenerateThumbnails = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => {
  let counter = 0;
  return {
    deleteFile: jest.fn(async () => undefined),
    // Chaque copie reçoit un nouveau nom dans le dossier demandé.
    importFile: jest.fn(async (_source: string, folder: string, options?: { extension?: string }) => {
      counter += 1;
      return `${folder}/copie-${counter}.${options?.extension ?? 'bin'}`;
    }),
    uriFor: jest.fn((path: string | null | undefined) => (path ? `file:///app/${path}` : null)),
    isFleeting: (path: string) => path.startsWith('blob:'),
    copyToCache: jest.fn(async (_path: string, name: string) => `file:///cache/${name}`),
    extensionOf: (name: string, fallback: string) => {
      const match = /\.([a-z0-9]{1,8})$/i.exec(name.split(/[?#]/)[0]);
      return match ? match[1].toLowerCase() : fallback;
    },
  };
});
jest.mock('./media', () => ({
  saveToPhotoLibrary: jest.fn(async (paths: string[]) => ({ status: 'ok', saved: paths.length, failed: 0 })),
}));
jest.mock('./locationFreeCopy', () => ({ eraseLocationInCopy: jest.fn(async () => undefined) }));
jest.mock('./share', () => ({
  shareFile: jest.fn(async () => ({ status: 'shared' })),
}));
jest.mock('./photosSheet', () => ({
  canUseSheet: jest.fn(() => true),
  readForSheet: jest.fn(async (paths: string[]) => paths.map((path) => (path.includes('illisible') ? null : { name: path }))),
  openPhotosSheet: jest.fn(async () => 'shared'),
}));
// Retirer un participant reprogramme les rappels : pas de vraies notifications dans les tests.
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  UIImagePickerPreferredAssetRepresentationMode: { Current: 'current' },
}));
jest.mock('expo-linking', () => ({
  openURL: jest.fn(async () => true),
  canOpenURL: jest.fn(async () => false),
}));
jest.mock('expo-file-system', () => ({
  File: class {
    exists = false;
    delete() {}
  },
}));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({
      renderAsync: async () => ({
        saveAsync: async () => ({ uri: 'file:///cache/ImageManipulator/vignette.jpg', width: 640, height: 360 }),
        release: jest.fn(),
      }),
      release: jest.fn(),
    }),
  },
}));
jest.mock('expo-video', () => ({
  createVideoPlayer: () => ({
    muted: false,
    replaceAsync: jest.fn(async () => undefined),
    generateThumbnailsAsync: (...args: unknown[]) => mockGenerateThumbnails(...args),
    release: jest.fn(),
  }),
}));
jest.mock('expo-media-library', () => ({
  requestPermissionsAsync: (...args: unknown[]) => mockRequestPermissions(...args),
  Album: {
    get: (...args: unknown[]) => mockAlbumGet(...args),
    create: (...args: unknown[]) => mockAlbumCreate(...args),
  },
  Asset: { create: (...args: unknown[]) => mockAssetCreate(...args) },
}));

const TRIP = 'trip-1';
const GROUP = { visibility: 'group' as const, sharedWith: [] };
const AT = '2027-05-12T10:00:00.000Z';

const deleteFileMock = deleteFile as jest.MockedFunction<typeof deleteFile>;
const importFileMock = importFile as jest.MockedFunction<typeof importFile>;
const copyToCacheMock = copyToCache as jest.MockedFunction<typeof copyToCache>;
const saveMock = saveToPhotoLibrary as jest.MockedFunction<typeof saveToPhotoLibrary>;
const shareFileMock = shareFile as jest.MockedFunction<typeof shareFile>;
const canUseSheetMock = canUseSheet as jest.MockedFunction<typeof canUseSheet>;
const openSheetMock = openPhotosSheet as jest.MockedFunction<typeof openPhotosSheet>;
const readForSheetMock = readForSheet as jest.MockedFunction<typeof readForSheet>;
const launchLibrary = ImagePicker.launchImageLibraryAsync as jest.Mock;
const openURL = Linking.openURL as jest.Mock;
const canOpenURL = Linking.canOpenURL as jest.Mock;

function user(id: ID, isSimulated: boolean): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

function media(id: ID, albumId: ID, authorId: ID, overrides: Partial<MediaItem> = {}): MediaItem {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: TRIP,
    albumId,
    kind: 'photo',
    file: `media/${id}.jpg`,
    thumbnailFile: null,
    width: 1600,
    height: 1200,
    durationMs: null,
    sizeBytes: null,
    authorId,
    takenAt: AT,
    favoriteBy: [],
    ...overrides,
  };
}

function deletedFiles(): string[] {
  return deleteFileMock.mock.calls.map(([file]) => file).filter((file): file is string => !!file).sort();
}

function row(id: ID): Montage {
  const found = db.get('montages', id);
  if (!found) throw new Error(`montage ${id} introuvable`);
  return found;
}

/** Ce qu'une personne voit de la sélection d'un montage, avec les lignes réelles de la base. */
function seenBy(montage: Montage, userId: ID) {
  const trip = db.get('trips', montage.tripId);
  if (!trip) throw new Error('voyage introuvable');
  const result = visibleMontageMedia({
    mediaIds: montage.mediaIds,
    media: db.list('media'),
    albums: db.list('albums'),
    userId,
    trip,
  });
  return { ids: result.items.map((item) => item.id), unavailable: result.unavailable };
}

beforeEach(() => {
  jest.clearAllMocks();
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true, simulateReplies: false });
  db.insert('users', user('me', false));
  db.insert('users', user('lea', true));
  db.insert('users', user('malik', true));
  db.insert('users', user('intrus', false));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik'] }));
  db.insert('trips', makeTrip({ id: 'trip-2', memberIds: ['me'] }));

  // Albums : le mien (privé), celui du groupe (créé par Léa), celui de Léa (privé), un autre voyage.
  db.insert('albums', makeAlbum({ id: 'a-mine', ownerId: 'me', visibility: 'private' }));
  db.insert('albums', makeAlbum({ id: 'a-group', ownerId: 'lea', visibility: 'group' }));
  db.insert('albums', makeAlbum({ id: 'a-lea', ownerId: 'lea', visibility: 'private' }));
  db.insert('albums', makeAlbum({ id: 'a-other-trip', tripId: 'trip-2', ownerId: 'me' }));
  db.insert('media', media('mine-1', 'a-mine', 'me'));
  db.insert('media', media('mine-2', 'a-mine', 'me', { kind: 'video', file: 'media/mine-2.mp4', durationMs: 6000 }));
  db.insert('media', media('group-me', 'a-group', 'me'));
  db.insert('media', media('group-lea', 'a-group', 'lea'));
  db.insert('media', media('lea-private', 'a-lea', 'lea'));
  db.insert('media', media('elsewhere', 'a-other-trip', 'me', { tripId: 'trip-2' }));

  mockRequestPermissions.mockResolvedValue({ granted: true, canAskAgain: true, accessPrivileges: 'all' });
  mockAlbumGet.mockResolvedValue(null);
  mockAlbumCreate.mockResolvedValue({ id: 'album-photos' });
  mockAssetCreate.mockResolvedValue({ id: 'asset' });
  mockGenerateThumbnails.mockResolvedValue([{ release: jest.fn() }]);
  openURL.mockResolvedValue(true);
});

// ---------------------------------------------------------------------------
describe('créer un montage', () => {
  it('crée un montage PRIVÉ par défaut, en brouillon, au format vertical', async () => {
    const created = await montages.createMontage(TRIP, { title: '  Souvenirs   de Rome ', intro: ' Rome · mai 2027 ' }, 'me');
    expect(created).toMatchObject({
      tripId: TRIP,
      title: 'Souvenirs de Rome',
      intro: 'Rome · mai 2027',
      format: '9:16',
      mediaIds: [],
      status: 'draft',
      exportedAt: null,
      resultFile: null,
      ownerId: 'me',
      visibility: 'private',
      sharedWith: [],
    });
    expect(db.get('montages', created.id)).toEqual(created);
    const trip = db.get('trips', TRIP);
    expect(canView(created, 'me', trip)).toBe(true);
    expect(canView(created, 'lea', trip)).toBe(false);
    expect(canView(created, 'malik', trip)).toBe(false);
  });

  it('refuse quelqu’un qui ne participe pas au voyage', async () => {
    await expectError(montages.createMontage(TRIP, { title: 'Film' }, 'intrus'), 'forbidden');
    expect(db.list('montages')).toHaveLength(0);
  });

  it('refuse un titre vide, un format inconnu, un voyage inconnu', async () => {
    await expectError(montages.createMontage(TRIP, { title: '   ' }, 'me'), 'invalid');
    await expectError(
      montages.createMontage(TRIP, { title: 'Film', format: '4:5' as unknown as '1:1' }, 'me'),
      'invalid',
    );
    await expectError(montages.createMontage('inconnu', { title: 'Film' }, 'me'), 'not-found');
  });

  it('accepte mes médias, même d’un album privé à moi, sans doublon et dans l’ordre', async () => {
    const created = await montages.createMontage(
      TRIP,
      { title: 'Film', format: '16:9', mediaIds: ['mine-2', 'mine-1', 'mine-2', 'group-me'] },
      'me',
    );
    expect(created.mediaIds).toEqual(['mine-2', 'mine-1', 'group-me']);
    expect(created.format).toBe('16:9');
  });

  it('demande l’accord déclaré pour le média d’un autre (album partagé)', async () => {
    await expectError(montages.createMontage(TRIP, { title: 'Film', mediaIds: ['group-lea'] }, 'me'), 'needs-author');
    const created = await montages.createMontage(
      TRIP,
      { title: 'Film', mediaIds: ['group-lea'], authorConsent: true },
      'me',
    );
    expect(created.mediaIds).toEqual(['group-lea']);
  });

  it('refuse TOUJOURS le média privé d’un autre, même en déclarant un accord', async () => {
    await expectError(
      montages.createMontage(TRIP, { title: 'Film', mediaIds: ['lea-private'], authorConsent: true }, 'me'),
      'forbidden',
    );
    // Malik ne voit pas mon album privé.
    await expectError(
      montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1'], authorConsent: true }, 'malik'),
      'forbidden',
    );
    expect(db.list('montages')).toHaveLength(0);
  });

  it('refuse un média d’un autre voyage, un média inconnu, et plus de 30 médias', async () => {
    await expectError(montages.createMontage(TRIP, { title: 'Film', mediaIds: ['elsewhere'] }, 'me'), 'forbidden');
    await expectError(montages.createMontage(TRIP, { title: 'Film', mediaIds: ['fantome'] }, 'me'), 'forbidden');
    const many = Array.from({ length: MAX_MONTAGE_MEDIA + 1 }, (_, index) => {
      db.insert('media', media(`extra-${index}`, 'a-mine', 'me'));
      return `extra-${index}`;
    });
    await expectError(montages.createMontage(TRIP, { title: 'Film', mediaIds: many }, 'me'), 'invalid');
    const atLimit = await montages.createMontage(TRIP, { title: 'Film', mediaIds: many.slice(0, MAX_MONTAGE_MEDIA) }, 'me');
    expect(atLimit.mediaIds).toHaveLength(MAX_MONTAGE_MEDIA);
  });
});

// ---------------------------------------------------------------------------
describe('modifier un montage', () => {
  it('seul l’auteur modifie le titre, le format et le carton, même si le montage est partagé', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', share: GROUP }, 'me');
    await expectError(montages.updateMontage(created.id, { title: 'Piraté' }, 'lea'), 'forbidden');
    await expectError(montages.updateMontage(created.id, { title: 'Piraté' }, 'intrus'), 'forbidden');
    const updated = await montages.updateMontage(created.id, { title: ' Rome en famille ', format: '1:1', intro: ' Mai ' }, 'me');
    expect(updated).toMatchObject({ title: 'Rome en famille', format: '1:1', intro: 'Mai' });
    await expectError(montages.updateMontage(created.id, { title: '  ' }, 'me'), 'invalid');
    await expectError(montages.updateMontage('inconnu', { title: 'x' }, 'me'), 'not-found');
  });

  it('seul l’auteur change la sélection', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', share: GROUP, mediaIds: ['group-me'] }, 'me');
    await expectError(montages.setMontageMedia(created.id, [], 'lea'), 'forbidden');
    await expectError(montages.setMontageMedia(created.id, ['group-lea'], 'lea'), 'forbidden');
    expect(row(created.id).mediaIds).toEqual(['group-me']);
  });

  it('change l’ordre, retire et ajoute des médias', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1', 'mine-2', 'group-me'] }, 'me');
    const reordered = await montages.setMontageMedia(created.id, ['group-me', 'mine-1'], 'me');
    expect(reordered.mediaIds).toEqual(['group-me', 'mine-1']);
    const emptied = await montages.setMontageMedia(created.id, [], 'me');
    expect(emptied.mediaIds).toEqual([]);
  });

  it('applique les mêmes contrôles qu’à la création : visible, diffusable, du voyage', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    await expectError(montages.setMontageMedia(created.id, ['lea-private'], 'me', { authorConsent: true }), 'forbidden');
    await expectError(montages.setMontageMedia(created.id, ['elsewhere'], 'me'), 'forbidden');
    await expectError(montages.setMontageMedia(created.id, ['fantome'], 'me'), 'forbidden');
    await expectError(montages.setMontageMedia(created.id, ['group-lea'], 'me'), 'needs-author');
    expect(row(created.id).mediaIds).toEqual([]);
  });

  it('ne redemande pas l’accord pour un média déjà dans le montage, mais le demande pour un nouveau', async () => {
    db.insert('media', media('group-malik', 'a-group', 'malik'));
    const created = await montages.createMontage(
      TRIP,
      { title: 'Film', mediaIds: ['group-lea', 'mine-1'], authorConsent: true },
      'me',
    );
    // Simple changement d'ordre : pas de nouvelle déclaration.
    const reordered = await montages.setMontageMedia(created.id, ['mine-1', 'group-lea'], 'me');
    expect(reordered.mediaIds).toEqual(['mine-1', 'group-lea']);
    // Ajout de la photo de Malik : il faut son accord.
    await expectError(montages.setMontageMedia(created.id, ['mine-1', 'group-lea', 'group-malik'], 'me'), 'needs-author');
    const withMalik = await montages.setMontageMedia(created.id, ['mine-1', 'group-lea', 'group-malik'], 'me', {
      authorConsent: true,
    });
    expect(withMalik.mediaIds).toEqual(['mine-1', 'group-lea', 'group-malik']);
  });

  it('un montage envoyé vers Photos redevient brouillon si la sélection change', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1', 'mine-2'] }, 'me');
    await montages.markExported(created.id, 'me', { albumName: 'BagaGang – Film' });
    const same = await montages.setMontageMedia(created.id, ['mine-1', 'mine-2'], 'me');
    expect(same).toMatchObject({ status: 'exported', exportAlbumName: 'BagaGang – Film' });
    expect(same.exportedAt).not.toBeNull();
    const changed = await montages.setMontageMedia(created.id, ['mine-2', 'mine-1'], 'me');
    expect(changed).toMatchObject({ status: 'draft', exportedAt: null, exportAlbumName: null });
  });

  it('un montage terminé le reste quand la sélection change', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1'] }, 'me');
    await montages.attachResult(created.id, { file: 'montages/final.mp4' }, 'me');
    const changed = await montages.setMontageMedia(created.id, [], 'me');
    expect(changed).toMatchObject({ status: 'done', resultFile: 'montages/final.mp4' });
  });
});

// ---------------------------------------------------------------------------
describe('partager un montage', () => {
  it('seul l’auteur change le partage', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    await expectError(montages.setMontageShare(created.id, GROUP, 'lea'), 'forbidden');
    await expectError(montages.setMontageShare('inconnu', GROUP, 'me'), 'not-found');
    expect(row(created.id).visibility).toBe('private');
  });

  it('partagé au groupe : tous les participants le voient, pas les autres', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    const shared = await montages.setMontageShare(created.id, GROUP, 'me');
    const trip = db.get('trips', TRIP);
    expect(canView(shared, 'lea', trip)).toBe(true);
    expect(canView(shared, 'malik', trip)).toBe(true);
    expect(canView(shared, 'intrus', trip)).toBe(false);
    const back = await montages.setMontageShare(created.id, { visibility: 'private', sharedWith: [] }, 'me');
    expect(canView(back, 'lea', trip)).toBe(false);
  });

  it('partagé à certains : seuls eux le voient, et un partage sans personne reste privé', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    const custom = await montages.setMontageShare(created.id, { visibility: 'custom', sharedWith: ['lea', 'intrus', 'me'] }, 'me');
    expect(custom).toMatchObject({ visibility: 'custom', sharedWith: ['lea'] });
    const trip = db.get('trips', TRIP);
    expect(canView(custom, 'lea', trip)).toBe(true);
    expect(canView(custom, 'malik', trip)).toBe(false);
    const nobody = await montages.setMontageShare(created.id, { visibility: 'custom', sharedWith: [] }, 'me');
    expect(nobody).toMatchObject({ visibility: 'private', sharedWith: [] });
  });

  it('un montage partagé ne fait JAMAIS fuiter un média privé : chacun ne voit que ses médias visibles', async () => {
    const created = await montages.createMontage(
      TRIP,
      { title: 'Film', mediaIds: ['mine-1', 'group-lea', 'mine-2', 'group-me'], authorConsent: true, share: GROUP },
      'me',
    );
    // Moi : toute la sélection.
    expect(seenBy(created, 'me')).toEqual({ ids: ['mine-1', 'group-lea', 'mine-2', 'group-me'], unavailable: 0 });
    // Léa et Malik voient le montage, mais pas les médias de mon album privé.
    expect(seenBy(created, 'lea')).toEqual({ ids: ['group-lea', 'group-me'], unavailable: 2 });
    expect(seenBy(created, 'malik')).toEqual({ ids: ['group-lea', 'group-me'], unavailable: 2 });
    expect(seenBy(created, 'intrus')).toEqual({ ids: [], unavailable: 4 });
  });

  it('un média supprimé ou devenu invisible pour l’auteur est ignoré, et compté', async () => {
    const created = await montages.createMontage(
      TRIP,
      { title: 'Film', mediaIds: ['mine-1', 'group-lea', 'group-me'], authorConsent: true },
      'me',
    );
    // Léa repasse l'album du groupe en privé, et je supprime une de mes photos.
    db.update('albums', 'a-group', { visibility: 'private' });
    db.remove('media', 'mine-1');
    expect(seenBy(row(created.id), 'me')).toEqual({ ids: [], unavailable: 3 });
    // Léa, elle, voit toujours les photos de SON album.
    await montages.setMontageShare(created.id, GROUP, 'me');
    expect(seenBy(row(created.id), 'lea')).toEqual({ ids: ['group-lea', 'group-me'], unavailable: 1 });
  });
});

// ---------------------------------------------------------------------------
describe('vidéo terminée', () => {
  it('seul l’auteur attache la vidéo ; le montage passe à « terminé »', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', share: GROUP }, 'me');
    await expectError(montages.attachResult(created.id, { file: 'montages/v.mp4' }, 'lea'), 'forbidden');
    const done = await montages.attachResult(
      created.id,
      { file: 'montages/v.mp4', thumbnailFile: 'montages/v.jpg', durationMs: 42_300.4 },
      'me',
    );
    expect(done).toMatchObject({
      status: 'done',
      resultFile: 'montages/v.mp4',
      resultThumbnailFile: 'montages/v.jpg',
      resultDurationMs: 42_300,
    });
    expect(deletedFiles()).toEqual([]);
  });

  it('remplacer la vidéo efface les anciens fichiers', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    await montages.attachResult(created.id, { file: 'montages/v1.mp4', thumbnailFile: 'montages/v1.jpg' }, 'me');
    const replaced = await montages.attachResult(created.id, { file: 'montages/v2.mp4' }, 'me');
    expect(replaced).toMatchObject({ resultFile: 'montages/v2.mp4', resultThumbnailFile: null, resultDurationMs: null });
    expect(deletedFiles()).toEqual(['montages/v1.jpg', 'montages/v1.mp4']);
  });

  it('refuse un fichier hors du dossier des montages ou déjà utilisé par un autre montage', async () => {
    const first = await montages.createMontage(TRIP, { title: 'Film 1' }, 'me');
    const second = await montages.createMontage(TRIP, { title: 'Film 2' }, 'me');
    await montages.attachResult(first.id, { file: 'montages/v1.mp4' }, 'me');
    await expectError(montages.attachResult(second.id, { file: 'media/mine-2.mp4' }, 'me'), 'invalid');
    await expectError(montages.attachResult(second.id, { file: 'montages/../media/x.mp4' }, 'me'), 'invalid');
    await expectError(montages.attachResult(second.id, { file: 'file:///ailleurs/x.mp4' }, 'me'), 'invalid');
    await expectError(montages.attachResult(second.id, { file: 'montages/v1.mp4' }, 'me'), 'invalid');
    await expectError(montages.attachResult(second.id, { file: '  ' }, 'me'), 'invalid');
    expect(row(second.id)).toMatchObject({ status: 'draft', resultFile: null });
  });

  it('note l’envoi vers Photos (auteur seulement) sans faire reculer un montage terminé', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', share: GROUP }, 'me');
    await expectError(montages.markExported(created.id, 'lea'), 'forbidden');
    const exported = await montages.markExported(created.id, 'me', { albumName: 'BagaGang – Film' });
    expect(exported).toMatchObject({ status: 'exported', exportAlbumName: 'BagaGang – Film' });
    expect(exported.exportedAt).not.toBeNull();
    await montages.attachResult(created.id, { file: 'montages/v.mp4' }, 'me');
    const again = await montages.markExported(created.id, 'me');
    expect(again).toMatchObject({ status: 'done', exportAlbumName: null });
  });

  it('supprimer : auteur seulement, la vidéo est effacée, les albums ne sont pas touchés', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', share: GROUP, mediaIds: ['mine-1'] }, 'me');
    await montages.attachResult(created.id, { file: 'montages/v.mp4', thumbnailFile: 'montages/v.jpg' }, 'me');
    await expectError(montages.deleteMontage(created.id, 'lea'), 'forbidden');
    expect(db.get('montages', created.id)).toBeDefined();
    await montages.deleteMontage(created.id, 'me');
    expect(db.get('montages', created.id)).toBeUndefined();
    expect(deletedFiles()).toEqual(['montages/v.jpg', 'montages/v.mp4']);
    expect(db.get('media', 'mine-1')).toBeDefined();
    await expectError(montages.deleteMontage(created.id, 'me'), 'not-found');
  });

  it('partager ou enregistrer la vidéo : il faut voir le montage, et l’accord de l’auteur si ce n’est pas le sien', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film de Rome' }, 'me');
    await expectError(montages.shareMontageVideo(created.id, 'me'), 'invalid'); // pas encore de vidéo
    await montages.attachResult(created.id, { file: 'montages/v.mov' }, 'me');

    // Montage privé : personne d'autre ne peut sortir la vidéo.
    await expectError(montages.shareMontageVideo(created.id, 'lea', { authorConsent: true }), 'forbidden');
    await expectError(montages.saveMontageVideoToPhotos(created.id, 'lea', { authorConsent: true }), 'forbidden');

    // L'auteur partage sans rien déclarer, sous un nom lisible.
    await expect(montages.shareMontageVideo(created.id, 'me')).resolves.toEqual({ status: 'shared' });
    expect(copyToCacheMock).toHaveBeenCalledWith('montages/v.mov', 'Film de Rome.mov');
    expect(shareFileMock).toHaveBeenCalledWith(
      { uri: 'file:///cache/Film de Rome.mov', mimeType: 'video/quicktime', fileName: 'Film de Rome.mov' },
      { dialogTitle: 'Film de Rome' },
    );
    await expect(montages.saveMontageVideoToPhotos(created.id, 'me')).resolves.toMatchObject({ status: 'ok', saved: 1 });
    expect(saveMock).toHaveBeenLastCalledWith(['montages/v.mov']);

    // Position cachée impossible à effacer, ou copie impossible : rien ne part, jamais le fichier de l'app à la place.
    shareFileMock.mockClear();
    jest.mocked(eraseLocationInCopy).mockRejectedValueOnce(new Error('disque plein'));
    await expect(montages.shareMontageVideo(created.id, 'me')).resolves.toEqual({ status: 'error', message: 'disque plein' });
    copyToCacheMock.mockRejectedValueOnce(new Error('plus de place'));
    await expect(montages.shareMontageVideo(created.id, 'me')).resolves.toEqual({ status: 'error', message: 'plus de place' });
    expect(shareFileMock).not.toHaveBeenCalled();

    // Partagé au groupe : Léa doit déclarer avoir mon accord.
    await montages.setMontageShare(created.id, GROUP, 'me');
    shareFileMock.mockClear();
    saveMock.mockClear();
    await expectError(montages.shareMontageVideo(created.id, 'lea'), 'needs-author');
    await expectError(montages.saveMontageVideoToPhotos(created.id, 'lea'), 'needs-author');
    expect(shareFileMock).not.toHaveBeenCalled();
    expect(saveMock).not.toHaveBeenCalled();
    await expect(montages.shareMontageVideo(created.id, 'lea', { authorConsent: true })).resolves.toEqual({ status: 'shared' });
    await expect(montages.saveMontageVideoToPhotos(created.id, 'lea', { authorConsent: true })).resolves.toMatchObject({
      status: 'ok',
    });
    await expectError(montages.shareMontageVideo(created.id, 'intrus', { authorConsent: true }), 'forbidden');
  });

  it('auteur retiré du voyage : son montage lui reste, sa vidéo ne sort qu’avec son accord', async () => {
    db.insert('media', media('group-malik', 'a-group', 'malik'));
    const hers = await montages.createMontage(
      TRIP,
      { title: 'Film de Léa', mediaIds: ['group-lea', 'group-malik'], authorConsent: true, share: GROUP },
      'lea',
    );
    await montages.attachResult(hers.id, { file: 'montages/lea.mp4', thumbnailFile: 'montages/lea.jpg' }, 'lea');
    const forMalik = await montages.createMontage(
      TRIP,
      { title: 'Pour Malik', share: { visibility: 'custom', sharedWith: ['malik'] } },
      'lea',
    );
    const before = row(hers.id);

    // « me » a créé le voyage : avant la correction, il héritait du montage et sortait la vidéo sans accord.
    await removeMember(TRIP, 'lea', 'me');
    expect(row(hers.id)).toEqual(before);
    expect(row(hers.id)).toMatchObject({ ownerId: 'lea', visibility: 'group' });
    expect(row(forMalik.id)).toMatchObject({ ownerId: 'lea', visibility: 'custom', sharedWith: ['malik'] });
    const trip = db.get('trips', TRIP);
    expect(canView(row(hers.id), 'me', trip)).toBe(true);
    expect(canView(row(forMalik.id), 'malik', trip)).toBe(true);

    jest.clearAllMocks();
    for (const other of ['me', 'malik']) {
      // Sortir la vidéo de Léa sans accord : refusé, rien ne part.
      await expectError(montages.shareMontageVideo(hers.id, other), 'needs-author');
      await expectError(montages.saveMontageVideoToPhotos(hers.id, other), 'needs-author');
      // Tout ce qui est réservé à l'auteur reste refusé.
      await expectError(montages.sendMontageToPhotos(hers.id, other), 'forbidden');
      await expectError(montages.updateMontage(hers.id, { title: 'Repris' }, other), 'forbidden');
      await expectError(montages.setMontageMedia(hers.id, ['group-lea'], other), 'forbidden');
      await expectError(montages.setMontageShare(hers.id, { visibility: 'private', sharedWith: [] }, other), 'forbidden');
      await expectError(montages.attachResult(hers.id, { file: 'montages/autre.mp4' }, other), 'forbidden');
      await expectError(montages.markExported(hers.id, other), 'forbidden');
      await expectError(montages.deleteMontage(hers.id, other), 'forbidden');
    }
    expect(shareFileMock).not.toHaveBeenCalled();
    expect(saveMock).not.toHaveBeenCalled();
    expect(mockAssetCreate).not.toHaveBeenCalled();
    expect(deleteFileMock).not.toHaveBeenCalled();
    expect(row(hers.id)).toEqual(before);
    // Avec l'accord déclaré, comme pour tout montage d'un autre.
    await expect(montages.shareMontageVideo(hers.id, 'me', { authorConsent: true })).resolves.toEqual({ status: 'shared' });
  });
});

// ---------------------------------------------------------------------------
describe('envoyer la sélection dans Photos', () => {
  async function ready(mediaIds: ID[] = ['mine-2', 'mine-1', 'group-lea']): Promise<Montage> {
    return montages.createMontage(TRIP, { title: 'Souvenirs de Rome', mediaIds, authorConsent: true, share: GROUP }, 'me');
  }

  it('seul l’auteur envoie ; rien ne part sinon', async () => {
    const created = await ready();
    await expectError(montages.sendMontageToPhotos(created.id, 'lea'), 'forbidden');
    await expectError(montages.sendMontageToPhotos('inconnu', 'me'), 'not-found');
    expect(mockRequestPermissions).not.toHaveBeenCalled();
    expect(mockAlbumCreate).not.toHaveBeenCalled();
    expect(saveMock).not.toHaveBeenCalled();
  });

  it('crée l’album « BagaGang – titre » et y ajoute les médias dans l’ordre du montage', async () => {
    const created = await ready();
    const progress: [number, number][] = [];
    const outcome = await montages.sendMontageToPhotos(created.id, 'me', (done, total) => progress.push([done, total]));
    expect(outcome).toEqual({ status: 'album', albumName: 'BagaGang – Souvenirs de Rome', saved: 3, failed: 0, skipped: 0 });
    // Accès complet demandé (lecture + écriture) : indispensable pour créer un album.
    expect(mockRequestPermissions).toHaveBeenCalledWith(false);
    expect(mockAlbumCreate).toHaveBeenCalledTimes(1);
    expect(mockAlbumCreate).toHaveBeenCalledWith('BagaGang – Souvenirs de Rome', ['file:///app/media/mine-2.mp4'], false);
    expect(mockAssetCreate.mock.calls).toEqual([
      ['file:///app/media/mine-1.jpg', { id: 'album-photos' }],
      ['file:///app/media/group-lea.jpg', { id: 'album-photos' }],
    ]);
    expect(progress).toEqual([
      [1, 3],
      [2, 3],
      [3, 3],
    ]);
    expect(row(created.id)).toMatchObject({ status: 'exported', exportAlbumName: 'BagaGang – Souvenirs de Rome' });
    expect(saveMock).not.toHaveBeenCalled();
  });

  it('nouvel envoi : vide l’album existant puis le remplit avec la sélection actuelle', async () => {
    const created = await ready(['mine-1', 'mine-2']);
    const removeAssets = jest.fn(async () => undefined);
    const existing = { id: 'album-existant', getAssets: jest.fn(async () => [{ id: 'ancien' }]), removeAssets };
    mockAlbumGet.mockResolvedValue(existing);
    const outcome = await montages.sendMontageToPhotos(created.id, 'me');
    expect(outcome).toMatchObject({ status: 'album', saved: 2 });
    expect(removeAssets).toHaveBeenCalledWith([{ id: 'ancien' }]);
    expect(mockAlbumCreate).not.toHaveBeenCalled();
    expect(mockAssetCreate.mock.calls.map(([uri]) => uri)).toEqual([
      'file:///app/media/mine-1.jpg',
      'file:///app/media/mine-2.mp4',
    ]);
  });

  it('accès limité à la photothèque : enregistrement simple dans Photos, sans album', async () => {
    const created = await ready(['mine-1', 'mine-2']);
    mockRequestPermissions.mockResolvedValue({ granted: true, canAskAgain: true, accessPrivileges: 'limited' });
    const outcome = await montages.sendMontageToPhotos(created.id, 'me');
    expect(outcome).toEqual({ status: 'library', saved: 2, failed: 0, skipped: 0 });
    expect(mockAlbumCreate).not.toHaveBeenCalled();
    expect(saveMock).toHaveBeenCalledWith(['media/mine-1.jpg', 'media/mine-2.mp4'], undefined);
    expect(row(created.id)).toMatchObject({ status: 'exported', exportAlbumName: null });
  });

  it('création de l’album refusée par le téléphone : même repli, en le signalant', async () => {
    const created = await ready(['mine-1', 'mine-2']);
    mockAlbumCreate.mockRejectedValue(new Error('album refusé'));
    const outcome = await montages.sendMontageToPhotos(created.id, 'me');
    expect(outcome).toMatchObject({ status: 'library', saved: 2 });
    expect(mockAlbumCreate).toHaveBeenCalledTimes(1);
    expect(saveMock).toHaveBeenCalledTimes(1);
  });

  it('demande de permission impossible (Expo Go sur Android) : repli sans planter', async () => {
    const created = await ready(['mine-1']);
    mockRequestPermissions.mockRejectedValue(new Error('Expo Go'));
    const outcome = await montages.sendMontageToPhotos(created.id, 'me');
    expect(outcome).toMatchObject({ status: 'library', saved: 1 });
  });

  it('accès refusé : rien n’est envoyé et le montage reste un brouillon', async () => {
    const created = await ready(['mine-1']);
    mockRequestPermissions.mockResolvedValue({ granted: false, canAskAgain: false, accessPrivileges: 'none' });
    saveMock.mockResolvedValueOnce({ status: 'denied', saved: 0, failed: 1 });
    await expect(montages.sendMontageToPhotos(created.id, 'me')).resolves.toEqual({ status: 'denied' });
    expect(row(created.id)).toMatchObject({ status: 'draft', exportedAt: null });
  });

  it('un média devenu invisible ou supprimé ne part pas, et il est compté', async () => {
    const created = await ready(['mine-1', 'group-lea', 'mine-2']);
    db.update('albums', 'a-group', { visibility: 'private' }); // Léa reprend son album
    db.remove('media', 'mine-2');
    const outcome = await montages.sendMontageToPhotos(created.id, 'me');
    expect(outcome).toEqual({ status: 'album', albumName: 'BagaGang – Souvenirs de Rome', saved: 1, failed: 0, skipped: 2 });
    const sent = [...mockAlbumCreate.mock.calls.map(([, uris]) => uris[0]), ...mockAssetCreate.mock.calls.map(([uri]) => uri)];
    expect(sent).toEqual(['file:///app/media/mine-1.jpg']);
  });

  it('sélection vide ou entièrement indisponible : rien à envoyer', async () => {
    const empty = await montages.createMontage(TRIP, { title: 'Vide' }, 'me');
    await expect(montages.sendMontageToPhotos(empty.id, 'me')).resolves.toEqual({ status: 'empty', skipped: 0 });
    const created = await ready(['group-lea']);
    db.update('albums', 'a-group', { visibility: 'private' });
    await expect(montages.sendMontageToPhotos(created.id, 'me')).resolves.toEqual({ status: 'empty', skipped: 1 });
    expect(mockRequestPermissions).not.toHaveBeenCalled();
  });

  it('aucun fichier enregistré : échec annoncé, le montage reste un brouillon', async () => {
    const created = await ready(['mine-1']);
    mockAlbumGet.mockResolvedValue({ id: 'album-existant', getAssets: async () => [], removeAssets: jest.fn() });
    mockAssetCreate.mockRejectedValue(new Error('disque plein'));
    await expect(montages.sendMontageToPhotos(created.id, 'me')).resolves.toEqual({ status: 'failed', skipped: 0 });
    expect(row(created.id).status).toBe('draft');
  });

});

// ---------------------------------------------------------------------------
describe('depuis le site : la feuille de partage du téléphone', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
  });
  afterEach(() => jest.restoreAllMocks());
  const film = (mediaIds: ID[]) => montages.createMontage(TRIP, { title: 'Rome', mediaIds, authorConsent: true, share: GROUP }, 'me');
  const names = () => openSheetMock.mock.calls[0][0].map((file) => file.name);
  async function prepared(montageId: ID, options?: montages.SendToPhotosOptions): Promise<montages.ReadyForPhotos> {
    const outcome = await montages.sendMontageToPhotos(montageId, 'me', undefined, options);
    if (outcome.status !== 'ready') throw new Error(outcome.status);
    return outcome;
  }

  it('sans feuille de partage (ordinateur) : indisponible, rien n’est lu', async () => {
    const created = await film(['mine-1']);
    canUseSheetMock.mockReturnValueOnce(false);
    await expect(montages.sendMontageToPhotos(created.id, 'me')).resolves.toEqual({ status: 'unavailable' });
    expect(readForSheetMock).not.toHaveBeenCalled();
    expect(mockRequestPermissions).not.toHaveBeenCalled();
    expect(row(created.id).status).toBe('draft');
  });

  it('prépare sans rien sortir ; au second toucher, les médias partent dans l’ordre et le montage le retient', async () => {
    const created = await film(['mine-2', 'mine-1', 'group-lea']);
    const ready = await prepared(created.id);
    expect(ready).toMatchObject({ failed: 0, skipped: 0 });
    expect(openSheetMock).not.toHaveBeenCalled();
    expect(row(created.id).status).toBe('draft');
    await expect(montages.savePreparedMedia(created.id, 'me', ready)).resolves.toEqual({ status: 'sheet', saved: 3, failed: 0, skipped: 0 });
    expect(names()).toEqual(['media/mine-2.mp4', 'media/mine-1.jpg', 'media/group-lea.jpg']);
    expect(row(created.id)).toMatchObject({ status: 'exported', exportAlbumName: null });
  });

  it('demande l’accord pour la photo d’un autre, et n’ouvre la feuille qu’à l’auteur du montage', async () => {
    const created = await film(['mine-1']);
    await expectError(montages.sendMontageToPhotos(created.id, 'me', undefined, { mediaIds: ['group-lea'] }), 'needs-author');
    await expectError(montages.sendMontageToPhotos(created.id, 'me', undefined, { mediaIds: ['lea-private'], authorConsent: true }), 'forbidden');
    const ready = await prepared(created.id, { mediaIds: ['group-lea'], authorConsent: true });
    await expectError(montages.savePreparedMedia(created.id, 'lea', ready), 'forbidden');
    expect(openSheetMock).not.toHaveBeenCalled();
  });

  it('une photo reprise par son auteur entre les deux touchers ne sort pas', async () => {
    const created = await film(['mine-1', 'group-lea']);
    const ready = await prepared(created.id);
    db.update('albums', 'a-group', { visibility: 'private' });
    await expect(montages.savePreparedMedia(created.id, 'me', ready)).resolves.toEqual({ status: 'sheet', saved: 1, failed: 0, skipped: 1 });
    expect(names()).toEqual(['media/mine-1.jpg']);
    const only = await prepared((await film(['mine-1'])).id);
    db.remove('media', 'mine-1');
    openSheetMock.mockClear();
    await expect(montages.savePreparedMedia(created.id, 'me', only)).resolves.toEqual({ status: 'empty', skipped: 1 });
    expect(openSheetMock).not.toHaveBeenCalled();
  });

  it('feuille refermée : tout reste prêt ; refusée : on le dit, le montage reste un brouillon', async () => {
    db.insert('media', media('illisible', 'a-mine', 'me'));
    const created = await film(['mine-1', 'illisible']);
    const ready = await prepared(created.id);
    expect(ready).toMatchObject({ failed: 1, files: [{ mediaId: 'mine-1' }] });
    openSheetMock.mockResolvedValueOnce('dismissed');
    await expect(montages.savePreparedMedia(created.id, 'me', ready)).resolves.toEqual(ready);
    openSheetMock.mockResolvedValueOnce('error');
    await expect(montages.savePreparedMedia(created.id, 'me', ready)).resolves.toEqual({ status: 'failed', skipped: 0 });
    expect(row(created.id).status).toBe('draft');
    await expect(montages.sendMontageToPhotos((await film(['illisible'])).id, 'me')).resolves.toEqual({ status: 'failed', skipped: 0 });
  });

  it('une vidéo que le navigateur ne peut pas garder n’est pas rangée, et l’ancienne reste', async () => {
    const created = await film(['mine-1']);
    await montages.attachResult(created.id, { file: 'montages/avant.mp4' }, 'me');
    deleteFileMock.mockClear();
    launchLibrary.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'blob:https://site/abc', type: 'video', fileName: 'film.mp4' }] });
    importFileMock.mockResolvedValueOnce('blob:https://site/abc');
    await expect(montages.importResultVideo(created.id, 'me')).resolves.toEqual({ status: 'not-kept' });
    expect(row(created.id).resultFile).toBe('montages/avant.mp4');
    expect(deletedFiles()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
describe('ouvrir CapCut', () => {
  it('tente d’ouvrir l’app sans jamais interroger canOpenURL', async () => {
    await expect(montages.openCapCut()).resolves.toBe(true);
    expect(openURL).toHaveBeenCalledWith('capcut://');
    expect(canOpenURL).not.toHaveBeenCalled();
  });

  it('renvoie false si l’app ne s’ouvre pas (non installée)', async () => {
    openURL.mockRejectedValueOnce(new Error('aucune app'));
    await expect(montages.openCapCut()).resolves.toBe(false);
  });

  it('dans un navigateur : rien à ouvrir', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    try {
      await expect(montages.openCapCut()).resolves.toBe(false);
    } finally {
      platform.restore();
    }
    expect(openURL).not.toHaveBeenCalled();
  });

  it('ouvre la page de téléchargement de l’App Store sur iPhone', async () => {
    await expect(montages.openCapCutStore()).resolves.toBe(true);
    expect(openURL).toHaveBeenCalledWith('https://apps.apple.com/app/id1500855883');
  });

  it('depuis le site, sur Android : la page web de Google Play', async () => {
    const android = jest.spyOn(webApp, 'siteOnAndroid').mockReturnValue(true);
    await expect(montages.openCapCutStore()).resolves.toBe(true);
    expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/play\.google\.com\//));
    android.mockRestore();
  });

  it('sur Android : Google Play, puis sa page web si l’app Play ne répond pas', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android');
    try {
      openURL.mockRejectedValueOnce(new Error('pas de Play Store'));
      await expect(montages.openCapCutStore()).resolves.toBe(true);
      expect(openURL.mock.calls.map(([url]) => url)).toEqual([
        'market://details?id=com.lemon.lvoverseas',
        'https://play.google.com/store/apps/details?id=com.lemon.lvoverseas',
      ]);
      openURL.mockRejectedValue(new Error('rien'));
      await expect(montages.openCapCutStore()).resolves.toBe(false);
    } finally {
      platform.restore();
    }
  });
});

// ---------------------------------------------------------------------------
describe('rapporter la vidéo', () => {
  const video = {
    uri: 'file:///cache/ImagePicker/export.mov',
    type: 'video' as const,
    width: 1080,
    height: 1920,
    duration: 31_500,
    fileName: 'export.mov',
    mimeType: 'video/quicktime',
  };

  it('vérifie le droit AVANT d’ouvrir la photothèque', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', share: GROUP }, 'me');
    await expectError(montages.importResultVideo(created.id, 'lea'), 'forbidden');
    await expectError(montages.importResultVideo('inconnu', 'me'), 'not-found');
    expect(launchLibrary).not.toHaveBeenCalled();
  });

  it('ne propose que des vidéos, copie le fichier dans « montages », crée la vignette et termine le montage', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    launchLibrary.mockResolvedValue({ canceled: false, assets: [video] });
    const outcome = await montages.importResultVideo(created.id, 'me');
    expect(launchLibrary).toHaveBeenCalledWith(
      expect.objectContaining({ mediaTypes: ['videos'], allowsMultipleSelection: false }),
    );
    expect(outcome.status).toBe('ok');
    expect(importFileMock.mock.calls.map(([source, folder, options]) => [source, folder, options?.extension])).toEqual([
      ['file:///cache/ImagePicker/export.mov', 'montages', 'mov'],
      ['file:///cache/ImageManipulator/vignette.jpg', 'montages', 'jpg'],
    ]);
    const saved = row(created.id);
    expect(saved).toMatchObject({ status: 'done', resultDurationMs: 31_500 });
    expect(saved.resultFile).toMatch(/^montages\/copie-\d+\.mov$/);
    expect(saved.resultThumbnailFile).toMatch(/^montages\/copie-\d+\.jpg$/);
    expect(deletedFiles()).toEqual([]);
  });

  it('sélection annulée : rien ne change', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    launchLibrary.mockResolvedValue({ canceled: true, assets: null });
    await expect(montages.importResultVideo(created.id, 'me')).resolves.toEqual({ status: 'cancelled' });
    expect(importFileMock).not.toHaveBeenCalled();
    expect(row(created.id).status).toBe('draft');
  });

  it('refuse une photo sans rien copier', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    launchLibrary.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///cache/ImagePicker/p.jpg', type: 'image' }] });
    await expect(montages.importResultVideo(created.id, 'me')).resolves.toEqual({ status: 'not-video' });
    expect(importFileMock).not.toHaveBeenCalled();
    expect(row(created.id).resultFile).toBeNull();
  });

  it('vignette impossible : la vidéo est quand même attachée', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    launchLibrary.mockResolvedValue({ canceled: false, assets: [video] });
    mockGenerateThumbnails.mockRejectedValue(new Error('illisible'));
    const outcome = await montages.importResultVideo(created.id, 'me');
    expect(outcome.status).toBe('ok');
    expect(row(created.id)).toMatchObject({ status: 'done', resultThumbnailFile: null });
  });

  it('copie impossible : erreur signalée, aucun fichier ne traîne', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    launchLibrary.mockResolvedValue({ canceled: false, assets: [video] });
    importFileMock.mockRejectedValueOnce(new Error('plus de place'));
    await expect(montages.importResultVideo(created.id, 'me')).resolves.toEqual({ status: 'error', message: 'plus de place' });
    expect(row(created.id)).toMatchObject({ status: 'draft', resultFile: null });
  });

  it('montage supprimé pendant le choix : la copie est effacée', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    launchLibrary.mockImplementation(async () => {
      db.remove('montages', created.id);
      return { canceled: false, assets: [video] };
    });
    await expectError(montages.importResultVideo(created.id, 'me'), 'not-found');
    expect(deletedFiles()).toHaveLength(2);
    expect(deletedFiles().every((file) => file.startsWith('montages/'))).toBe(true);
  });

  it('remplacer la vidéo efface la précédente', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    launchLibrary.mockResolvedValue({ canceled: false, assets: [video] });
    await montages.importResultVideo(created.id, 'me');
    const first = row(created.id);
    await montages.importResultVideo(created.id, 'me');
    const second = row(created.id);
    expect(second.resultFile).not.toBe(first.resultFile);
    expect(deletedFiles()).toEqual([first.resultThumbnailFile, first.resultFile].sort());
  });
});

// ---------------------------------------------------------------------------
describe('réglages du montage joué dans Escale', () => {
  it('un nouveau montage reçoit les réglages par défaut (style « Doux »)', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film' }, 'me');
    expect(created.edit).toEqual(DEFAULT_MONTAGE_EDIT);
  });

  it('seul l’auteur enregistre les réglages, même sur un montage partagé', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1'], share: GROUP }, 'me');
    const wanted = applyMontageStyle(DEFAULT_MONTAGE_EDIT, 'cinema');
    await expectError(montages.updateMontageEdit(created.id, wanted, 'lea'), 'forbidden');
    await expectError(montages.updateMontageEdit(created.id, wanted, 'intrus'), 'forbidden');
    await expectError(montages.updateMontageEdit('inconnu', wanted, 'me'), 'not-found');
    expect(row(created.id).edit).toEqual(DEFAULT_MONTAGE_EDIT);
    const saved = await montages.updateMontageEdit(created.id, wanted, 'me');
    expect(saved.edit).toMatchObject({ styleId: 'cinema', letterbox: true });
  });

  it('remet d’aplomb ce qui est reçu et oublie les réglages d’un média absent du montage', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1'] }, 'me');
    const saved = await montages.updateMontageEdit(
      created.id,
      {
        musicVolume: 12,
        transition: 'feu',
        clips: { 'mine-1': { caption: ' Colisée ' }, 'lea-private': { caption: 'fuite' } },
        capcutMediaIds: ['lea-private'],
      },
      'me',
    );
    expect(saved.edit?.musicVolume).toBe(1);
    expect(saved.edit?.transition).toBe('fade');
    expect(saved.edit?.clips).toEqual({ 'mine-1': { caption: 'Colisée', transition: null, durationMs: null } });
    // Aucune sélection CapCut dans la ligne partagée du montage.
    expect(saved.edit && 'capcutMediaIds' in saved.edit).toBe(false);
    expect(session.get().capcutSelectionByMontage[created.id]).toBeUndefined();
  });

  it('retirer un média de la sélection efface ses réglages', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1', 'group-me'] }, 'me');
    await montages.updateMontageEdit(created.id, setClipEdit(DEFAULT_MONTAGE_EDIT, 'mine-1', { caption: 'Trevi' }), 'me');
    const after = await montages.setMontageMedia(created.id, ['group-me'], 'me');
    expect(after.edit?.clips).toEqual({});
  });
});

describe('export libre vers CapCut', () => {
  it('envoie une sélection libre (au-delà de 30 médias) et la retient', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1'] }, 'me');
    const many = Array.from({ length: MAX_MONTAGE_MEDIA + 5 }, (_, index) => {
      db.insert('media', media(`free-${index}`, 'a-mine', 'me'));
      return `free-${index}`;
    });
    const outcome = await montages.sendMontageToPhotos(created.id, 'me', undefined, { mediaIds: many });
    expect(outcome).toMatchObject({ status: 'album', saved: MAX_MONTAGE_MEDIA + 5 });
    // Retenue sur le téléphone de l'auteur seulement, jamais dans le montage (lu par tous ceux qui le voient).
    expect(session.get().capcutSelectionByMontage[created.id]).toEqual(many);
    expect(JSON.stringify(row(created.id))).not.toContain('free-0');
    // La sélection du montage joué dans Escale ne change pas.
    expect(row(created.id).mediaIds).toEqual(['mine-1']);
  });

  it('demande l’accord pour le média d’un autre et refuse toujours un média privé d’un autre', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['mine-1'] }, 'me');
    await expectError(montages.sendMontageToPhotos(created.id, 'me', undefined, { mediaIds: ['group-lea'] }), 'needs-author');
    await expectError(
      montages.sendMontageToPhotos(created.id, 'me', undefined, { mediaIds: ['lea-private'], authorConsent: true }),
      'forbidden',
    );
    await expectError(montages.sendMontageToPhotos(created.id, 'me', undefined, { mediaIds: ['elsewhere'] }), 'forbidden');
    expect(mockAlbumCreate).not.toHaveBeenCalled();
    expect(session.get().capcutSelectionByMontage[created.id]).toBeUndefined();
    const ok = await montages.sendMontageToPhotos(created.id, 'me', undefined, { mediaIds: ['group-lea'], authorConsent: true });
    expect(ok).toMatchObject({ status: 'album', saved: 1 });
  });

  it('seul l’auteur exporte une sélection libre', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['group-me'], share: GROUP }, 'me');
    await expectError(montages.sendMontageToPhotos(created.id, 'lea', undefined, { mediaIds: ['group-lea'] }), 'forbidden');
    expect(session.get().capcutSelectionByMontage[created.id]).toBeUndefined();
  });

  it('un montage partagé ne laisse lire ni la sélection CapCut ni la légende d’un média caché', async () => {
    const created = await montages.createMontage(TRIP, { title: 'Film', mediaIds: ['group-me'], share: GROUP }, 'me');
    await montages.sendMontageToPhotos(created.id, 'me', undefined, { mediaIds: ['mine-1', 'group-me'] });
    // La ligne partagée (lue par Léa) ne contient pas l'identifiant du média privé choisi pour CapCut.
    expect(JSON.stringify(row(created.id))).not.toContain('mine-1');
    // Une légende posée sur un média absent du montage n'est jamais enregistrée.
    const saved = await montages.updateMontageEdit(
      created.id,
      { clips: { 'group-me': { caption: 'Trevi' }, 'mine-1': { caption: 'secret' } } },
      'me',
    );
    expect(JSON.stringify(saved.edit)).not.toContain('secret');
    // Supprimer le montage oublie aussi la sélection gardée sur le téléphone.
    await montages.deleteMontage(created.id, 'me');
    expect(session.get().capcutSelectionByMontage[created.id]).toBeUndefined();
  });
});
