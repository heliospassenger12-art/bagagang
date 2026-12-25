/**
 * Suivre et changer la clé des voyages chiffrés (le calcul est dans `src/domain/keyBoxes.ts`).
 *
 * - `followTripKeys` : avant tout échange, on rattrape les changements de clé faits par le créateur.
 * - `rotateDueKeys` : quelqu'un est parti ; le téléphone du créateur tire une nouvelle clé et en envoie une à
 *   chaque participant restant. Tant qu'il manque l'adresse de boîte d'une personne (elle n'a pas rouvert
 *   BagaGang), on attend : personne ne doit se retrouver dehors. La base, elle, a déjà fermé la porte au partant.
 */
import { db } from '@/data/db';
import { flushStorage } from '@/data/storage';
import { syncState } from '@/data/syncState';
import { boxAddress, resolveKeys, sealBox, sealPrevious, type ResolvedKeys } from '@/domain/keyBoxes';
import { keyFromText, keyToText, newKey, openCardBox } from '@/domain/sealing';
import type { ID } from '@/domain/types';

import type { KeyState, Remote } from './remote';
import { isTripSealed, secureRandom } from './vault';

/** Base pas encore à jour : on ne repose la question qu'une fois par heure. */
let absentUntil = 0;
const ABSENT_MS = 60 * 60_000;

async function readStates(remote: Remote, tripIds: ID[]): Promise<KeyState[]> {
  if (tripIds.length === 0 || Date.now() < absentUntil) return [];
  const states = await remote.keyStates(tripIds);
  if (states) return states;
  absentUntil = Date.now() + ABSENT_MS;
  return [];
}

export function resetTripKeysForTests(): void {
  absentUntil = 0;
}

const myOpenTrips = () => {
  const { onlineTripIds, tripKeys } = syncState.get();
  return onlineTripIds.filter((id) => tripKeys[id]);
};

async function resolveWith(remote: Remote, tripId: ID, me: ID, key: string): Promise<{ found: ResolvedKeys | null; last: number }> {
  const chain = await remote.keyChain(tripId);
  if (!chain) return { found: null, last: 0 };
  const selfKey = keyFromText(syncState.get().selfKey);
  return {
    found: resolveKeys(key, chain.steps, chain.boxes, { tripId, userId: me, selfKey }),
    last: Math.max(0, ...chain.steps.map((step) => step.epoch)),
  };
}

/**
 * Range une clé et ses anciennes ; la nouvelle devra rejoindre le trousseau en ligne. Le voyage est noté « à relire » :
 * des lignes fermées avec elle ont pu être reçues, et passées, avant qu'elle n'arrive.
 */
async function adoptKeys(tripId: ID, found: ResolvedKeys, reread: boolean): Promise<void> {
  const { tripKeys, tripEpochs, tripOldKeys, savedKeyTrips, rereadTripIds } = syncState.get();
  syncState.set({
    tripKeys: { ...tripKeys, [tripId]: found.key },
    tripEpochs: { ...tripEpochs, [tripId]: found.epoch },
    tripOldKeys: { ...tripOldKeys, [tripId]: found.old },
    savedKeyTrips: savedKeyTrips.filter((id) => id !== tripId),
    ...(reread ? { rereadTripIds: [...rereadTripIds.filter((id) => id !== tripId), tripId] } : {}),
  });
  await flushStorage();
}

function setStranded(tripId: ID, stranded: boolean): void {
  const others = syncState.get().strandedTripIds.filter((id) => id !== tripId);
  syncState.set({ strandedTripIds: stranded ? [...others, tripId] : others });
}

/** Rattrape les changements de clé d'un voyage. */
async function followTripKey(remote: Remote, tripId: ID, me: ID): Promise<void> {
  const before = syncState.get().tripKeys[tripId];
  if (!before) return;
  const { found, last } = await resolveWith(remote, tripId, me, before);
  if (!found || syncState.get().tripKeys[tripId] !== before) return;
  const { tripEpochs, tripOldKeys } = syncState.get();
  const known = tripEpochs[tripId] ?? 0;
  // Réponse incomplète du serveur : on ne revient jamais en arrière, on n'oublie jamais une ancienne clé.
  if (found.epoch < known) return;
  // Aucune enveloppe pour moi (entrée pendant un changement, clé personnelle perdue) : il faut un nouveau lien.
  setStranded(tripId, found.epoch < last);
  if (found.epoch === known && found.old.length <= (tripOldKeys[tripId] ?? []).length) return;
  await adoptKeys(tripId, found, true);
}

export async function followTripKeys(remote: Remote, me: ID, reread: (tripId: ID) => Promise<unknown>): Promise<void> {
  for (const state of await readStates(remote, myOpenTrips())) {
    const tripId = state.trip_id;
    const { tripEpochs, tripOldKeys, strandedTripIds } = syncState.get();
    const known = tripEpochs[tripId] ?? 0;
    if (state.epoch > known || (tripOldKeys[tripId] ?? []).length < known || strandedTripIds.includes(tripId)) {
      await followTripKey(remote, tripId, me);
    }
    if (state.due) await checkMyAddress(remote, tripId, me);
  }
  for (const tripId of syncState.get().rereadTripIds) {
    // Un voyage pas encore ouvert ici est relu juste après, par `openLockedTrips`. Coupure : on recommencera.
    if (syncState.get().openedTripIds.includes(tripId)) await reread(tripId);
    syncState.set({ rereadTripIds: syncState.get().rereadTripIds.filter((id) => id !== tripId) });
  }
}

/** Une ancienne version de l'app, ouverte ailleurs, a pu renvoyer ma carte sans l'adresse : elle repartira complète. */
async function checkMyAddress(remote: Remote, tripId: ID, me: ID): Promise<void> {
  const key = keyFromText(syncState.get().tripKeys[tripId]);
  const card = (await remote.selectWhere('trip_cards', 'trip_id', [tripId])).find((row) => row.user_id === me);
  if (!key || !card || openCardBox(card.sealed, tripId, me, key)) return;
  const { [tripId]: _sent, ...sentCards } = syncState.get().sentCards;
  syncState.set({ sentCards });
}

/**
 * Lien ouvert alors qu'une AUTRE clé est déjà gardée pour ce voyage. Acceptée si je n'en faisais plus partie, ou
 * si elle prouve qu'elle vient après la mienne (elle ouvre la chaîne des anciennes). Sinon, c'est un piège.
 */
export async function replaceTripKey(remote: Remote, tripId: ID, me: ID, key: string, wasMember: boolean): Promise<boolean> {
  const known = syncState.get().tripKeys[tripId];
  if (known === key) {
    await followTripKey(remote, tripId, me);
    return true;
  }
  const { found, last } = await resolveWith(remote, tripId, me, key);
  if (known && wasMember && !found?.old.some((old) => old.key === known)) return false;
  await adoptKeys(tripId, found ?? { key, epoch: 0, old: [] }, true);
  setStranded(tripId, !!found && found.epoch < last);
  return true;
}

/** Change la clé des voyages que quelqu'un a quittés. Renvoie ceux dont la clé vient de changer. */
export async function rotateDueKeys(remote: Remote, me: ID): Promise<ID[]> {
  const mine = myOpenTrips().filter((id) => {
    const trip = db.get('trips', id);
    return !!trip && isTripSealed(id) && (trip.createdBy === me || !trip.memberIds.includes(trip.createdBy));
  });
  const { selfKey, selfPending, keyringLocked } = syncState.get();
  const myKey = keyFromText(selfKey);
  if (!myKey || selfPending || keyringLocked) return [];
  const changed: ID[] = [];
  for (const state of await readStates(remote, mine)) {
    const tripId = state.trip_id;
    const { tripKeys, tripEpochs, tripOldKeys, openedTripIds } = syncState.get();
    const current = keyFromText(tripKeys[tripId]);
    if (!state.due || !current || state.epoch !== (tripEpochs[tripId] ?? 0) || !openedTripIds.includes(tripId)) continue;
    const members = (await remote.selectWhere('trip_members', 'trip_id', [tripId])).map((row) => row.user_id as ID);
    const cards = await remote.selectWhere('trip_cards', 'trip_id', [tripId]);
    const epoch = state.epoch + 1;
    const next = newKey(secureRandom);
    const boxes: Record<ID, string> = {};
    for (const userId of members) {
      const card = cards.find((row) => row.user_id === userId);
      // Seulement une adresse écrite avec la clé ACTUELLE : quelqu'un parti plus tôt ne peut pas en glisser une.
      const address = userId === me ? boxAddress(myKey) : openCardBox(card?.sealed, tripId, userId, current);
      if (address) boxes[userId] = safeBox(next, current, address, { tripId, epoch, userId }) ?? '';
    }
    const missing = members.filter((id) => !boxes[id]);
    syncState.set({ keyWaitsFor: { ...syncState.get().keyWaitsFor, [tripId]: missing } });
    if (members.length === 0 || missing.length > 0) continue;
    if (!(await remote.rotateTripKey(tripId, state.epoch, sealPrevious(current, next, tripId, epoch, secureRandom), boxes))) continue;
    const until = new Date().toISOString();
    await adoptKeys(tripId, {
      key: keyToText(next),
      epoch,
      old: [{ key: keyToText(current), until }, ...(tripOldKeys[tripId] ?? [])],
    }, false);
    changed.push(tripId);
  }
  return changed;
}

function safeBox(...args: [Uint8Array, Uint8Array, string, { tripId: ID; epoch: number; userId: ID }]): string | null {
  try {
    return sealBox(...args, secureRandom);
  } catch {
    return null; // adresse inutilisable
  }
}
