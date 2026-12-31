/**
 * Se déconnecter = redevenir un visiteur (demande du propriétaire, 27/12) : plus rien de la personne ne se voit sur
 * l'appareil. Ses données ne sont pas effacées : elles sont mises à l'abri, chiffrées, et reviennent telles quelles
 * quand elle se reconnecte au MÊME compte (voyages jamais mis en ligne, papiers, clés et changements en attente compris).
 *
 * Règle : on n'efface jamais une copie avant d'avoir relu l'autre.
 */
import { db, useDbStore, type TableState } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { flushStorage, isStored, lockedStorageKeys, readShelf, removeShelf, writeShelf } from '@/data/storage';
import { syncState, type SyncState } from '@/data/syncState';
import { joinTripBudgets } from '@/domain/budget';
import { withSavedStay } from '@/domain/savedStays';
import { replaceIdEverywhere } from '@/domain/sync';
import type { ID } from '@/domain/types';

import { cancelSimulatedReplies } from './chat';
import { clearOsmCache } from './discoverOsm';
import { cancelAllReminders } from './notifications';
import { clearPlacePhotoCache } from './placePhotos';
import { ServiceError } from './errors';
import { clearRides } from './rides';
import { clearTransitLines } from './transitLines';
import { dropTripCatalog } from './tripCatalog';

interface Shelf {
  tables: TableState;
  session: SessionState;
  sync: SyncState;
}

/** Les tables seules (sans les fonctions du magasin). */
export function pickTables(): TableState {
  const state = useDbStore.getState();
  const tables = {} as TableState;
  db.tableNames().forEach((name) => {
    (tables as Record<string, unknown>)[name] = state[name];
  });
  return tables;
}

/** Lieux, photos et lignes publics, retéléchargés au besoin : ils disent où la personne va, et leur place sert à la copie. */
async function dropPublicCaches(): Promise<void> {
  clearOsmCache();
  clearPlacePhotoCache();
  clearTransitLines();
  clearRides();
  await dropTripCatalog();
  await flushStorage();
}

/** Vrai si les données de ce compte sont affichées sur l'appareil. */
function isHere(userId: ID): boolean {
  return syncState.get().linkedUserId === userId && session.get().deviceUserId === userId && !!db.get('users', userId);
}

/**
 * Met à l'abri les données du compte relié, puis remet l'app à neuf (écran du prénom). À appeler une fois la session
 * fermée et la synchro au repos. `false` : rien n'a bougé (plus de place, coffre muet).
 */
export async function shelveAccount(): Promise<boolean> {
  const userId = syncState.get().linkedUserId;
  if (!userId || !isHere(userId) || lockedStorageKeys().length > 0) return false;
  cancelSimulatedReplies();
  await dropPublicCaches();
  const before = { session: session.get(), sync: syncState.get(), tables: pickTables() };
  if (!(await writeShelf(userId, JSON.stringify(before satisfies Shelf)))) return false;
  try {
    await cancelAllReminders();
  } catch (error) {
    console.warn('[account] rappels non annulés', error);
  }
  const { themePreference, moreContrast, sounds, vibrations } = session.get();
  db.reset();
  syncState.reset();
  session.reset();
  session.set({ themePreference, moreContrast, sounds, vibrations });
  await flushStorage();
  return true;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** Réunit ce que le visiteur a fait entre-temps et ce qui était à l'abri. À choisir, l'abri l'emporte. */
export function mergeShelf(shelf: Shelf, visitor: Shelf, userId: ID): Shelf {
  const tables = {} as TableState;
  (Object.keys(visitor.tables) as (keyof TableState)[]).forEach((name) => {
    (tables as Record<string, unknown>)[name] = { ...visitor.tables[name], ...shelf.tables[name] };
  });
  // Une seule fiche privée par personne : celle à l'abri, avec les budgets des voyages faits entre-temps.
  const kept = Object.values(shelf.tables.profiles ?? {}).find((profile) => profile.userId === userId);
  if (kept) {
    const since = Object.values(visitor.tables.profiles).find((profile) => profile.userId === userId && profile.tripBudgets);
    tables.profiles = Object.fromEntries(
      Object.entries(tables.profiles).filter(([id, profile]) => profile.userId !== userId || id in shelf.tables.profiles),
    );
    if (since) tables.profiles[kept.id] = { ...kept, tripBudgets: joinTripBudgets(since.tripBudgets, kept.tripBudgets) };
  }
  const mine = visitor.session as unknown as Record<string, unknown>;
  const merged: Record<string, unknown> = { ...mine, ...shelf.session };
  for (const [name, kept] of Object.entries(shelf.session)) {
    const added = mine[name];
    if (Array.isArray(kept) && Array.isArray(added)) merged[name] = [...new Set([...kept, ...added])];
    else if (isRecord(kept) && isRecord(added) && name !== 'webLock') merged[name] = { ...added, ...kept };
  }
  // `?.` : copie rangée par une version plus ancienne. Un visiteur peut avoir gardé des logements, comme des papiers.
  const stays = visitor.session.staysByUser?.[userId] ?? [];
  if (stays.length > 0) {
    const both = [...stays].reverse().reduce(withSavedStay, shelf.session.staysByUser?.[userId] ?? []);
    merged.staysByUser = { ...(merged.staysByUser as object), [userId]: both };
  }
  const papers = visitor.session.papersByUser[userId] ?? [];
  if (papers.length > 0) {
    merged.papersByUser = { ...(merged.papersByUser as object), [userId]: [...(shelf.session.papersByUser?.[userId] ?? []), ...papers] };
  }
  const { themePreference, moreContrast, sounds, vibrations } = visitor.session;
  const now = visitor.sync;
  return {
    tables,
    session: {
      ...(merged as unknown as SessionState),
      deviceUserId: userId,
      currentUserId: userId,
      onboardingDone: true,
      themePreference,
      moreContrast,
      sounds,
      vibrations,
      appLock: shelf.session.appLock || visitor.session.appLock,
      webLock: visitor.session.webLock ?? shelf.session.webLock,
    },
    sync: {
      ...now,
      ...shelf.sync,
      pendingLogin: now.pendingLogin,
      pendingInviteCode: now.pendingInviteCode,
      pendingInviteKey: now.pendingInviteKey,
      pendingInviteCard: now.pendingInviteCard,
      // `?? []` : copie rangée par une version plus ancienne.
      pendingFeedback: [...(shelf.sync.pendingFeedback ?? []), ...now.pendingFeedback],
      pendingReports: [...(shelf.sync.pendingReports ?? []), ...now.pendingReports],
      status: 'idle',
    },
  };
}

async function allStored(): Promise<boolean> {
  const { deviceUserId } = session.get();
  const stored = (key: string, state: unknown) => isStored(key, JSON.stringify({ state, version: 1 }));
  return (
    !!deviceUserId &&
    (await stored('escale.db.v1', pickTables())) &&
    (await stored('escale.session.v1', session.get())) &&
    (await stored('escale.sync.v1', { ...syncState.get(), status: syncState.get().accountUserId ? 'idle' : 'off' }))
  );
}

/**
 * Connexion au compte `userId` : remet en place ce qui était à l'abri, avec ce que le visiteur a fait entre-temps.
 * `false` : rien n'était rangé. Lève une erreur, sans rien changer, si c'est rangé mais illisible pour l'instant ou si
 * l'appareil n'a plus la place.
 */
export async function unshelveAccount(userId: ID, email: string): Promise<boolean> {
  if (isHere(userId)) {
    // L'app s'était fermée pendant la mise à l'abri : ce qui est affiché est plus récent que la copie.
    await removeShelf(userId).catch(() => undefined);
    return false;
  }
  const raw = await readShelf(userId);
  if (raw === null) return false;
  await dropPublicCaches();
  const visitorId = session.get().deviceUserId;
  const now: Shelf = { tables: pickTables(), session: session.get(), sync: syncState.get() };
  const next = mergeShelf(JSON.parse(raw) as Shelf, visitorId ? replaceIdEverywhere(now, visitorId, userId) : now, userId);
  db.replaceAll(next.tables);
  session.set(next.session);
  syncState.set({ ...next.sync, accountUserId: userId, linkedUserId: userId, accountEmail: email, lastError: null });
  if (await allStored()) {
    await removeShelf(userId).catch(() => undefined);
    return true;
  }
  // Pas la place pour les deux : la copie s'efface et on réécrit.
  await removeShelf(userId).catch(() => undefined);
  useDbStore.setState({});
  session.set({});
  syncState.set({});
  if (await allStored()) return true;
  // Toujours pas : on revient au visiteur, dont les données tenaient, et la copie reprend sa place.
  db.replaceAll(now.tables);
  session.set(now.session);
  syncState.set(now.sync);
  await flushStorage();
  await writeShelf(userId, raw);
  throw new ServiceError('forbidden', 'no-room');
}
