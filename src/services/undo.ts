/**
 * « Annuler » après une suppression. `withUndo` note ce que l'action retire ou change dans UN voyage, et garde ses fichiers le temps du
 * bandeau ; `undo` remet tout en place.
 *
 * Voyage en ligne : la suppression est peut-être déjà partie chez les autres, qui l'appliqueraient une seconde fois à la même ligne. Une
 * ligne seule y revient donc sous un nouvel identifiant ; une suppression plus large ne s'annule pas (`null`), et la question posée avant
 * suffit.
 */
import { db, type Change } from '@/data/db';
import { newId } from '@/data/ids';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import type { ID } from '@/domain/types';

import { deleteFile, holdDeletions } from './files';
import { syncRemindersForCurrentUser } from './reminderSync';
import { isFileStillUsed } from './trips';

/** Le bandeau reste 8 secondes ; les fichiers un peu plus. */
const KEPT_MS = 12_000;

const tripOf = ({ table, id, row, before }: Change): ID | undefined => (table === 'trips' ? id : ((row ?? before) as { tripId?: ID } | null | undefined)?.tripId);

/** Efface pour de bon les fichiers des suppressions terminées, sauf ceux qu'une ligne montre encore. Aussi au lancement (app fermée entre-temps). */
export async function dropHeldFiles(paths: readonly string[] = session.get().leavingFiles ?? []): Promise<void> {
  if (paths.length === 0) return;
  await Promise.all(paths.filter((path) => !isFileStillUsed(path)).map((path) => deleteFile(path)));
  session.set({ leavingFiles: (session.get().leavingFiles ?? []).filter((path) => !paths.includes(path)) });
}

export type Undo = () => void;

export async function withUndo(tripId: ID, work: () => Promise<void>): Promise<Undo | null> {
  const online = syncState.isTripOnline(tripId);
  const changes: Change[] = [];
  const stop = db.subscribe((change) => {
    if (change.origin === 'local' && (tripOf(change) === tripId || (change.table === 'profiles' && change.before))) changes.push(change);
  });
  const files: string[] = [];
  const release = holdDeletions((path) => {
    files.push(path);
    session.set({ leavingFiles: [...new Set([...(session.get().leavingFiles ?? []), path])] });
  });
  try {
    await work();
  } finally {
    stop();
    release();
  }
  const alone = changes.length === 1 && changes[0]?.op === 'delete' && files.length === 0;
  if (changes.length === 0 || (online && !alone)) {
    await dropHeldFiles(files);
    return null;
  }
  setTimeout(() => void dropHeldFiles(files), KEPT_MS);
  return () => {
    for (const change of [...changes].reverse()) {
      const { before } = change;
      if (!before) {
        db.remove(change.table, change.id);
      } else if (change.op === 'delete') {
        db.insert(change.table, { ...before, ...(online ? { id: newId() } : null) } as never);
      } else if (db.get(change.table, change.id)) {
        db.update(change.table, change.id, before as never);
      }
    }
    void syncRemindersForCurrentUser();
  };
}
