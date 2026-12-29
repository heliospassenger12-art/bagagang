/**
 * Fiche personnelle : chacun ne règle que la sienne, elle est vérifiée avant d'être écrite, et ses
 * goûts servent de point de départ (privé) dans chaque voyage.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { PLAIN_LOOK, writeAvatar } from '@/domain/avatar/options';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { setMyInterestsShare, toggleMyTheme } from './discover';
import { ServiceError } from './errors';
import { saveMyProfile, setFavoriteThemes, setHomeCurrency, toggleFavoriteTheme } from './profile';
import { setUserAvatar, setUserEmail, setUserLastName } from './users';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteAllFiles: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({ cancelAllReminders: jest.fn(async () => undefined) }));

function user(id: ID, isSimulated: boolean): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

const input = { name: 'Camille', lastName: ' Martin ', homeCurrency: 'CHF', phone: '06 12 34 56 78', email: 'Camille@Exemple.fr' };

beforeEach(() => {
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true });
  for (const [id, simulated] of [['me', false], ['lea', true], ['ami', false], ['intrus', false]] as const) {
    db.insert('users', user(id, simulated));
  }
  db.insert('trips', makeTrip({ id: 'trip-1', memberIds: ['me', 'lea', 'ami'] }));
});

describe('saveMyProfile', () => {
  it('enregistre toute la fiche, nettoyée', async () => {
    await saveMyProfile('me', input, 'me');
    const me = db.get('users', 'me');
    expect(me).toMatchObject({ name: 'Camille', lastName: 'Martin', phone: '+33612345678', email: 'camille@exemple.fr' });
    expect(db.list('profiles')).toEqual([expect.objectContaining({ userId: 'me', homeCurrency: 'CHF', themes: [] })]);
  });

  it('champs facultatifs vides = effacés', async () => {
    await saveMyProfile('me', input, 'me');
    await saveMyProfile('me', { name: 'Camille', lastName: '', homeCurrency: null, phone: '', email: ' ' }, 'me');
    expect(db.get('users', 'me')).toMatchObject({ lastName: null, phone: null, email: null });
    expect(db.list('profiles')[0].homeCurrency).toBeNull();
  });

  it('une erreur n’écrit RIEN (pas de fiche à moitié enregistrée)', async () => {
    await expectError(saveMyProfile('me', { ...input, email: 'camille@' }, 'me'), 'invalid');
    await expectError(saveMyProfile('me', { ...input, name: ' ' }, 'me'), 'invalid');
    await expectError(saveMyProfile('me', { ...input, homeCurrency: 'XYZ' }, 'me'), 'invalid');
    expect(db.get('users', 'me')).toMatchObject({ name: 'me' });
    expect(db.get('users', 'me')?.phone).toBeUndefined();
    expect(db.list('profiles')).toHaveLength(0);
  });

  it('personne ne remplit la fiche d’un autre, même simulé', async () => {
    await expectError(saveMyProfile('ami', input, 'me'), 'forbidden');
    await expectError(saveMyProfile('lea', input, 'me'), 'forbidden');
  });
});

describe('devise et goûts : privés, réglés par soi seul', () => {
  it('chacun règle les siens', async () => {
    await setHomeCurrency('me', 'gbp', 'me');
    await toggleFavoriteTheme('me', 'museums', 'me');
    await toggleFavoriteTheme('me', 'art', 'me');
    await toggleFavoriteTheme('me', 'museums', 'me');
    expect(db.list('profiles')).toEqual([expect.objectContaining({ homeCurrency: 'GBP', themes: ['art'] })]);
  });

  it('jamais pour quelqu’un d’autre, ni pour un voyageur simulé', async () => {
    await expectError(setHomeCurrency('ami', 'EUR', 'me'), 'forbidden');
    await expectError(setFavoriteThemes('lea', ['art'], 'me'), 'forbidden');
    await expectError(toggleFavoriteTheme('ami', 'art', 'me'), 'forbidden');
    expect(db.list('profiles')).toHaveLength(0);
  });

  it('devise inconnue refusée', async () => {
    await expectError(setHomeCurrency('me', 'XYZ', 'me'), 'invalid');
  });
});

describe('nom de famille et e-mail : mêmes droits que le numéro', () => {
  it('soi-même, ou un voyageur simulé avec qui on voyage', async () => {
    expect((await setUserLastName('lea', ' Petit ', 'me')).lastName).toBe('Petit');
    expect((await setUserEmail('lea', 'LEA@exemple.fr', 'me')).email).toBe('lea@exemple.fr');
  });
  it('jamais une vraie personne, ni un simulé hors de ses voyages', async () => {
    await expectError(setUserLastName('ami', 'X', 'me'), 'forbidden');
    await expectError(setUserEmail('ami', 'a@b.fr', 'me'), 'forbidden');
    await expectError(setUserEmail('lea', 'a@b.fr', 'intrus'), 'forbidden');
  });
  it('e-mail mal écrit refusé, sans rien changer', async () => {
    await setUserEmail('me', 'c@exemple.fr', 'me');
    await expectError(setUserEmail('me', 'pas une adresse', 'me'), 'invalid');
    expect(db.get('users', 'me')?.email).toBe('c@exemple.fr');
  });
});

describe('avatar : mêmes droits que le numéro', () => {
  const recipe = writeAvatar({ ...PLAIN_LOOK, hair: 'afro' });

  it('chacun dessine le sien, et peut le retirer', async () => {
    expect((await setUserAvatar('me', recipe, 'me')).avatar).toBe(recipe);
    expect((await setUserAvatar('me', null, 'me')).avatar).toBeNull();
    expect((await setUserAvatar('lea', recipe, 'me')).avatar).toBe(recipe);
  });
  it('jamais celui d’un autre, et rien d’autre qu’une recette', async () => {
    await expectError(setUserAvatar('ami', recipe, 'me'), 'forbidden');
    await expectError(setUserAvatar('me', 'https://exemple.fr/moi.png', 'me'), 'invalid');
    expect(db.get('users', 'me')?.avatar).toBeUndefined();
  });
});

describe('goûts d’un voyage repris de la fiche', () => {
  it('la première retouche dans un voyage part des goûts de la fiche, en privé', async () => {
    await setFavoriteThemes('me', ['museums', 'art'], 'me');
    const row = await toggleMyTheme('trip-1', 'beaches', 'me');
    expect(row.themes).toEqual(expect.arrayContaining(['museums', 'art', 'beaches']));
    expect(row.visibility).toBe('private');
    // La fiche, elle, ne bouge pas : les goûts du voyage lui sont propres.
    expect(db.list('profiles')[0].themes).toEqual(['museums', 'art']);
  });

  it('partager ses goûts du voyage partage ceux repris de la fiche (et pas la fiche)', async () => {
    await setFavoriteThemes('me', ['museums'], 'me');
    const row = await setMyInterestsShare('trip-1', { visibility: 'group', sharedWith: [] }, 'me');
    expect(row).toMatchObject({ themes: ['museums'], visibility: 'group' });
  });

  it('les goûts de la fiche d’un autre ne sont jamais repris', async () => {
    await setFavoriteThemes('ami', ['museums'], 'ami');
    const row = await toggleMyTheme('trip-1', 'art', 'me');
    expect(row.themes).toEqual(['art']);
  });
});
