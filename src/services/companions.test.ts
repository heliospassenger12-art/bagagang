/**
 * « On voyage avec… » : chacun ne règle que SON indication, pour un voyage dont il fait partie ; elle
 * reste sur le téléphone (rien dans la base, donc rien de synchronisé).
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { companionsOf, setCompanion } from './companions';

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

describe('« On voyage avec… »', () => {
  it('par personne et par voyage, sur le téléphone seulement', async () => {
    expect(companionsOf(TRIP, 'essai-lea')).toEqual([]);
    expect(await setCompanion(TRIP, 'pet', true, 'essai-lea')).toEqual(['pet']);
    expect(await setCompanion(TRIP, 'baby', true, 'essai-lea')).toEqual(['baby', 'pet']);
    expect(companionsOf(TRIP, 'essai-lea')).toEqual(['baby', 'pet']);
    // Malik n'a rien dit : rien ne déteint sur lui.
    expect(companionsOf(TRIP, 'essai-malik')).toEqual([]);
    // Rien dans la base (donc rien d'envoyé au groupe).
    expect(JSON.stringify(db.list('trips'))).not.toContain('pet');
    expect(db.list('tripInterests')).toEqual([]);

    expect(await setCompanion(TRIP, 'baby', false, 'essai-lea')).toEqual(['pet']);
    expect(await setCompanion(TRIP, 'pet', false, 'essai-lea')).toEqual([]);
    // Plus rien de coché : la clé disparaît.
    expect(session.get().companionsByKey).toEqual({});
  });

  it('refuse un non-participant et une valeur inconnue', async () => {
    await expect(setCompanion(TRIP, 'pet', true, 'essai-inconnu')).rejects.toMatchObject({ code: 'forbidden' });
    await expect(setCompanion(TRIP, 'dragon' as never, true, 'essai-lea')).rejects.toMatchObject({ code: 'invalid' });
    expect(session.get().companionsByKey).toEqual({});
  });

  it('une valeur abîmée sur le téléphone ne casse rien', () => {
    session.set({ companionsByKey: { [`${TRIP}:essai-lea`]: ['pet', 'dragon'] as never } });
    expect(companionsOf(TRIP, 'essai-lea')).toEqual(['pet']);
  });
});
