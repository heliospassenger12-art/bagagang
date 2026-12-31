/**
 * « On voyage avec… » : chacun ne règle que SON indication, pour un voyage dont il fait partie ; elle
 * reste sur le téléphone (rien dans la base, donc rien de synchronisé).
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { NO_COMPANIONS } from '@/domain/companions';

import { companionsOf, setCompanionCount, setOtherPetName, setReducedMobility } from './companions';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const TRIP = 'essai-voyage';

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false };
}

beforeEach(() => {
  db.reset();
  session.set({ companionsByKey: {} });
  for (const id of ['essai-lea', 'essai-malik', 'essai-inconnu']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['essai-lea', 'essai-malik'] }));
});

describe('« Mobilité réduite »', () => {
  it('reste sur ce téléphone, pour soi seul : rien dans la base, donc rien d’envoyé au gang', async () => {
    const before = JSON.stringify(db.list('trips')) + JSON.stringify(db.list('users'));
    expect((await setReducedMobility(TRIP, 'essai-malik', true, 'essai-lea')).reduced).toEqual(['essai-malik']);
    expect(companionsOf(TRIP, 'essai-malik').reduced).toBeUndefined();
    expect(JSON.stringify(db.list('trips')) + JSON.stringify(db.list('users'))).toBe(before);
    expect(await setReducedMobility(TRIP, 'essai-malik', false, 'essai-lea')).toEqual(NO_COMPANIONS);
    // Plus rien à retenir : la ligne disparaît du téléphone.
    expect(session.get().companionsByKey).toEqual({});
  });

  it('seulement pour un voyage dont on fait partie', async () => {
    await expect(setReducedMobility(TRIP, 'essai-lea', true, 'essai-inconnu')).rejects.toMatchObject({ code: 'forbidden' });
    await expect(setReducedMobility(TRIP, '', true, 'essai-lea')).rejects.toMatchObject({ code: 'invalid' });
  });
});

describe('« On voyage avec… »', () => {
  it('par personne et par voyage, sur le téléphone seulement', async () => {
    expect(companionsOf(TRIP, 'essai-lea')).toEqual(NO_COMPANIONS);
    await setCompanionCount(TRIP, 'dog', 1, 'essai-lea');
    expect(await setCompanionCount(TRIP, 'baby', 2, 'essai-lea')).toEqual({ ...NO_COMPANIONS, baby: 2, dog: 1 });
    // Malik n'a rien dit : rien ne déteint sur lui.
    expect(companionsOf(TRIP, 'essai-malik')).toEqual(NO_COMPANIONS);
    // Rien dans la base (donc rien d'envoyé au groupe).
    expect(JSON.stringify(db.list('trips'))).not.toContain('dog');
    expect(db.list('tripInterests')).toEqual([]);

    await setCompanionCount(TRIP, 'baby', 0, 'essai-lea');
    expect(await setCompanionCount(TRIP, 'dog', 0, 'essai-lea')).toEqual(NO_COMPANIONS);
    // Tout est revenu à zéro : la clé disparaît.
    expect(session.get().companionsByKey).toEqual({});
  });

  it('« autre » animal : son nom s’enregistre avec lui, et seulement avec lui', async () => {
    expect(await setOtherPetName(TRIP, 'Essai furet', 'essai-lea')).toEqual(NO_COMPANIONS);
    await setCompanionCount(TRIP, 'other', 1, 'essai-lea');
    expect((await setOtherPetName(TRIP, 'Essai furet', 'essai-lea')).otherName).toBe('Essai furet');
    expect((await setOtherPetName(TRIP, '  ', 'essai-lea')).otherName).toBeUndefined();
    await expect(setOtherPetName(TRIP, 'Essai', 'essai-inconnu')).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('refuse un non-participant et une valeur inconnue', async () => {
    await expect(setCompanionCount(TRIP, 'dog', 1, 'essai-inconnu')).rejects.toMatchObject({ code: 'forbidden' });
    await expect(setCompanionCount(TRIP, 'dragon' as never, 1, 'essai-lea')).rejects.toMatchObject({ code: 'invalid' });
    await expect(setCompanionCount(TRIP, 'dog', Number.NaN, 'essai-lea')).rejects.toMatchObject({ code: 'invalid' });
    expect(session.get().companionsByKey).toEqual({});
  });

  it('reprend les cases cochées d’une ancienne version, et une valeur abîmée ne casse rien', async () => {
    session.set({ companionsByKey: { [`${TRIP}:essai-lea`]: ['pet', 'child', 'dragon'] as never } });
    expect(companionsOf(TRIP, 'essai-lea')).toEqual({ ...NO_COMPANIONS, child: 1, unknownPet: true });
    expect(await setCompanionCount(TRIP, 'dog', 1, 'essai-lea')).toEqual({ ...NO_COMPANIONS, child: 1, dog: 1 });
  });
});
