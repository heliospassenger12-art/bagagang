/**
 * Tests du service des cartes postales : règles privé / partagé à chaque écriture, pour chaque
 * participant, et cycle de vie des fichiers (copies, effacement de ce qui ne sert plus).
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { setSlotPhoto } from '@/domain/postcardEdit';
import { canView } from '@/domain/permissions';
import { createBlankDesign, postcardDesignFiles, type PostcardDesign } from '@/domain/postcards';
import { makeAlbum, makeTrip } from '@/domain/testing';
import type { ID, MediaItem, User } from '@/domain/types';

import { ServiceError } from './errors';
import { deleteFile, importFile } from './files';
import { captureWithCamera, pickFromLibrary } from './media';
import * as postcards from './postcards';
import { removeMember } from './trips';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => {
  let counter = 0;
  return {
    deleteFile: jest.fn(async () => undefined),
    localUri: jest.fn(async (path: string | null | undefined) => (path ? `file:///app/${path}` : null)),
    // Chaque copie reçoit un nouveau nom dans le dossier demandé.
    importFile: jest.fn(async (_source: string, folder: string, options?: { extension?: string }) => {
      counter += 1;
      return `${folder}/copie-${counter}.${options?.extension ?? 'bin'}`;
    }),
    uriFor: jest.fn((path: string | null | undefined) => (path ? `file:///app/${path}` : null)),
    extensionOf: (name: string, fallback: string) => {
      const match = /\.([a-z0-9]{1,8})$/i.exec(name.split(/[?#]/)[0]);
      return match ? match[1].toLowerCase() : fallback;
    },
  };
});
jest.mock('./media', () => ({
  pickFromLibrary: jest.fn(async () => ({ status: 'cancelled' })),
  captureWithCamera: jest.fn(async () => ({ status: 'cancelled' })),
}));
// Retirer un participant reprogramme les rappels : pas de vraies notifications dans les tests.
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const TRIP = 'trip-1';
const GROUP = { visibility: 'group' as const, sharedWith: [] };
const AT = '2027-05-12T10:00:00.000Z';

const deleteFileMock = deleteFile as jest.MockedFunction<typeof deleteFile>;
const importFileMock = importFile as jest.MockedFunction<typeof importFile>;
const pickMock = pickFromLibrary as jest.MockedFunction<typeof pickFromLibrary>;
const cameraMock = captureWithCamera as jest.MockedFunction<typeof captureWithCamera>;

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

/** Dessin avec des photos déjà copiées dans le dossier des cartes. */
function designWith(...files: string[]): PostcardDesign {
  return files.reduce(
    (design, file, index) => setSlotPhoto(design, index, { file, width: 1600, height: 1200 }),
    createBlankDesign(),
  );
}

function deletedFiles(): string[] {
  return deleteFileMock.mock.calls.map(([file]) => file as string).sort();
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
});

describe('créer une carte', () => {
  it('crée une carte PRIVÉE par défaut, avec un dessin toujours valide', async () => {
    const card = await postcards.createPostcard(TRIP, { title: '  Carte de Rome  ', design: createBlankDesign() }, 'me');
    expect(card).toMatchObject({
      tripId: TRIP,
      title: 'Carte de Rome',
      ownerId: 'me',
      visibility: 'private',
      sharedWith: [],
      frontFile: null,
      backFile: null,
      sends: [],
    });
    expect(card.design).toEqual(createBlankDesign());
    expect(db.get('postcards', card.id)).toEqual(card);
    const trip = db.get('trips', TRIP);
    expect(canView(card, 'me', trip)).toBe(true);
    expect(canView(card, 'lea', trip)).toBe(false);
  });

  it('remet d’aplomb un dessin abîmé au lieu de l’enregistrer tel quel', async () => {
    const broken = { version: 1, front: { layout: 'hexagone', layers: 'oups' } } as unknown as PostcardDesign;
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: broken }, 'me');
    expect(card.design).toEqual(createBlankDesign());
  });

  it('peut être partagée dès la création', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: createBlankDesign(), share: GROUP }, 'lea');
    expect(card).toMatchObject({ ownerId: 'lea', visibility: 'group' });
    expect(canView(card, 'malik', db.get('trips', TRIP))).toBe(true);
  });

  it('refuse une personne extérieure au voyage, un voyage inconnu et un titre vide', async () => {
    const input = { title: 'Carte', design: createBlankDesign() };
    await expectError(postcards.createPostcard(TRIP, input, 'intrus'), 'forbidden');
    await expectError(postcards.createPostcard('ailleurs', input, 'me'), 'not-found');
    await expectError(postcards.createPostcard(TRIP, { ...input, title: '   ' }, 'me'), 'invalid');
    expect(db.list('postcards')).toEqual([]);
  });

  it('coupe un titre trop long', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'x'.repeat(200), design: createBlankDesign() }, 'me');
    expect(card.title).toHaveLength(60);
  });

  it('refuse une photo qui n’est pas une copie faite pour les cartes', async () => {
    // Le fichier d'un album, d'un billet… ne doit jamais se retrouver directement dans une carte.
    await expectError(postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('media/secret.jpg') }, 'me'), 'invalid');
    await expectError(postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/../media/x.jpg') }, 'me'), 'invalid');
    await expectError(postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('file:///ailleurs/x.jpg') }, 'me'), 'invalid');
    // Ni la photo de la carte de quelqu'un d'autre.
    await postcards.createPostcard(TRIP, { title: 'Carte de Léa', design: designWith('postcards/lea.jpg'), share: GROUP }, 'lea');
    await expectError(postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/lea.jpg') }, 'me'), 'invalid');
    expect(db.list('postcards')).toHaveLength(1);
  });
});

describe('modifier une carte', () => {
  it('change le titre et le dessin', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/a.jpg') }, 'me');
    const next = designWith('postcards/a.jpg', 'postcards/b.jpg');
    const updated = await postcards.updatePostcard(card.id, { title: 'Rome en mai', design: next }, 'me');
    expect(updated.title).toBe('Rome en mai');
    expect(postcardDesignFiles(updated.design)).toEqual(['postcards/a.jpg', 'postcards/b.jpg']);
    expect(deleteFileMock).not.toHaveBeenCalled();
    await expectError(postcards.updatePostcard(card.id, { title: ' ' }, 'me'), 'invalid');
    await expectError(postcards.updatePostcard('absente', { title: 'x' }, 'me'), 'not-found');
  });

  it('efface les photos qui ne sont plus dans le dessin', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/a.jpg', 'postcards/b.jpg') }, 'me');
    await postcards.updatePostcard(card.id, { design: designWith('postcards/b.jpg', 'postcards/c.jpg') }, 'me');
    expect(deletedFiles()).toEqual(['postcards/a.jpg']);
  });

  it('oublie les images finales quand le dessin change, pas quand seul le titre change', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/a.jpg') }, 'me');
    await postcards.setPostcardRenders(card.id, { frontFile: 'postcards/recto.jpg', backFile: 'postcards/verso.jpg' }, 'me');
    const renamed = await postcards.updatePostcard(card.id, { title: 'Autre titre', design: designWith('postcards/a.jpg') }, 'me');
    expect(renamed).toMatchObject({ title: 'Autre titre', frontFile: 'postcards/recto.jpg', backFile: 'postcards/verso.jpg' });
    expect(deleteFileMock).not.toHaveBeenCalled();
    const redrawn = await postcards.updatePostcard(card.id, { design: createBlankDesign('portrait') }, 'me');
    expect(redrawn).toMatchObject({ frontFile: null, backFile: null });
    expect(deletedFiles()).toEqual(['postcards/a.jpg', 'postcards/recto.jpg', 'postcards/verso.jpg']);
  });

  it('ne garde pas un fichier encore utilisé par une autre carte', async () => {
    const first = await postcards.createPostcard(TRIP, { title: 'Une', design: designWith('postcards/a.jpg') }, 'me');
    // Cas limite : une vieille donnée où deux cartes pointent vers le même fichier.
    db.insert('postcards', { ...first, id: 'jumelle' });
    await postcards.updatePostcard(first.id, { design: createBlankDesign() }, 'me');
    expect(deleteFileMock).not.toHaveBeenCalled();
    await postcards.deletePostcard('jumelle', 'me');
    expect(deletedFiles()).toEqual(['postcards/a.jpg']);
  });

  it('refuse d’ajouter une photo qui n’est pas une copie faite pour les cartes', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/a.jpg') }, 'me');
    await expectError(postcards.updatePostcard(card.id, { design: designWith('postcards/a.jpg', 'media/x.jpg') }, 'me'), 'invalid');
    const other = await postcards.createPostcard(TRIP, { title: 'Autre', design: designWith('postcards/z.jpg') }, 'me');
    await expectError(postcards.updatePostcard(card.id, { design: designWith('postcards/z.jpg') }, 'me'), 'invalid');
    expect(db.get('postcards', card.id)?.design).toEqual(card.design);
    expect(db.get('postcards', other.id)).toBeDefined();
    expect(deleteFileMock).not.toHaveBeenCalled();
  });

  it('une carte privée est invisible et intouchable pour les autres', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/a.jpg') }, 'me');
    for (const other of ['lea', 'malik', 'intrus']) {
      await expectError(postcards.updatePostcard(card.id, { title: 'Piratée' }, other), 'forbidden');
      await expectError(postcards.updatePostcard(card.id, { design: createBlankDesign() }, other), 'forbidden');
      await expectError(postcards.setPostcardShare(card.id, GROUP, other), 'forbidden');
      await expectError(postcards.duplicatePostcard(card.id, other), 'forbidden');
      await expectError(postcards.setPostcardRenders(card.id, { frontFile: null }, other), 'forbidden');
      await expectError(postcards.deletePostcard(card.id, other), 'forbidden');
    }
    expect(db.get('postcards', card.id)).toEqual(card);
    expect(deleteFileMock).not.toHaveBeenCalled();
    expect(importFileMock).not.toHaveBeenCalled();
  });

  it('partagée, les autres la VOIENT mais seul son auteur la modifie, la duplique ou la supprime', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/a.jpg') }, 'me');
    const shared = await postcards.setPostcardShare(card.id, GROUP, 'me');
    const trip = db.get('trips', TRIP);
    expect(canView(shared, 'lea', trip)).toBe(true);
    expect(canView(shared, 'malik', trip)).toBe(true);
    expect(canView(shared, 'intrus', trip)).toBe(false);
    for (const other of ['lea', 'malik']) {
      await expectError(postcards.updatePostcard(card.id, { title: 'Piratée' }, other), 'forbidden');
      await expectError(postcards.updatePostcard(card.id, { design: createBlankDesign() }, other), 'forbidden');
      await expectError(postcards.setPostcardShare(card.id, { visibility: 'private', sharedWith: [] }, other), 'forbidden');
      await expectError(postcards.duplicatePostcard(card.id, other), 'forbidden');
      await expectError(postcards.deletePostcard(card.id, other), 'forbidden');
    }
    expect(db.get('postcards', card.id)).toEqual(shared);
    expect(deleteFileMock).not.toHaveBeenCalled();
  });
});

describe('partager une carte', () => {
  it('partage avec le groupe, avec certains, puis redevient privée', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: createBlankDesign() }, 'me');
    const trip = db.get('trips', TRIP);
    const some = await postcards.setPostcardShare(card.id, { visibility: 'custom', sharedWith: ['lea', 'intrus', 'me'] }, 'me');
    // Seuls les participants du voyage comptent ; l'auteur est implicite.
    expect(some).toMatchObject({ visibility: 'custom', sharedWith: ['lea'] });
    expect(canView(some, 'lea', trip)).toBe(true);
    expect(canView(some, 'malik', trip)).toBe(false);
    // « Certains » sans personne revient à garder la carte privée.
    expect(await postcards.setPostcardShare(card.id, { visibility: 'custom', sharedWith: [] }, 'me')).toMatchObject({ visibility: 'private' });
    expect(await postcards.setPostcardShare(card.id, GROUP, 'me')).toMatchObject({ visibility: 'group', sharedWith: [] });
    const back = await postcards.setPostcardShare(card.id, { visibility: 'private', sharedWith: [] }, 'me');
    expect(canView(back, 'lea', trip)).toBe(false);
    await expectError(postcards.setPostcardShare('absente', GROUP, 'me'), 'not-found');
  });
});

describe('auteur retiré du voyage', () => {
  it('ses cartes partagées lui restent : personne n’en hérite, les autres gardent la lecture seule', async () => {
    const forGroup = await postcards.createPostcard(TRIP, { title: 'Pour maman', design: designWith('postcards/lea.jpg'), share: GROUP }, 'lea');
    await postcards.recordPostcardSend(forGroup.id, { recipientName: 'Maman', channel: 'message' }, 'lea');
    const forMalik = await postcards.createPostcard(
      TRIP,
      { title: 'Pour Malik', design: createBlankDesign(), share: { visibility: 'custom', sharedWith: ['malik'] } },
      'lea',
    );
    const secret = await postcards.createPostcard(TRIP, { title: 'Secret', design: createBlankDesign() }, 'lea');
    const before = db.get('postcards', forGroup.id);

    // Le créateur du voyage (« me ») retire Léa : avant la correction, il devenait propriétaire de ses cartes.
    await removeMember(TRIP, 'lea', 'me');
    const trip = db.get('trips', TRIP);

    expect(db.get('postcards', forGroup.id)).toEqual(before);
    expect(db.get('postcards', forGroup.id)).toMatchObject({ ownerId: 'lea', visibility: 'group' });
    expect(db.get('postcards', forGroup.id)?.sends.map((send) => send.recipientName)).toEqual(['Maman']);
    expect(db.get('postcards', forMalik.id)).toMatchObject({ ownerId: 'lea', visibility: 'custom', sharedWith: ['malik'] });
    expect(db.get('postcards', secret.id)).toMatchObject({ ownerId: 'lea', visibility: 'private' });
    // Toujours visibles de ceux qui les voyaient, en lecture seule.
    expect(canView(db.get('postcards', forGroup.id)!, 'me', trip)).toBe(true);
    expect(canView(db.get('postcards', forGroup.id)!, 'malik', trip)).toBe(true);
    expect(canView(db.get('postcards', forMalik.id)!, 'malik', trip)).toBe(true);
    expect(canView(db.get('postcards', forMalik.id)!, 'me', trip)).toBe(false);
    expect(canView(db.get('postcards', secret.id)!, 'me', trip)).toBe(false);

    jest.clearAllMocks();
    for (const other of ['me', 'malik']) {
      await expectError(postcards.updatePostcard(forGroup.id, { title: 'Réécrite' }, other), 'forbidden');
      await expectError(postcards.updatePostcard(forGroup.id, { design: createBlankDesign() }, other), 'forbidden');
      await expectError(postcards.recordPostcardSend(forGroup.id, { recipientName: 'Inconnu', channel: 'message' }, other), 'forbidden');
      await expectError(postcards.removePostcardSend(forGroup.id, before!.sends[0].id, other), 'forbidden');
      await expectError(postcards.duplicatePostcard(forGroup.id, other), 'forbidden');
      await expectError(postcards.setPostcardShare(forGroup.id, { visibility: 'private', sharedWith: [] }, other), 'forbidden');
      await expectError(postcards.setPostcardRenders(forGroup.id, { frontFile: null }, other), 'forbidden');
      await expectError(postcards.deletePostcard(forGroup.id, other), 'forbidden');
      await expectError(postcards.updatePostcard(forMalik.id, { title: 'Réécrite' }, other), 'forbidden');
    }
    expect(db.get('postcards', forGroup.id)).toEqual(before);
    expect(importFileMock).not.toHaveBeenCalled();
    expect(deleteFileMock).not.toHaveBeenCalled();
  });
});

describe('supprimer une carte', () => {
  it('supprime la carte, ses photos et ses images finales', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/a.jpg', 'postcards/b.jpg') }, 'me');
    await postcards.setPostcardRenders(card.id, { frontFile: 'postcards/recto.jpg' }, 'me');
    const other = await postcards.createPostcard(TRIP, { title: 'Autre', design: designWith('postcards/c.jpg') }, 'me');
    await postcards.deletePostcard(card.id, 'me');
    expect(db.get('postcards', card.id)).toBeUndefined();
    expect(db.get('postcards', other.id)).toBeDefined();
    expect(deletedFiles()).toEqual(['postcards/a.jpg', 'postcards/b.jpg', 'postcards/recto.jpg']);
    await expectError(postcards.deletePostcard(card.id, 'me'), 'not-found');
  });
});

describe('dupliquer une carte', () => {
  it('copie le dessin ET les fichiers ; la copie est privée et jamais envoyée', async () => {
    const card = await postcards.createPostcard(
      TRIP,
      { title: 'Carte', design: designWith('postcards/a.jpg', 'postcards/b.png'), share: GROUP },
      'me',
    );
    db.update('postcards', card.id, {
      frontFile: 'postcards/recto.jpg',
      sends: [{ id: 's1', recipientName: 'Mamie', channel: 'message', sentAt: AT }],
    });
    const copy = await postcards.duplicatePostcard(card.id, 'me', { title: 'Copie de Carte' });
    expect(copy.id).not.toBe(card.id);
    expect(copy).toMatchObject({ title: 'Copie de Carte', ownerId: 'me', visibility: 'private', sharedWith: [], frontFile: null, backFile: null, sends: [] });
    // De nouveaux fichiers, avec la même extension, copiés depuis les originaux.
    const files = postcardDesignFiles(copy.design);
    expect(files).toHaveLength(2);
    expect(files[0]).toMatch(/^postcards\/copie-\d+\.jpg$/);
    expect(files[1]).toMatch(/^postcards\/copie-\d+\.png$/);
    expect(importFileMock).toHaveBeenCalledWith('file:///app/postcards/a.jpg', 'postcards', { extension: 'jpg' });
    expect(importFileMock).toHaveBeenCalledWith('file:///app/postcards/b.png', 'postcards', { extension: 'png' });
    // Le reste du dessin est identique.
    expect({ ...copy.design, front: { ...copy.design.front, photos: [] } }).toEqual({ ...card.design, front: { ...card.design.front, photos: [] } });
    // Supprimer la copie n'abîme pas l'originale.
    await postcards.deletePostcard(copy.id, 'me');
    expect(deletedFiles()).toEqual(files.slice().sort());
    expect(db.get('postcards', card.id)).toBeDefined();
  });

  it('garde le titre d’origine si aucun n’est donné, et retire une photo dont le fichier a disparu', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/a.jpg', 'postcards/b.jpg') }, 'me');
    importFileMock.mockRejectedValueOnce(new Error('fichier absent'));
    const copy = await postcards.duplicatePostcard(card.id, 'me');
    expect(copy.title).toBe('Carte');
    expect(copy.design.front.photos[0].photo).toBeNull();
    expect(copy.design.front.photos[1].photo?.file).toMatch(/^postcards\/copie-/);
  });

  it('refuse une carte inconnue', async () => {
    await expectError(postcards.duplicatePostcard('absente', 'me'), 'not-found');
  });
});

describe('images finales', () => {
  it('enregistre et remplace les images, en effaçant l’ancienne', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: createBlankDesign() }, 'me');
    await postcards.setPostcardRenders(card.id, { frontFile: 'postcards/r1.jpg' }, 'me');
    const next = await postcards.setPostcardRenders(card.id, { frontFile: 'postcards/r2.jpg', backFile: 'postcards/v1.jpg' }, 'me');
    expect(next).toMatchObject({ frontFile: 'postcards/r2.jpg', backFile: 'postcards/v1.jpg' });
    expect(deletedFiles()).toEqual(['postcards/r1.jpg']);
    // Même valeur : rien à faire.
    expect(await postcards.setPostcardRenders(card.id, { frontFile: 'postcards/r2.jpg' }, 'me')).toEqual(next);
    await expectError(postcards.setPostcardRenders(card.id, { frontFile: 'media/x.jpg' }, 'me'), 'invalid');
  });
});

describe('photo prise dans un album', () => {
  beforeEach(() => {
    db.insert('albums', makeAlbum({ id: 'mien', ownerId: 'me', visibility: 'private' }));
    db.insert('albums', makeAlbum({ id: 'commun', ownerId: 'me', visibility: 'group' }));
    db.insert('albums', makeAlbum({ id: 'prive-lea', ownerId: 'lea', visibility: 'private' }));
    db.insert('albums', makeAlbum({ id: 'lea-malik', ownerId: 'lea', visibility: 'custom', sharedWith: ['malik'] }));
    db.insert('media', media('m-mien', 'mien', 'me'));
    db.insert('media', media('m-commun-lea', 'commun', 'lea', { width: 900, height: 1200, file: 'media/lea.heic' }));
    db.insert('media', media('m-prive-lea', 'prive-lea', 'lea'));
    db.insert('media', media('m-lea-malik', 'lea-malik', 'lea'));
    db.insert('media', media('m-video', 'commun', 'me', { kind: 'video', file: 'media/film.mp4' }));
  });

  it('copie sa propre photo dans le dossier des cartes, sans toucher à l’originale', async () => {
    const result = await postcards.importPostcardPhotoFromMedia(TRIP, 'm-mien', 'me');
    expect(result).toEqual({
      photo: { file: expect.stringMatching(/^postcards\/copie-\d+\.jpg$/), width: 1600, height: 1200 },
      needsAuthorConsent: false,
      authorId: 'me',
    });
    expect(importFileMock).toHaveBeenCalledWith('file:///app/media/m-mien.jpg', 'postcards', { extension: 'jpg' });
    expect(db.get('media', 'm-mien')?.file).toBe('media/m-mien.jpg');
    expect(deleteFileMock).not.toHaveBeenCalled();
    // La copie peut être enregistrée dans une carte.
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith(result.photo.file) }, 'me');
    expect(postcardDesignFiles(card.design)).toEqual([result.photo.file]);
  });

  it('la photo d’un autre, dans un album partagé, demande son accord', async () => {
    const result = await postcards.importPostcardPhotoFromMedia(TRIP, 'm-commun-lea', 'me', { authorConsent: true });
    expect(result).toMatchObject({ needsAuthorConsent: true, authorId: 'lea' });
    // L'auteur reste noté sur la photo : le rappel suit la carte.
    expect(result.photo).toEqual({ file: expect.stringMatching(/\.heic$/), width: 900, height: 1200, authorId: 'lea' });
    // Léa, elle, n'a besoin de l'accord de personne pour sa propre photo.
    expect(await postcards.importPostcardPhotoFromMedia(TRIP, 'm-commun-lea', 'lea')).toMatchObject({ needsAuthorConsent: false });
  });

  it('la photo d’un autre sans accord déclaré : needs-author, et rien n’est copié', async () => {
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-commun-lea', 'me'), 'needs-author');
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-commun-lea', 'me', {}), 'needs-author');
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-commun-lea', 'me', { authorConsent: false }), 'needs-author');
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-lea-malik', 'malik'), 'needs-author');
    expect(importFileMock).not.toHaveBeenCalled();
    // Sa propre photo : aucune déclaration à faire.
    expect(await postcards.importPostcardPhotoFromMedia(TRIP, 'm-mien', 'me')).toMatchObject({ needsAuthorConsent: false });
    // Un accord déclaré ne déverrouille JAMAIS l'album privé d'un autre.
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-prive-lea', 'me', { authorConsent: true }), 'forbidden');
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-lea-malik', 'me', { authorConsent: true }), 'forbidden');
    expect(importFileMock).toHaveBeenCalledTimes(1);
  });

  it('refuse une photo que l’on ne voit pas (album privé ou partagé à d’autres)', async () => {
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-prive-lea', 'me'), 'forbidden');
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-lea-malik', 'me'), 'forbidden');
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-mien', 'lea'), 'forbidden');
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-commun-lea', 'intrus'), 'forbidden');
    expect(importFileMock).not.toHaveBeenCalled();
    // Malik, lui, voit l'album que Léa partage avec lui.
    expect(await postcards.importPostcardPhotoFromMedia(TRIP, 'm-lea-malik', 'malik', { authorConsent: true })).toMatchObject({
      needsAuthorConsent: true,
      authorId: 'lea',
    });
  });

  it('refuse une vidéo, un média inconnu, un média d’un autre voyage ou sans album', async () => {
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-video', 'me'), 'invalid');
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'absent', 'me'), 'not-found');
    db.insert('trips', makeTrip({ id: 'trip-2', memberIds: ['me'] }));
    await expectError(postcards.importPostcardPhotoFromMedia('trip-2', 'm-mien', 'me'), 'not-found');
    db.insert('media', media('m-orphelin', 'album-disparu', 'me'));
    await expectError(postcards.importPostcardPhotoFromMedia(TRIP, 'm-orphelin', 'me'), 'forbidden');
    expect(importFileMock).not.toHaveBeenCalled();
  });
});

describe('photos posées d’office sur une nouvelle carte', () => {
  beforeEach(() => {
    db.insert('albums', makeAlbum({ id: 'mien', tripId: TRIP, ownerId: 'me', visibility: 'private' }));
    db.insert('albums', makeAlbum({ id: 'commun', tripId: TRIP, ownerId: 'lea', visibility: 'group' }));
    db.insert('albums', makeAlbum({ id: 'prive-lea', tripId: TRIP, ownerId: 'lea', visibility: 'private' }));
    db.insert('media', media('m-mien', 'mien', 'me', { takenAt: '2027-05-13T10:00:00.000Z' }));
    db.insert('media', media('m-commun-moi', 'commun', 'me', { takenAt: '2027-05-12T10:00:00.000Z' }));
    db.insert('media', media('m-commun-lea', 'commun', 'lea', { takenAt: '2027-05-14T10:00:00.000Z' }));
    db.insert('media', media('m-prive-lea', 'prive-lea', 'lea'));
  });

  it('copie seulement ses propres photos, sans demander d’accord à personne', async () => {
    const photos = await postcards.importDefaultPostcardPhotos(TRIP, 'me', 4);
    expect(photos).toHaveLength(2);
    expect(photos.every((photo) => /^postcards\//.test(photo.file) && !photo.authorId)).toBe(true);
    expect(importFileMock.mock.calls.map(([source]) => source)).toEqual([
      'file:///app/media/m-mien.jpg',
      'file:///app/media/m-commun-moi.jpg',
    ]);
  });

  it('respecte le nombre d’emplacements demandé', async () => {
    expect(await postcards.importDefaultPostcardPhotos(TRIP, 'me', 1)).toHaveLength(1);
    expect(await postcards.importDefaultPostcardPhotos(TRIP, 'me', 0)).toEqual([]);
  });

  it('sans photo à soi : rien n’est copié, la carte reste sans photo', async () => {
    expect(await postcards.importDefaultPostcardPhotos(TRIP, 'malik', 4)).toEqual([]);
    expect(importFileMock).not.toHaveBeenCalled();
  });

  it('refuse une personne hors du voyage', async () => {
    await expectError(postcards.importDefaultPostcardPhotos(TRIP, 'intrus', 4), 'forbidden');
    expect(importFileMock).not.toHaveBeenCalled();
  });
});

describe('photo venue de la photothèque, de l’appareil photo ou d’un fichier', () => {
  const imported = (file: string, kind: 'photo' | 'video' = 'photo') => ({
    kind,
    file,
    thumbnailFile: kind === 'video' ? 'thumbnails/v.jpg' : null,
    width: 4000,
    height: 3000,
    durationMs: null,
    sizeBytes: 1,
    takenAt: AT,
  });

  it('ouvre la photothèque pour des photos seulement, rangées dans le dossier des cartes', async () => {
    pickMock.mockResolvedValueOnce({ status: 'ok', items: [imported('postcards/p1.jpg')] });
    const result = await postcards.pickPostcardPhotos(TRIP, 'me');
    expect(pickMock).toHaveBeenCalledWith({ allowVideos: false, multiple: false, limit: 1, folder: 'postcards' });
    expect(result).toEqual({ status: 'ok', photos: [{ file: 'postcards/p1.jpg', width: 4000, height: 3000 }] });
  });

  it('accepte plusieurs photos à la fois, dans la limite des emplacements', async () => {
    pickMock.mockResolvedValueOnce({ status: 'ok', items: [imported('postcards/p1.jpg'), imported('postcards/p2.jpg')] });
    const result = await postcards.pickPostcardPhotos(TRIP, 'me', 99);
    expect(pickMock).toHaveBeenCalledWith({ allowVideos: false, multiple: true, limit: 6, folder: 'postcards' });
    expect(result).toMatchObject({ status: 'ok', photos: [{ file: 'postcards/p1.jpg' }, { file: 'postcards/p2.jpg' }] });
  });

  it('écarte une vidéo reçue par erreur et efface sa copie', async () => {
    pickMock.mockResolvedValueOnce({ status: 'ok', items: [imported('postcards/v.mp4', 'video')] });
    expect(await postcards.pickPostcardPhotos(TRIP, 'me')).toEqual({ status: 'cancelled' });
    expect(deletedFiles()).toEqual(['postcards/v.mp4', 'thumbnails/v.jpg']);
  });

  it('transmet annulation, refus et indisponibilité sans lever d’erreur', async () => {
    expect(await postcards.pickPostcardPhotos(TRIP, 'me')).toEqual({ status: 'cancelled' });
    cameraMock.mockResolvedValueOnce({ status: 'denied', canAskAgain: false });
    expect(await postcards.capturePostcardPhoto(TRIP, 'me')).toEqual({ status: 'denied', canAskAgain: false });
    cameraMock.mockResolvedValueOnce({ status: 'unavailable' });
    expect(await postcards.capturePostcardPhoto(TRIP, 'me')).toEqual({ status: 'unavailable' });
    cameraMock.mockResolvedValueOnce({ status: 'error', message: 'détail technique' });
    expect(await postcards.capturePostcardPhoto(TRIP, 'me')).toEqual({ status: 'error' });
    cameraMock.mockResolvedValueOnce({ status: 'ok', items: [imported('postcards/photo.jpg')] });
    expect(await postcards.capturePostcardPhoto(TRIP, 'me')).toMatchObject({ status: 'ok', photos: [{ file: 'postcards/photo.jpg' }] });
    expect(cameraMock).toHaveBeenLastCalledWith({ mode: 'photo', folder: 'postcards' });
  });

  it('refuse une personne extérieure au voyage avant même d’ouvrir quoi que ce soit', async () => {
    await expectError(postcards.pickPostcardPhotos(TRIP, 'intrus'), 'forbidden');
    await expectError(postcards.capturePostcardPhoto(TRIP, 'intrus'), 'forbidden');
    await expectError(postcards.importPostcardPhotoFromUri(TRIP, 'file:///tmp/x.jpg', null, 'intrus'), 'forbidden');
    expect(pickMock).not.toHaveBeenCalled();
    expect(cameraMock).not.toHaveBeenCalled();
    expect(importFileMock).not.toHaveBeenCalled();
  });

  it('copie une image depuis une adresse de fichier', async () => {
    const photo = await postcards.importPostcardPhotoFromUri(TRIP, 'file:///tmp/Photo.PNG?x=1', { width: 800.4, height: 600 }, 'me');
    expect(photo).toEqual({ file: expect.stringMatching(/^postcards\/copie-\d+\.png$/), width: 800, height: 600 });
    expect(await postcards.importPostcardPhotoFromUri(TRIP, 'file:///tmp/sans-extension', null, 'me')).toMatchObject({ width: 0, height: 0 });
    await expectError(postcards.importPostcardPhotoFromUri(TRIP, '   ', null, 'me'), 'invalid');
  });
});

describe('photos abandonnées', () => {
  it('efface les copies non gardées, jamais un fichier encore utilisé ni un fichier d’un autre dossier', async () => {
    const card = await postcards.createPostcard(TRIP, { title: 'Carte', design: designWith('postcards/garde.jpg') }, 'me');
    await postcards.setPostcardRenders(card.id, { backFile: 'postcards/verso.jpg' }, 'me');
    await postcards.discardPostcardFiles([
      'postcards/garde.jpg',
      'postcards/verso.jpg',
      'postcards/abandon.jpg',
      'postcards/abandon.jpg',
      'media/album.jpg',
      'tickets/billet.pdf',
      'postcards/../media/x.jpg',
    ]);
    expect(deletedFiles()).toEqual(['postcards/abandon.jpg']);
  });
});
