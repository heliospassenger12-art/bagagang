/**
 * Appels entre voyageurs : qui peut régler un numéro, qui peut le voir, et ouverture des apps
 * (Téléphone, FaceTime, WhatsApp, Messages) sans jamais lever d'erreur.
 */
import { Linking, Platform } from 'react-native';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import {
  callEmergency,
  callTraveler,
  isFaceTimeAvailable,
  offeredCallMethods,
  quickCallMethods,
  openTextMessage,
  openWhatsAppChat,
  startFaceTimeAudio,
  startFaceTimeVideo,
  startPhoneCall,
  visiblePhoneOf,
} from './calls';
import { ServiceError } from './errors';
import { setUserPhone } from './users';
import { dialFromSite } from './webApp';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteAllFiles: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({ cancelAllReminders: jest.fn(async () => undefined) }));
jest.mock('./webApp', () => ({ dialFromSite: jest.fn() }));

const dial = jest.mocked(dialFromSite);

const PHONE = '+33612345678';
const originalOS = Platform.OS;

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

function user(id: ID, isSimulated: boolean, phone?: string): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated, phone };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

let openURL: jest.SpyInstance;
let canOpenURL: jest.SpyInstance;
let warn: jest.SpyInstance;
let log: jest.SpyInstance;

beforeEach(() => {
  jest.restoreAllMocks();
  // `Linking` est déjà un faux dans les tests : on remet aussi ses compteurs à zéro.
  jest.resetAllMocks();
  setPlatform('ios');
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  canOpenURL = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(false);
  warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true });
  db.insert('users', user('me', false));
  db.insert('users', user('lea', true));
  db.insert('users', user('malik', true));
  db.insert('users', user('ami', false));
  db.insert('users', user('intrus', false));
  db.insert('users', user('fantome', true));
  // « me », Léa, Malik et un vrai ami voyagent ensemble ; l'intrus et le fantôme ne sont dans aucun voyage commun.
  db.insert('trips', makeTrip({ id: 'trip-1', memberIds: ['me', 'lea', 'malik', 'ami'] }));
  db.insert('trips', makeTrip({ id: 'trip-2', memberIds: ['intrus'], createdBy: 'intrus' }));
});

afterAll(() => {
  setPlatform(originalOS);
});

describe('setUserPhone', () => {
  it('chacun règle son numéro, enregistré sous sa forme normalisée', async () => {
    const updated = await setUserPhone('me', ' 06 12 34 56 78 ', 'me');
    expect(updated.phone).toBe(PHONE);
    expect(db.get('users', 'me')?.phone).toBe(PHONE);
    expect((await setUserPhone('me', '+1 (415) 555-2671', 'me')).phone).toBe('+14155552671');
  });

  it('efface le numéro avec null ou un texte vide', async () => {
    await setUserPhone('me', PHONE, 'me');
    expect((await setUserPhone('me', null, 'me')).phone).toBeNull();
    await setUserPhone('me', PHONE, 'me');
    expect((await setUserPhone('me', '   ', 'me')).phone).toBeNull();
  });

  it('refuse un numéro invalide sans rien changer', async () => {
    await setUserPhone('me', PHONE, 'me');
    await expectError(setUserPhone('me', '12345', 'me'), 'invalid');
    await expectError(setUserPhone('me', '+1234567890123456', 'me'), 'invalid');
    await expectError(setUserPhone('me', 'appelle-moi', 'me'), 'invalid');
    expect(db.get('users', 'me')?.phone).toBe(PHONE);
  });

  it('un compagnon de voyage renseigne le numéro d’un voyageur simulé', async () => {
    expect((await setUserPhone('lea', '06 11 22 33 44', 'me')).phone).toBe('+33611223344');
    // Un autre voyageur simulé du même voyage le peut aussi.
    expect((await setUserPhone('lea', null, 'malik')).phone).toBeNull();
  });

  it('personne ne règle le numéro d’une VRAIE personne à sa place', async () => {
    await expectError(setUserPhone('ami', PHONE, 'me'), 'forbidden');
    await expectError(setUserPhone('me', PHONE, 'lea'), 'forbidden');
    expect(db.get('users', 'ami')?.phone).toBeUndefined();
    expect(db.get('users', 'me')?.phone).toBeUndefined();
  });

  it('refuse quelqu’un qui ne partage aucun voyage avec le voyageur simulé', async () => {
    await expectError(setUserPhone('lea', PHONE, 'intrus'), 'forbidden');
    await expectError(setUserPhone('fantome', PHONE, 'me'), 'forbidden');
    await expectError(setUserPhone('lea', PHONE, 'inconnu'), 'forbidden');
    expect(db.get('users', 'lea')?.phone).toBeUndefined();
  });

  it('signale un utilisateur qui n’existe plus', async () => {
    await expectError(setUserPhone('inconnu', PHONE, 'me'), 'not-found');
  });

  it('n’écrit jamais le numéro dans un journal ni dans une erreur', async () => {
    await setUserPhone('me', PHONE, 'me');
    const failure = await setUserPhone('me', '+1234567890123456', 'me').catch((error: Error) => error);
    expect(String((failure as Error).message)).not.toMatch(/\d{6,}/);
    expect(warn).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
});

describe('visibilité d’un numéro', () => {
  beforeEach(async () => {
    await setUserPhone('me', PHONE, 'me');
    await setUserPhone('lea', '+33611223344', 'me');
  });

  it('le titulaire et ses compagnons de voyage le voient', () => {
    expect(visiblePhoneOf('me', 'me')).toBe(PHONE);
    expect(visiblePhoneOf('me', 'lea')).toBe(PHONE);
    expect(visiblePhoneOf('lea', 'malik')).toBe('+33611223344');
  });

  it('une personne extérieure à ses voyages ne le voit pas', () => {
    expect(visiblePhoneOf('me', 'intrus')).toBeNull();
    expect(visiblePhoneOf('lea', 'intrus')).toBeNull();
    expect(visiblePhoneOf('me', null)).toBeNull();
  });

  it('répond pareil pour « pas de numéro » et « pas le droit »', () => {
    expect(visiblePhoneOf('malik', 'me')).toBeNull();
    expect(visiblePhoneOf('inconnu', 'me')).toBeNull();
  });

  it('se referme dès que le voyage commun disparaît', () => {
    db.update('trips', 'trip-1', { memberIds: ['me', 'malik', 'ami'] });
    expect(visiblePhoneOf('me', 'lea')).toBeNull();
    expect(visiblePhoneOf('lea', 'me')).toBeNull();
  });
});

describe('ouverture des apps d’appel', () => {
  it('ouvre le bon lien pour chaque moyen, sans jamais interroger canOpenURL', async () => {
    await expect(startFaceTimeVideo(PHONE)).resolves.toBe('opened');
    await expect(startFaceTimeAudio(PHONE)).resolves.toBe('opened');
    await expect(startPhoneCall(PHONE)).resolves.toBe('opened');
    await expect(openWhatsAppChat(PHONE)).resolves.toBe('opened');
    await expect(openTextMessage(PHONE)).resolves.toBe('opened');
    expect(openURL.mock.calls.map(([url]) => url)).toEqual([
      'facetime://+33612345678',
      'facetime-audio://+33612345678',
      'tel:+33612345678',
      'https://wa.me/33612345678',
      'sms:+33612345678',
    ]);
    expect(canOpenURL).not.toHaveBeenCalled();
  });

  it('« Je suis arrivé » : les urgences s’appellent telles quelles (sans indicatif), le 114 s’écrit', async () => {
    await expect(callEmergency({ number: '112', who: 'all' })).resolves.toBe('opened');
    expect(openURL).toHaveBeenLastCalledWith('tel:112');
    await callEmergency({ number: '114', who: 'text' });
    expect(openURL).toHaveBeenLastCalledWith('sms:114');
  });

  it('sur le site : une urgence se compose depuis un téléphone, pas depuis un ordinateur', async () => {
    setPlatform('web');
    dial.mockReturnValueOnce(true);
    await expect(callEmergency({ number: '15', who: 'samu' })).resolves.toBe('opened');
    expect(dial).toHaveBeenLastCalledWith('tel:15');
    dial.mockReturnValueOnce(false);
    await expect(callEmergency({ number: '112', who: 'all' })).resolves.toBe('unavailable');
    expect(openURL).not.toHaveBeenCalled();
  });

  it('répond « indisponible » si le téléphone refuse le lien, sans lever d’erreur', async () => {
    openURL.mockRejectedValue(new Error('Unable to open URL'));
    await expect(startFaceTimeVideo(PHONE)).resolves.toBe('unavailable');
    await expect(startPhoneCall(PHONE)).resolves.toBe('unavailable');
    await expect(openWhatsAppChat(PHONE)).resolves.toBe('unavailable');
  });

  it('ne propose FaceTime que sur iPhone', async () => {
    expect(isFaceTimeAvailable()).toBe(true);
    expect(offeredCallMethods()).toEqual(['facetime-video', 'facetime-audio', 'phone', 'whatsapp', 'sms']);
    setPlatform('android');
    expect(isFaceTimeAvailable()).toBe(false);
    expect(offeredCallMethods()).toEqual(['phone', 'whatsapp', 'sms']);
    await expect(startFaceTimeVideo(PHONE)).resolves.toBe('unavailable');
    await expect(startFaceTimeAudio(PHONE)).resolves.toBe('unavailable');
    await expect(startPhoneCall(PHONE)).resolves.toBe('opened');
    expect(openURL).toHaveBeenCalledTimes(1);
  });

  it('« Vocal » et « Vidéo » : FaceTime sur iPhone, téléphone et WhatsApp sur Android', () => {
    expect(quickCallMethods()).toEqual({ voice: 'facetime-audio', video: 'facetime-video' });
    setPlatform('android');
    expect(quickCallMethods()).toEqual({ voice: 'phone', video: 'whatsapp' });
    // Les deux boutons font toujours partie des moyens proposés sur l'appareil.
    expect(offeredCallMethods()).toEqual(expect.arrayContaining(Object.values(quickCallMethods())));
  });

  it('dans un navigateur, rien ne s’ouvre', async () => {
    setPlatform('web');
    for (const start of [startFaceTimeVideo, startFaceTimeAudio, startPhoneCall, openWhatsAppChat, openTextMessage]) {
      await expect(start(PHONE)).resolves.toBe('unavailable');
    }
    expect(openURL).not.toHaveBeenCalled();
  });

  it('refuse un numéro douteux et WhatsApp sans indicatif', async () => {
    await expect(startPhoneCall('06 12 34 56 78')).resolves.toBe('unavailable');
    await expect(startPhoneCall('+33612345678;ext=1')).resolves.toBe('unavailable');
    await expect(openWhatsAppChat('3331234567')).resolves.toBe('unavailable');
    expect(openURL).not.toHaveBeenCalled();
  });
});

describe('callTraveler', () => {
  beforeEach(async () => {
    await setUserPhone('lea', '+33611223344', 'me');
    await setUserPhone('me', PHONE, 'me');
  });

  it('appelle un compagnon de voyage par le moyen choisi', async () => {
    await expect(callTraveler('lea', 'facetime-video', 'me')).resolves.toBe('opened');
    await expect(callTraveler('lea', 'whatsapp', 'malik')).resolves.toBe('opened');
    expect(openURL.mock.calls.map(([url]) => url)).toEqual(['facetime://+33611223344', 'https://wa.me/33611223344']);
  });

  it('refuse une personne qui ne partage aucun voyage avec lui', async () => {
    await expectError(callTraveler('lea', 'phone', 'intrus'), 'forbidden');
    await expectError(callTraveler('me', 'phone', 'intrus'), 'forbidden');
    await expectError(callTraveler('lea', 'phone', 'inconnu'), 'forbidden');
    expect(openURL).not.toHaveBeenCalled();
  });

  it('signale l’absence de numéro, un inconnu, ou un appel à soi-même', async () => {
    await expectError(callTraveler('malik', 'phone', 'me'), 'invalid');
    await expectError(callTraveler('inconnu', 'phone', 'me'), 'not-found');
    await expectError(callTraveler('me', 'phone', 'me'), 'invalid');
    expect(openURL).not.toHaveBeenCalled();
  });

  it('ne laisse aucune trace : ni message dans le chat, ni journal', async () => {
    await callTraveler('lea', 'phone', 'me');
    openURL.mockRejectedValue(new Error('refus'));
    await callTraveler('lea', 'sms', 'me');
    expect(db.list('messages')).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
});
