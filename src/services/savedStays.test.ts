/** « Mes logements » : chacun les siens, sur cet appareil seulement, sans aucune date, et effacés avec le reste. */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import type { ID, User } from '@/domain/types';

import { removeStay, saveStay } from './savedStays';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const user = (id: ID): User => ({ id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false });
const mamie = { who: 'own', kind: 'home', name: ' Chez mamie ', address: ' 3 rue des Lilas, Brest ' } as const;

beforeEach(() => {
  db.reset();
  session.reset();
  syncState.reset();
  db.insert('users', user('me'));
  db.insert('users', user('lea'));
});

it('garde la sorte, le nom et l’adresse, et rien d’autre : ni date, ni voyage', async () => {
  const saved = await saveStay('me', { ...mamie, startsAt: '2027-05-10', tripId: 'lyon' } as never, 'me');
  expect(session.get().staysByUser).toEqual({ me: [{ id: saved.id, who: 'own', kind: 'home', name: 'Chez mamie', address: '3 rue des Lilas, Brest' }] });
});

it('jamais au nom d’un autre, ni sans nom ni adresse, ni une sorte qui n’existe pas', async () => {
  await expect(saveStay('lea', mamie, 'me')).rejects.toMatchObject({ code: 'forbidden' });
  await expect(saveStay('me', { ...mamie, name: '', address: ' ' }, 'me')).rejects.toMatchObject({ code: 'invalid' });
  await expect(saveStay('me', { ...mamie, kind: 'hotel' }, 'me')).rejects.toMatchObject({ code: 'invalid' });
  expect(session.get().staysByUser).toEqual({});
});

it('se retire, par son propriétaire seul', async () => {
  const { id } = await saveStay('me', mamie, 'me');
  await expect(removeStay('me', id, 'lea')).rejects.toMatchObject({ code: 'forbidden' });
  await removeStay('me', id, 'me');
  expect(session.get().staysByUser.me).toEqual([]);
  await expect(removeStay('me', id, 'me')).rejects.toMatchObject({ code: 'not-found' });
});

it('rien ne part en ligne, et la réinitialisation l’efface', async () => {
  await saveStay('me', mamie, 'me');
  expect(syncState.get().outbox).toEqual([]);
  expect(JSON.stringify(db.list('planEvents'))).not.toContain('Lilas');
  session.reset();
  expect(session.get().staysByUser).toEqual({});
});
