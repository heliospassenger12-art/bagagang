/**
 * « Mes papiers » : ranger ou retirer la photo / le fichier d'un papier (carte d'identité, passeport,
 * autorisation). Règles (décrites par papers.test.ts) :
 * - chacun ne range et ne retire QUE ses propres papiers (`forbidden` sinon) ;
 * - tout reste sur ce téléphone (`session.papersByUser`, dossier `papers`) : jamais envoyé en ligne ;
 * - le fichier est CHIFFRÉ sur le téléphone (`paperVault.ts`, clé dans le coffre, « cet appareil seulement ») ;
 * - retirer un papier efface aussi son fichier.
 */
import { newId } from '@/data/ids';
import { db } from '@/data/db';
import { session } from '@/data/session';
import type { PaperKind, TravelPaper } from '@/domain/papers';
import type { ID, TicketFileKind } from '@/domain/types';

import { ServiceError } from './errors';
import { deleteFile } from './files';
import { sealPaperFile } from './paperVault';

function requireSelf(userId: ID, actorId: ID): void {
  if (userId !== actorId) throw new ServiceError('forbidden', 'papers belong to their holder only');
  if (!db.get('users', actorId)) throw new ServiceError('not-found', `users/${actorId}`);
}

function papersOf(userId: ID): TravelPaper[] {
  return session.get().papersByUser?.[userId] ?? [];
}

function write(userId: ID, papers: TravelPaper[]): void {
  session.set({ papersByUser: { ...session.get().papersByUser, [userId]: papers } });
}

/**
 * Range un papier déjà copié dans le dossier `papers` (voir `pickTicketDocument('papers')`). Il
 * remplace l'ancien du même emplacement (son fichier est effacé).
 */
export async function addPaper(
  userId: ID,
  input: { kind: PaperKind; name?: string | null; file: string; fileKind: TicketFileKind },
  actorId: ID,
): Promise<TravelPaper> {
  requireSelf(userId, actorId);
  if (!input.file.startsWith('papers/') && !/^(blob|data):/.test(input.file)) throw new ServiceError('invalid', 'file');
  const name = input.kind === 'authorization' ? (input.name?.trim() || null) : null;
  if (input.kind === 'authorization' && !name) throw new ServiceError('invalid', 'name');
  // Chiffré avant d'être rangé (le chemin devient `….bgc`) ; sinon le fichier reste tel quel.
  const file = await sealPaperFile(input.file);
  const replaced = papersOf(userId).filter((paper) => paper.kind === input.kind && paper.name === name);
  const paper: TravelPaper = {
    id: newId(),
    kind: input.kind,
    name,
    file,
    fileKind: input.fileKind,
    addedAt: new Date().toISOString(),
  };
  write(userId, [...papersOf(userId).filter((p) => !replaced.includes(p)), paper]);
  await Promise.all(replaced.map((old) => deleteFile(old.file)));
  return paper;
}

/** Retire un papier et efface son fichier. */
export async function removePaper(userId: ID, paperId: ID, actorId: ID): Promise<void> {
  requireSelf(userId, actorId);
  const paper = papersOf(userId).find((p) => p.id === paperId);
  if (!paper) throw new ServiceError('not-found', `papers/${paperId}`);
  write(
    userId,
    papersOf(userId).filter((p) => p.id !== paperId),
  );
  await deleteFile(paper.file);
}
