/**
 * « Mes papiers » : chacun ne range que les siens, tout reste sur le téléphone, et retirer un
 * papier efface son fichier.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import type { ID, User } from '@/domain/types';

import { deleteFile } from './files';
import { addPaper, removePaper } from './papers';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteFile: jest.fn(async () => undefined) }));

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false };
}

beforeEach(() => {
  db.reset();
  session.reset();
  (deleteFile as jest.Mock).mockClear();
  db.insert('users', user('me'));
  db.insert('users', user('lea'));
});

describe('mes papiers', () => {
  it('se rangent sur le téléphone, pour leur titulaire seul', async () => {
    await addPaper('me', { kind: 'passport', file: 'papers/a.jpg', fileKind: 'image' }, 'me');
    expect(session.get().papersByUser.me).toEqual([expect.objectContaining({ kind: 'passport', name: null })]);
    await expect(addPaper('lea', { kind: 'passport', file: 'papers/b.jpg', fileKind: 'image' }, 'me')).rejects.toMatchObject({
      code: 'forbidden',
    });
    expect(session.get().papersByUser.lea).toBeUndefined();
  });

  it('un nouveau papier remplace l’ancien du même emplacement et efface son fichier', async () => {
    await addPaper('me', { kind: 'authorization', name: 'ESTA', file: 'papers/old.pdf', fileKind: 'pdf' }, 'me');
    await addPaper('me', { kind: 'authorization', name: 'ETA', file: 'papers/eta.pdf', fileKind: 'pdf' }, 'me');
    await addPaper('me', { kind: 'authorization', name: 'ESTA', file: 'papers/new.pdf', fileKind: 'pdf' }, 'me');
    expect(session.get().papersByUser.me.map((p) => p.file).sort()).toEqual(['papers/eta.pdf', 'papers/new.pdf']);
    expect(deleteFile).toHaveBeenCalledWith('papers/old.pdf');
  });

  it('refuse un fichier hors du dossier des papiers ou une autorisation sans nom', async () => {
    await expect(addPaper('me', { kind: 'passport', file: 'tickets/x.pdf', fileKind: 'pdf' }, 'me')).rejects.toMatchObject({ code: 'invalid' });
    await expect(addPaper('me', { kind: 'authorization', file: 'papers/x.pdf', fileKind: 'pdf' }, 'me')).rejects.toMatchObject({ code: 'invalid' });
  });

  it('retirer : le sien seulement, et le fichier est effacé', async () => {
    const paper = await addPaper('me', { kind: 'id-card', file: 'papers/id.jpg', fileKind: 'image' }, 'me');
    await expect(removePaper('me', paper.id, 'lea')).rejects.toMatchObject({ code: 'forbidden' });
    await removePaper('me', paper.id, 'me');
    expect(session.get().papersByUser.me).toEqual([]);
    expect(deleteFile).toHaveBeenCalledWith('papers/id.jpg');
  });
});
