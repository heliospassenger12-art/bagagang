/**
 * Tests de la sortie des cartes postales : images finales, envoi par message, partage, app Photos,
 * impression, historique des envois et cartes d'exemple.
 *
 * Règle vérifiée pour CHAQUE action : seul l'auteur d'une carte la fait sortir de l'app ; un
 * participant qui la voit (carte partagée) ne peut que la regarder ; le numéro du destinataire
 * n'est jamais enregistré.
 */
import * as Print from 'expo-print';
import * as SMS from 'expo-sms';
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { canView } from '@/domain/permissions';
import { setSlotPhoto, updateBack } from '@/domain/postcardEdit';
import { createBlankDesign, postcardDesignFiles, type PostcardDesign } from '@/domain/postcards';
import { makeTrip } from '@/domain/testing';
import type { ID, Postcard, User } from '@/domain/types';

import { ServiceError } from './errors';
import { copyToCache, deleteFile, fileSize, importFile } from './files';
import { saveToPhotoLibrary } from './media';
import * as delivery from './postcardDelivery';
import * as postcards from './postcards';
import { downloadRecap } from './recapImage';
import { shareFile } from './share';
import { removeMember } from './trips';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => {
  let counter = 0;
  return {
    deleteFile: jest.fn(async () => undefined),
    importFile: jest.fn(async (_source: string, folder: string, options?: { extension?: string }) => {
      counter += 1;
      return `${folder}/copie-${counter}.${options?.extension ?? 'bin'}`;
    }),
    uriFor: jest.fn((path: string | null | undefined) => (path ? `file:///app/${path}` : null)),
    copyToCache: jest.fn(async (_path: string, fileName: string) => `file:///cache/${fileName}`),
    // Par défaut, tout fichier demandé existe (1 Mo).
    fileSize: jest.fn(async () => 1_000_000),
    extensionOf: (name: string, fallback: string) => {
      const match = /\.([a-z0-9]{1,8})$/i.exec(name.split(/[?#]/)[0]);
      return match ? match[1].toLowerCase() : fallback;
    },
  };
});
jest.mock('./media', () => ({
  pickFromLibrary: jest.fn(async () => ({ status: 'cancelled' })),
  captureWithCamera: jest.fn(async () => ({ status: 'cancelled' })),
  saveToPhotoLibrary: jest.fn(async (paths: string[]) => ({ status: 'ok', saved: paths.length, failed: 0 })),
}));
jest.mock('./share', () => ({ shareFile: jest.fn(async () => ({ status: 'shared' })) }));
// Téléchargement : dans un navigateur seulement.
jest.mock('./recapImage', () => ({ downloadRecap: jest.fn(() => false) }));
// Retirer un participant reprogramme les rappels : pas de vraies notifications dans les tests.
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));
jest.mock('expo-sms', () => ({
  isAvailableAsync: jest.fn(async () => true),
  sendSMSAsync: jest.fn(async () => ({ result: 'sent' })),
}));
jest.mock('expo-print', () => ({
  Orientation: { portrait: 'portrait', landscape: 'landscape' },
  printAsync: jest.fn(async () => undefined),
  printToFileAsync: jest.fn(async () => ({ uri: 'file:///cache/Print/abc.pdf', numberOfPages: 1 })),
}));
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : (part as { uri: string }).uri)).join('/');
    }
    get exists() {
      return false;
    }
    get contentUri() {
      return this.uri.replace('file://', 'content://escale');
    }
    delete() {}
    async copy() {}
    async base64() {
      return `B64(${this.uri})`.replace(/[^A-Za-z0-9+/=]/g, '');
    }
  }
  class Directory {
    uri: string;
    exists = true;
    constructor(...parts: unknown[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : (part as { uri: string }).uri)).join('/');
    }
    create() {}
  }
  return { File, Directory, Paths: { cache: { uri: 'file:///cache' }, document: { uri: 'file:///documents' } } };
});
jest.mock('expo-image-manipulator', () => {
  const state = { width: 1748, height: 1240, resize: jest.fn(), saved: 0 };
  return {
    __state: state,
    SaveFormat: { JPEG: 'jpeg', PNG: 'png' },
    ImageManipulator: {
      manipulate: jest.fn(() => ({
        resize: state.resize,
        release: jest.fn(),
        renderAsync: jest.fn(async () => ({
          width: state.width,
          height: state.height,
          release: jest.fn(),
          saveAsync: jest.fn(async () => {
            state.saved += 1;
            return { uri: `file:///cache/ImageManipulator/redimensionnee-${state.saved}.jpg` };
          }),
        })),
      })),
    },
  };
});
jest.mock('expo-asset', () => {
  const state = { fail: false };
  return {
    __state: state,
    Asset: {
      fromModule: jest.fn((module: unknown) => ({
        uri: `http://bundler/asset-${String(module)}.jpg`,
        localUri: null as string | null,
        async downloadAsync() {
          if (state.fail) throw new Error('hors ligne');
          this.localUri = `file:///cache/ExponentAsset-${String(module)}.jpg`;
          return this;
        },
      })),
    },
  };
});

const TRIP = 'trip-1';
const GROUP = { visibility: 'group' as const, sharedWith: [] };
const LABELS = { prefix: 'Carte postale', front: 'recto', back: 'verso', both: 'recto et verso' };
const PHONE = '+33 6 12 34 56 78';

const importFileMock = importFile as jest.MockedFunction<typeof importFile>;
const deleteFileMock = deleteFile as jest.MockedFunction<typeof deleteFile>;
const fileSizeMock = fileSize as jest.MockedFunction<typeof fileSize>;
const copyToCacheMock = copyToCache as jest.MockedFunction<typeof copyToCache>;
const shareFileMock = shareFile as jest.MockedFunction<typeof shareFile>;
const downloadMock = downloadRecap as jest.MockedFunction<typeof downloadRecap>;
const savePhotosMock = saveToPhotoLibrary as jest.MockedFunction<typeof saveToPhotoLibrary>;
const smsAvailableMock = SMS.isAvailableAsync as jest.MockedFunction<typeof SMS.isAvailableAsync>;
const sendSmsMock = SMS.sendSMSAsync as jest.MockedFunction<typeof SMS.sendSMSAsync>;
const printMock = Print.printAsync as jest.MockedFunction<typeof Print.printAsync>;
const printToFileMock = Print.printToFileAsync as jest.MockedFunction<typeof Print.printToFileAsync>;
const manipulatorState = jest.requireMock('expo-image-manipulator').__state as {
  width: number;
  height: number;
  resize: jest.Mock;
  saved: number;
};
const assetState = jest.requireMock('expo-asset').__state as { fail: boolean };

const originalOS = Platform.OS;
function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

function user(id: ID, isSimulated: boolean): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id === 'me' ? 'Camille' : id, color: '#000000', isSimulated };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

function design(): PostcardDesign {
  return updateBack(createBlankDesign(), { message: 'Chère Mamie, tout va bien.' });
}

/** Carte de `ownerId`, déjà « photographiée » (images finales présentes) sauf demande contraire. */
async function card(ownerId: ID, options: { share?: typeof GROUP; rendered?: boolean; title?: string } = {}): Promise<Postcard> {
  const created = await postcards.createPostcard(
    TRIP,
    { title: options.title ?? 'Bons baisers de Rome', design: design(), share: options.share },
    ownerId,
  );
  if (options.rendered === false) return created;
  return postcards.setPostcardRenders(created.id, { frontFile: 'postcards/recto.jpg', backFile: 'postcards/verso.jpg' }, ownerId);
}

function messageInput(overrides: Partial<delivery.PostcardMessageInput> = {}): delivery.PostcardMessageInput {
  return { phone: PHONE, recipientName: 'Mamie', note: 'Une carte pour toi !', image: 'front', labels: LABELS, ...overrides };
}

const printInput: delivery.PostcardPrintInput = { layout: 'a6-front', caption: 'Découpez en suivant les traits', labels: LABELS };

/** Aucune API du téléphone n'a été appelée (rien n'est sorti de l'app). */
function expectNothingLeft() {
  expect(sendSmsMock).not.toHaveBeenCalled();
  expect(shareFileMock).not.toHaveBeenCalled();
  expect(savePhotosMock).not.toHaveBeenCalled();
  expect(printMock).not.toHaveBeenCalled();
  expect(printToFileMock).not.toHaveBeenCalled();
}

beforeEach(() => {
  jest.clearAllMocks();
  setPlatform('ios');
  manipulatorState.width = 1748;
  manipulatorState.height = 1240;
  assetState.fail = false;
  fileSizeMock.mockImplementation(async () => 1_000_000);
  smsAvailableMock.mockImplementation(async () => true);
  sendSmsMock.mockImplementation(async () => ({ result: 'sent' }));
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true, simulateReplies: false });
  db.insert('users', user('me', false));
  db.insert('users', user('lea', true));
  db.insert('users', user('malik', true));
  db.insert('users', user('intrus', false));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik'] }));
});

afterAll(() => setPlatform(originalOS));

// ---------------------------------------------------------------------------
// Règle commune : seul l'auteur fait sortir la carte
// ---------------------------------------------------------------------------

describe('seul l’auteur fait sortir une carte de l’app', () => {
  const actions: [string, (id: ID, actor: ID) => Promise<unknown>][] = [
    ['fabriquer les images', (id, actor) => delivery.savePostcardRenders(id, { design: design(), front: '/tmp/r.jpg', back: '/tmp/v.jpg' }, actor)],
    ['envoyer par message', (id, actor) => delivery.sendPostcardByMessage(id, messageInput(), actor)],
    ['partager', (id, actor) => delivery.sharePostcardImage(id, { image: 'front', labels: LABELS }, actor)],
    ['enregistrer dans Photos', (id, actor) => delivery.savePostcardToPhotos(id, actor)],
    ['imprimer', (id, actor) => delivery.printPostcard(id, printInput, actor)],
    ['exporter en PDF', (id, actor) => delivery.exportPostcardPdf(id, printInput, actor)],
    ['noter un envoi', (id, actor) => postcards.recordPostcardSend(id, { recipientName: 'Mamie', channel: 'message' }, actor)],
    ['retirer un envoi', (id, actor) => postcards.removePostcardSend(id, 'envoi-1', actor)],
  ];

  it.each(actions)('%s : refusé à un participant qui voit la carte partagée', async (_label, run) => {
    const shared = await card('me', { share: GROUP });
    expect(canView(shared, 'lea', db.get('trips', TRIP))).toBe(true);
    const before = db.get('postcards', shared.id);
    jest.clearAllMocks();
    await expectError(run(shared.id, 'lea'), 'forbidden');
    expectNothingLeft();
    expect(importFileMock).not.toHaveBeenCalled();
    expect(db.get('postcards', shared.id)).toEqual(before);
  });

  it.each(actions)('%s : refusé pour la carte privée d’un autre, une personne extérieure et une carte inconnue', async (_label, run) => {
    const mine = await card('me');
    jest.clearAllMocks();
    await expectError(run(mine.id, 'lea'), 'forbidden');
    await expectError(run(mine.id, 'intrus'), 'forbidden');
    await expectError(run('inconnue', 'me'), 'not-found');
    expectNothingLeft();
  });

  it('refuse l’auteur lui-même une fois retiré du voyage', async () => {
    const mine = await card('lea', { share: GROUP });
    db.update('trips', TRIP, { memberIds: ['me', 'malik'] });
    jest.clearAllMocks();
    await expectError(delivery.sendPostcardByMessage(mine.id, messageInput(), 'lea'), 'forbidden');
    await expectError(delivery.printPostcard(mine.id, printInput, 'lea'), 'forbidden');
    await expectError(delivery.sharePostcardImage(mine.id, { image: 'front', labels: LABELS }, 'lea'), 'forbidden');
    await expectError(delivery.savePostcardToPhotos(mine.id, 'lea'), 'forbidden');
    expectNothingLeft();
  });

  it.each(actions)('%s : la carte d’un participant retiré ne passe à personne, rien ne sort', async (_label, run) => {
    const hers = await card('lea', { share: GROUP });
    await postcards.recordPostcardSend(hers.id, { recipientName: 'Maman', channel: 'message' }, 'lea');
    // « me » a créé le voyage : c'est lui qui aurait hérité de la carte.
    await removeMember(TRIP, 'lea', 'me');
    const before = db.get('postcards', hers.id);
    expect(before).toMatchObject({ ownerId: 'lea', visibility: 'group' });
    jest.clearAllMocks();
    await expectError(run(hers.id, 'me'), 'forbidden');
    await expectError(run(hers.id, 'malik'), 'forbidden');
    expectNothingLeft();
    expect(importFileMock).not.toHaveBeenCalled();
    expect(db.get('postcards', hers.id)).toEqual(before);
  });
});

// ---------------------------------------------------------------------------
// Images finales
// ---------------------------------------------------------------------------

describe('images finales', () => {
  it('range le recto et le verso dans le dossier des cartes et note leurs chemins', async () => {
    const created = await card('me', { rendered: false });
    const updated = await delivery.savePostcardRenders(
      created.id,
      { design: design(), front: '/private/var/tmp/ReactNative/recto.jpg', back: 'file:///tmp/verso.jpg' },
      'me',
    );
    // Le chemin nu rendu par l'iPhone est devenu une adresse `file://`.
    expect(importFileMock.mock.calls.map(([source, folder, options]) => [source, folder, options])).toEqual([
      ['file:///private/var/tmp/ReactNative/recto.jpg', 'postcards', { extension: 'jpg' }],
      ['file:///tmp/verso.jpg', 'postcards', { extension: 'jpg' }],
    ]);
    expect(updated.frontFile).toMatch(/^postcards\/copie-\d+\.jpg$/);
    expect(updated.backFile).toMatch(/^postcards\/copie-\d+\.jpg$/);
    expect(updated.frontFile).not.toBe(updated.backFile);
    expect(db.get('postcards', created.id)).toEqual(updated);
    // Déjà à la bonne taille : aucune retouche.
    expect(manipulatorState.resize).not.toHaveBeenCalled();
  });

  it('efface les anciennes images quand elles sont refaites', async () => {
    const rendered = await card('me');
    jest.clearAllMocks();
    await delivery.savePostcardRenders(rendered.id, { design: design(), front: 'file:///tmp/a.jpg', back: 'file:///tmp/b.jpg' }, 'me');
    expect(deleteFileMock.mock.calls.map(([file]) => file).sort()).toEqual(['postcards/recto.jpg', 'postcards/verso.jpg']);
  });

  it('ramène une capture trop grande à la taille d’impression (1748 × 1240)', async () => {
    const created = await card('me', { rendered: false });
    // iPhone à écran « x3 » : la capture sort trois fois trop grande.
    manipulatorState.width = 5244;
    manipulatorState.height = 3720;
    await delivery.savePostcardRenders(created.id, { design: design(), front: 'file:///tmp/a.jpg', back: 'file:///tmp/b.jpg' }, 'me');
    expect(manipulatorState.resize).toHaveBeenCalledTimes(2);
    expect(manipulatorState.resize).toHaveBeenCalledWith({ width: 1748, height: 1240 });
    for (const [source] of importFileMock.mock.calls) expect(source).toMatch(/ImageManipulator\/redimensionnee-\d+\.jpg$/);
  });

  it('refuse des images qui ne correspondent plus à la carte, ou une capture manquée', async () => {
    const created = await card('me', { rendered: false });
    const other = updateBack(design(), { message: 'Un autre message' });
    await expectError(delivery.savePostcardRenders(created.id, { design: other, front: 'file:///a.jpg', back: 'file:///b.jpg' }, 'me'), 'invalid');
    await expectError(delivery.savePostcardRenders(created.id, { design: design(), front: null, back: 'file:///b.jpg' }, 'me'), 'invalid');
    await expectError(delivery.savePostcardRenders(created.id, { design: design(), front: 'file:///a.jpg', back: null }, 'me'), 'invalid');
    expect(importFileMock).not.toHaveBeenCalled();
    expect(db.get('postcards', created.id)).toMatchObject({ frontFile: null, backFile: null });
  });

  it('ne laisse pas traîner de copie si l’enregistrement échoue', async () => {
    const created = await card('me', { rendered: false });
    importFileMock.mockImplementationOnce(async () => 'postcards/premiere.jpg');
    importFileMock.mockImplementationOnce(async () => {
      throw new Error('disque plein');
    });
    await expectError(delivery.savePostcardRenders(created.id, { design: design(), front: 'file:///a.jpg', back: 'file:///b.jpg' }, 'me'), 'invalid');
    expect(deleteFileMock).toHaveBeenCalledWith('postcards/premiere.jpg');
    expect(db.get('postcards', created.id)).toMatchObject({ frontFile: null, backFile: null });
  });

  it('sait dire si les images existent encore sur le téléphone', async () => {
    const rendered = await card('me');
    expect(await delivery.hasPostcardRenders(rendered)).toBe(true);
    expect(await delivery.hasPostcardRenders({ frontFile: 'postcards/recto.jpg', backFile: null })).toBe(false);
    expect(await delivery.hasPostcardRenders({ frontFile: null, backFile: null })).toBe(false);
    // Fichier disparu (ou navigateur) : il faut refaire les images.
    fileSizeMock.mockImplementation(async (path: string) => (path.includes('verso') ? null : 1000));
    expect(await delivery.hasPostcardRenders(rendered)).toBe(false);
  });

  it('oublie les images dès que la carte est modifiée', async () => {
    const rendered = await card('me');
    const changed = await postcards.updatePostcard(rendered.id, { design: updateBack(design(), { message: 'Nouveau message' }) }, 'me');
    expect(changed).toMatchObject({ frontFile: null, backFile: null });
    expect(await delivery.hasPostcardRenders(changed)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Envoi par message
// ---------------------------------------------------------------------------

describe('envoi par message', () => {
  it('ouvre Messages avec le numéro nettoyé, le petit mot et la carte en pièce jointe', async () => {
    const rendered = await card('me');
    const outcome = await delivery.sendPostcardByMessage(rendered.id, messageInput({ note: '  Une carte pour toi !  ' }), 'me');
    expect(outcome.status).toBe('sent');
    expect(copyToCacheMock).toHaveBeenCalledWith('postcards/recto.jpg', 'Carte postale - Bons baisers de Rome - recto.jpg');
    expect(sendSmsMock).toHaveBeenCalledTimes(1);
    expect(sendSmsMock).toHaveBeenCalledWith(['+33612345678'], 'Une carte pour toi !', {
      attachments: {
        uri: 'file:///cache/Carte postale - Bons baisers de Rome - recto.jpg',
        mimeType: 'image/jpeg',
        filename: 'Carte postale - Bons baisers de Rome - recto.jpg',
      },
    });
  });

  it('note l’envoi (prénom, moyen, date) et ne garde JAMAIS le numéro', async () => {
    const rendered = await card('me');
    const before = Date.now();
    const outcome = await delivery.sendPostcardByMessage(rendered.id, messageInput({ recipientName: 'Mamie 06 12 34 56 78' }), 'me');
    expect(outcome.status).toBe('sent');
    const stored = db.get('postcards', rendered.id);
    expect(stored?.sends).toHaveLength(1);
    expect(stored?.sends[0]).toMatchObject({ recipientName: 'Mamie', channel: 'message' });
    expect(Date.parse(stored?.sends[0].sentAt ?? '')).toBeGreaterThanOrEqual(before - 1000);
    // Ni le numéro complet, ni ses chiffres collés, nulle part dans la base.
    const everything = JSON.stringify(db.list('postcards'));
    expect(everything).not.toContain('612345678');
    expect(everything).not.toMatch(/12 34 56 78/);
    expect(Object.keys(stored?.sends[0] ?? {}).sort()).toEqual(['channel', 'id', 'recipientName', 'sentAt']);
  });

  it('ne note rien quand la fenêtre est refermée sans envoyer', async () => {
    const rendered = await card('me');
    sendSmsMock.mockImplementation(async () => ({ result: 'cancelled' }));
    expect(await delivery.sendPostcardByMessage(rendered.id, messageInput(), 'me')).toEqual({ status: 'cancelled' });
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
  });

  it('Android : l’issue est inconnue, rien n’est noté d’office, et le fichier passe par une adresse content://', async () => {
    setPlatform('android');
    const rendered = await card('me');
    sendSmsMock.mockImplementation(async () => ({ result: 'unknown' }));
    expect(await delivery.sendPostcardByMessage(rendered.id, messageInput(), 'me')).toEqual({ status: 'unknown' });
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
    const options = sendSmsMock.mock.calls[0][2] as { attachments: { uri: string } };
    expect(options.attachments.uri).toMatch(/^content:\/\//);
    // La personne confirme ensuite elle-même que c'est parti.
    await postcards.recordPostcardSend(rendered.id, { recipientName: 'Mamie', channel: 'message' }, 'me');
    expect(db.get('postcards', rendered.id)?.sends).toHaveLength(1);
  });

  it('refuse un numéro invalide sans rien ouvrir', async () => {
    const rendered = await card('me');
    await expectError(delivery.sendPostcardByMessage(rendered.id, messageInput({ phone: '12' }), 'me'), 'invalid');
    await expectError(delivery.sendPostcardByMessage(rendered.id, messageInput({ phone: 'mamie@exemple.fr' }), 'me'), 'invalid');
    expect(sendSmsMock).not.toHaveBeenCalled();
  });

  it('signale un téléphone sans SMS (iPad, simulateur, navigateur) pour proposer le partage', async () => {
    const rendered = await card('me');
    smsAvailableMock.mockImplementation(async () => false);
    expect(await delivery.sendPostcardByMessage(rendered.id, messageInput(), 'me')).toEqual({ status: 'unavailable' });
    expect(await delivery.canSendMessages()).toBe(false);
    smsAvailableMock.mockImplementation(async () => {
      throw new Error('module absent');
    });
    expect(await delivery.canSendMessages()).toBe(false);
    setPlatform('web');
    smsAvailableMock.mockImplementation(async () => true);
    expect(await delivery.sendPostcardByMessage(rendered.id, messageInput(), 'me')).toEqual({ status: 'unavailable' });
    expect(sendSmsMock).not.toHaveBeenCalled();
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
  });

  it('dit que l’image n’est pas prête plutôt que d’envoyer un message vide', async () => {
    const draft = await card('me', { rendered: false });
    expect(await delivery.sendPostcardByMessage(draft.id, messageInput(), 'me')).toEqual({ status: 'no-image' });
    expect(await delivery.sendPostcardByMessage(draft.id, messageInput({ image: 'both', combinedUri: null }), 'me')).toEqual({
      status: 'no-image',
    });
    expect(sendSmsMock).not.toHaveBeenCalled();
  });

  it('joint l’image unique « recto + verso » quand elle est demandée', async () => {
    const rendered = await card('me');
    // La capture sort à la densité de l'écran : elle est ramenée à la taille prévue (1844 × 2624).
    manipulatorState.width = 1900;
    manipulatorState.height = 2700;
    const outcome = await delivery.sendPostcardByMessage(
      rendered.id,
      messageInput({ image: 'both', combinedUri: '/private/var/tmp/ReactNative/deux.jpg' }),
      'me',
    );
    expect(outcome.status).toBe('sent');
    expect(manipulatorState.resize).toHaveBeenCalledWith({ width: 1844, height: 2624 });
    const options = sendSmsMock.mock.calls[0][2] as { attachments: { filename: string; mimeType: string } };
    expect(options.attachments).toMatchObject({ filename: 'Carte postale - Bons baisers de Rome - recto et verso.jpg', mimeType: 'image/jpeg' });
  });

  it('rend « error » si la fenêtre Messages ne s’ouvre pas, sans rien noter', async () => {
    const rendered = await card('me');
    sendSmsMock.mockImplementation(async () => {
      throw new Error('Failed to attach file');
    });
    expect(await delivery.sendPostcardByMessage(rendered.id, messageInput(), 'me')).toEqual({ status: 'error' });
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
  });

  it('permet d’enchaîner plusieurs destinataires', async () => {
    const rendered = await card('me');
    await delivery.sendPostcardByMessage(rendered.id, messageInput({ recipientName: 'Mamie' }), 'me');
    await delivery.sendPostcardByMessage(rendered.id, messageInput({ recipientName: 'Tonton', phone: '0470 12 34 56' }), 'me');
    expect(sendSmsMock.mock.calls.map(([numbers]) => numbers)).toEqual([['+33612345678'], ['0470123456']]);
    expect(db.get('postcards', rendered.id)?.sends.map((send) => send.recipientName)).toEqual(['Mamie', 'Tonton']);
  });
});

// ---------------------------------------------------------------------------
// Partage et app Photos
// ---------------------------------------------------------------------------

describe('feuille de partage', () => {
  it('partage UNE image sous un nom lisible, sans rien noter (le téléphone ne dit pas si c’est parti)', async () => {
    const rendered = await card('me');
    const outcome = await delivery.sharePostcardImage(rendered.id, { image: 'back', labels: LABELS, dialogTitle: 'Partager la carte' }, 'me');
    expect(outcome).toEqual({ status: 'shared' });
    expect(copyToCacheMock).toHaveBeenCalledWith('postcards/verso.jpg', 'Carte postale - Bons baisers de Rome - verso.jpg');
    expect(shareFileMock).toHaveBeenCalledTimes(1);
    expect(shareFileMock).toHaveBeenCalledWith(
      {
        uri: 'file:///cache/Carte postale - Bons baisers de Rome - verso.jpg',
        mimeType: 'image/jpeg',
        fileName: 'Carte postale - Bons baisers de Rome - verso.jpg',
      },
      { dialogTitle: 'Partager la carte' },
    );
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
  });

  it('relaie « indisponible » et « erreur », et signale une image absente', async () => {
    const rendered = await card('me');
    shareFileMock.mockImplementationOnce(async () => ({ status: 'unavailable' }));
    expect(await delivery.sharePostcardImage(rendered.id, { image: 'front', labels: LABELS }, 'me')).toEqual({ status: 'unavailable' });
    shareFileMock.mockImplementationOnce(async () => ({ status: 'error', message: 'détail technique' }));
    expect(await delivery.sharePostcardImage(rendered.id, { image: 'front', labels: LABELS }, 'me')).toEqual({ status: 'error' });
    const draft = await card('me', { rendered: false, title: 'Brouillon' });
    jest.clearAllMocks();
    expect(await delivery.sharePostcardImage(draft.id, { image: 'front', labels: LABELS }, 'me')).toEqual({ status: 'no-image' });
    expect(await delivery.sharePostcardImage(draft.id, { image: 'both', labels: LABELS }, 'me')).toEqual({ status: 'no-image' });
    expect(shareFileMock).not.toHaveBeenCalled();
  });
});

describe('partage depuis le site', () => {
  beforeEach(() => setPlatform('web'));

  it('partage l’image dessinée par l’écran, sans lire ni ranger de fichier', async () => {
    const rendered = await card('me');
    expect(await delivery.sharePostcardImage(rendered.id, { image: 'both', drawnUri: 'blob:deux', labels: LABELS }, 'me')).toEqual({ status: 'shared' });
    expect(shareFileMock).toHaveBeenCalledWith(
      { uri: 'blob:deux', mimeType: 'image/jpeg', fileName: 'Carte postale - Bons baisers de Rome - recto et verso.jpg' },
      { dialogTitle: undefined },
    );
    expect(await delivery.sharePostcardImage(rendered.id, { image: 'front', labels: LABELS }, 'me')).toEqual({ status: 'no-image' });
    expect(copyToCacheMock).not.toHaveBeenCalled();
  });

  it('ordinateur sans feuille de partage : l’image va dans les téléchargements', async () => {
    const rendered = await card('me');
    shareFileMock.mockImplementationOnce(async () => ({ status: 'unavailable' }));
    downloadMock.mockReturnValueOnce(true);
    expect(await delivery.sharePostcardImage(rendered.id, { image: 'front', drawnUri: 'blob:recto', labels: LABELS }, 'me')).toEqual({ status: 'downloaded' });
    expect(downloadMock).toHaveBeenCalledWith('blob:recto', 'Carte postale - Bons baisers de Rome - recto.jpg');
  });
});

describe('app Photos', () => {
  it('enregistre le recto et le verso, et le note dans l’historique', async () => {
    const rendered = await card('me');
    const outcome = await delivery.savePostcardToPhotos(rendered.id, 'me');
    expect(outcome).toMatchObject({ status: 'saved', saved: 2, failed: 0 });
    expect(savePhotosMock).toHaveBeenCalledWith(['postcards/recto.jpg', 'postcards/verso.jpg']);
    expect(db.get('postcards', rendered.id)?.sends).toMatchObject([{ channel: 'photos', recipientName: '' }]);
  });

  it('ne note rien si l’accès est refusé, si rien n’a été enregistré ou si les images manquent', async () => {
    const rendered = await card('me');
    savePhotosMock.mockImplementationOnce(async () => ({ status: 'denied', saved: 0, failed: 2 }));
    expect(await delivery.savePostcardToPhotos(rendered.id, 'me')).toEqual({ status: 'denied' });
    savePhotosMock.mockImplementationOnce(async () => ({ status: 'unavailable', saved: 0, failed: 2 }));
    expect(await delivery.savePostcardToPhotos(rendered.id, 'me')).toEqual({ status: 'unavailable' });
    savePhotosMock.mockImplementationOnce(async () => ({ status: 'ok', saved: 0, failed: 2 }));
    expect(await delivery.savePostcardToPhotos(rendered.id, 'me')).toEqual({ status: 'error' });
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
    const draft = await card('me', { rendered: false, title: 'Brouillon' });
    jest.clearAllMocks();
    expect(await delivery.savePostcardToPhotos(draft.id, 'me')).toEqual({ status: 'no-image' });
    expect(savePhotosMock).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Impression
// ---------------------------------------------------------------------------

describe('impression', () => {
  it('iPhone : imprime la carte A6 avec l’image incorporée, puis le note dans l’historique', async () => {
    const rendered = await card('me');
    const outcome = await delivery.printPostcard(rendered.id, printInput, 'me');
    expect(outcome.status).toBe('printed');
    expect(printMock).toHaveBeenCalledTimes(1);
    const options = printMock.mock.calls[0][0];
    // A6 couché : 148 × 105 mm = 420 × 298 points, sans marge.
    expect(options).toMatchObject({ width: 420, height: 298, orientation: 'landscape', margins: { top: 0, right: 0, bottom: 0, left: 0 } });
    expect(options.html).toContain('@page { size: 148mm 105mm; margin: 0; }');
    expect(options.html).toContain('src="data:image/jpeg;base64,');
    expect(options.html?.match(/<img class="card"/g)).toHaveLength(1);
    // Aucun chemin de fichier dans la page : l'impression sur iPhone ne saurait pas le lire.
    expect(options.html).not.toContain('file://');
    expect(db.get('postcards', rendered.id)?.sends).toMatchObject([{ channel: 'print', recipientName: '' }]);
  });

  it('recto verso : deux pages ; feuille A4 : une page A4 avec la légende', async () => {
    const rendered = await card('me');
    await delivery.printPostcard(rendered.id, { ...printInput, layout: 'a6-duplex' }, 'me');
    expect(printMock.mock.calls[0][0].html?.match(/<div class="page/g)).toHaveLength(2);
    await delivery.printPostcard(rendered.id, { ...printInput, layout: 'a4-sheet' }, 'me');
    const sheet = printMock.mock.calls[1][0];
    expect(sheet).toMatchObject({ width: 595, height: 842, orientation: 'portrait' });
    expect(sheet.html).toContain('@page { size: 210mm 297mm; margin: 0; }');
    expect(sheet.html?.match(/<img class="card"/g)).toHaveLength(2);
    expect(sheet.html).toContain('Découpez en suivant les traits');
  });

  it('iPhone : fenêtre refermée sans imprimer → rien n’est noté', async () => {
    const rendered = await card('me');
    printMock.mockImplementationOnce(async () => {
      throw new Error('Printing did not complete');
    });
    expect(await delivery.printPostcard(rendered.id, printInput, 'me')).toEqual({ status: 'cancelled' });
    printMock.mockImplementationOnce(async () => {
      throw new Error('Error occurred while printing to PDF');
    });
    expect(await delivery.printPostcard(rendered.id, printInput, 'me')).toEqual({ status: 'error' });
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
  });

  it('Android : la fenêtre s’ouvre mais on ne sait pas si l’impression a eu lieu → rien n’est noté', async () => {
    setPlatform('android');
    const rendered = await card('me');
    expect(await delivery.printPostcard(rendered.id, printInput, 'me')).toEqual({ status: 'opened' });
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
  });

  it('navigateur : indisponible, sans imprimer l’écran de l’app', async () => {
    setPlatform('web');
    const rendered = await card('me');
    expect(await delivery.printPostcard(rendered.id, printInput, 'me')).toEqual({ status: 'unavailable' });
    expect(printMock).not.toHaveBeenCalled();
  });

  it('navigateur : partage le PDF déjà dessiné par l’écran, sinon dit qu’il manque ; toujours réservé à l’auteur', async () => {
    setPlatform('web');
    const rendered = await card('me');
    expect(await delivery.exportPostcardPdf(rendered.id, printInput, 'me')).toEqual({ status: 'no-image' });
    const drawn = { ...printInput, drawnUri: 'blob:pdf' };
    expect(await delivery.exportPostcardPdf(rendered.id, drawn, 'me')).toEqual({ status: 'shared' });
    expect(shareFileMock).toHaveBeenCalledWith(
      { uri: 'blob:pdf', mimeType: 'application/pdf', fileName: 'Carte postale - Bons baisers de Rome.pdf' },
      { dialogTitle: 'Carte postale - Bons baisers de Rome.pdf' },
    );
    await expectError(delivery.exportPostcardPdf(rendered.id, drawn, 'lea'), 'forbidden');
    expect(printToFileMock).not.toHaveBeenCalled();
  });

  it('refuse une mise en page inconnue et signale des images absentes', async () => {
    const rendered = await card('me');
    await expectError(delivery.printPostcard(rendered.id, { ...printInput, layout: 'a3' as never }, 'me'), 'invalid');
    await expectError(delivery.exportPostcardPdf(rendered.id, { ...printInput, layout: 'a3' as never }, 'me'), 'invalid');
    const draft = await card('me', { rendered: false, title: 'Brouillon' });
    expect(await delivery.printPostcard(draft.id, printInput, 'me')).toEqual({ status: 'no-image' });
    expect(await delivery.exportPostcardPdf(draft.id, printInput, 'me')).toEqual({ status: 'no-image' });
    expect(printMock).not.toHaveBeenCalled();
    expect(printToFileMock).not.toHaveBeenCalled();
  });

  it('exporte un PDF aux mêmes dimensions et ouvre la feuille de partage', async () => {
    const rendered = await card('me');
    const outcome = await delivery.exportPostcardPdf(rendered.id, { ...printInput, layout: 'a6-duplex' }, 'me');
    expect(outcome).toEqual({ status: 'shared' });
    const options = printToFileMock.mock.calls[0][0];
    expect(options).toMatchObject({ width: 420, height: 298, margins: { top: 0, right: 0, bottom: 0, left: 0 } });
    expect(options?.html?.match(/<div class="page/g)).toHaveLength(2);
    expect(shareFileMock).toHaveBeenCalledWith(
      expect.objectContaining({ mimeType: 'application/pdf', fileName: 'Carte postale - Bons baisers de Rome.pdf' }),
      { dialogTitle: 'Carte postale - Bons baisers de Rome.pdf' },
    );
    // Un export n'est pas un envoi : l'historique ne bouge pas.
    expect(db.get('postcards', rendered.id)?.sends).toEqual([]);
  });

  it('rend « error » si le PDF ne peut pas être fabriqué', async () => {
    const rendered = await card('me');
    printToFileMock.mockImplementationOnce(async () => {
      throw new Error('Error occurred while saving the PDF');
    });
    expect(await delivery.exportPostcardPdf(rendered.id, printInput, 'me')).toEqual({ status: 'error' });
    expect(shareFileMock).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Historique des envois
// ---------------------------------------------------------------------------

describe('historique des envois', () => {
  it('note un envoi avec un prénom nettoyé, sans numéro', async () => {
    const mine = await card('me');
    const updated = await postcards.recordPostcardSend(mine.id, { recipientName: '  Tata   Lucie +33 6 12 34 56 78 ', channel: 'share' }, 'me');
    expect(updated.sends).toHaveLength(1);
    expect(updated.sends[0]).toMatchObject({ recipientName: 'Tata Lucie', channel: 'share' });
    expect(updated.sends[0].id).toBeTruthy();
    expect(JSON.stringify(updated)).not.toContain('612345678');
  });

  it('accepte un envoi sans prénom et refuse un moyen inconnu', async () => {
    const mine = await card('me');
    const updated = await postcards.recordPostcardSend(mine.id, { channel: 'print' }, 'me');
    expect(updated.sends[0]).toMatchObject({ recipientName: '', channel: 'print' });
    await expectError(postcards.recordPostcardSend(mine.id, { channel: 'pigeon' as never }, 'me'), 'invalid');
    expect(db.get('postcards', mine.id)?.sends).toHaveLength(1);
  });

  it('retire une ligne notée par erreur, et ignore une ligne inconnue', async () => {
    const mine = await card('me');
    await postcards.recordPostcardSend(mine.id, { recipientName: 'Mamie', channel: 'message' }, 'me');
    const two = await postcards.recordPostcardSend(mine.id, { recipientName: 'Tonton', channel: 'message' }, 'me');
    const target = two.sends.find((send) => send.recipientName === 'Mamie');
    const after = await postcards.removePostcardSend(mine.id, target?.id ?? '', 'me');
    expect(after.sends.map((send) => send.recipientName)).toEqual(['Tonton']);
    expect((await postcards.removePostcardSend(mine.id, 'inconnu', 'me')).sends).toHaveLength(1);
  });

  it('une copie de la carte repart sans historique', async () => {
    const mine = await card('me');
    await postcards.recordPostcardSend(mine.id, { recipientName: 'Mamie', channel: 'message' }, 'me');
    const copy = await postcards.duplicatePostcard(mine.id, 'me');
    expect(copy.sends).toEqual([]);
    expect(copy).toMatchObject({ visibility: 'private', frontFile: null, backFile: null });
  });
});

// ---------------------------------------------------------------------------
// Cartes d'exemple
// ---------------------------------------------------------------------------

describe('cartes d’exemple du voyage de démonstration', () => {
  it('crée une carte privée et une carte partagée avec le groupe, au nom de la personne', async () => {
    const cards = await postcards.seedDemoPostcards(TRIP, 'me');
    expect(cards).toHaveLength(2);
    const [privateCard, sharedCard] = cards;
    expect(privateCard).toMatchObject({ tripId: TRIP, ownerId: 'me', visibility: 'private', title: 'Bons baisers de Rome', sends: [] });
    expect(sharedCard).toMatchObject({ tripId: TRIP, ownerId: 'me', visibility: 'group' });
    const trip = db.get('trips', TRIP);
    // Un autre participant ne voit que la carte partagée ; une personne extérieure ne voit rien.
    expect(canView(privateCard, 'lea', trip)).toBe(false);
    expect(canView(sharedCard, 'lea', trip)).toBe(true);
    expect(canView(sharedCard, 'intrus', trip)).toBe(false);
    // Le verso est écrit et signé du prénom de l'auteur.
    expect(privateCard.design.back.message).toContain('Mamie');
    expect(privateCard.design.back.signatureText).toBe('Camille');
    expect(privateCard.design.back.postmark.date).toBe('12.05.2027');
  });

  it('illustre les cartes avec des copies rangées dans le dossier des cartes, sans photothèque', async () => {
    const [privateCard, sharedCard] = await postcards.seedDemoPostcards(TRIP, 'me');
    const files = [...postcardDesignFiles(privateCard.design), ...postcardDesignFiles(sharedCard.design)];
    expect(postcardDesignFiles(privateCard.design)).toHaveLength(1);
    expect(postcardDesignFiles(sharedCard.design)).toHaveLength(3);
    for (const file of files) expect(file).toMatch(/^postcards\/copie-\d+\.jpg$/);
    // Chaque carte a ses propres copies.
    expect(new Set(files).size).toBe(files.length);
    for (const [source] of importFileMock.mock.calls) expect(source).toMatch(/^file:\/\/\/cache\/ExponentAsset-/);
  });

  it('ne crée pas les cartes deux fois', async () => {
    const first = await postcards.seedDemoPostcards(TRIP, 'me');
    const second = await postcards.seedDemoPostcards(TRIP, 'me');
    expect(second.map((item) => item.id).sort()).toEqual(first.map((item) => item.id).sort());
    expect(db.list('postcards')).toHaveLength(2);
  });

  it('crée quand même les cartes si les illustrations ne peuvent pas être lues', async () => {
    assetState.fail = true;
    const cards = await postcards.seedDemoPostcards(TRIP, 'me');
    expect(cards).toHaveLength(2);
    expect(postcardDesignFiles(cards[0].design)).toEqual([]);
    expect(importFileMock).not.toHaveBeenCalled();
  });

  it('refuse une personne extérieure au voyage et un voyage inconnu', async () => {
    await expectError(postcards.seedDemoPostcards(TRIP, 'intrus'), 'forbidden');
    await expectError(postcards.seedDemoPostcards('ailleurs', 'me'), 'not-found');
    expect(db.list('postcards')).toEqual([]);
  });

  it('les cartes d’exemple se laissent photographier puis envoyer', async () => {
    const [privateCard] = await postcards.seedDemoPostcards(TRIP, 'me');
    const rendered = await delivery.savePostcardRenders(
      privateCard.id,
      { design: privateCard.design, front: 'file:///tmp/a.jpg', back: 'file:///tmp/b.jpg' },
      'me',
    );
    expect(await delivery.hasPostcardRenders(rendered)).toBe(true);
    const outcome = await delivery.sendPostcardByMessage(rendered.id, messageInput(), 'me');
    expect(outcome.status).toBe('sent');
    // Une photo posée ensuite sur la carte fait oublier les images finales.
    const changed = await postcards.updatePostcard(
      rendered.id,
      { design: setSlotPhoto(rendered.design, 1, { file: 'postcards/nouvelle.jpg', width: 10, height: 10 }) },
      'me',
    );
    expect(changed.frontFile).toBeNull();
  });
});
