/**
 * Partager sa position avec des personnes choisies, pour une durée choisie (règles : `src/domain/livePosition.ts`).
 *
 * - Chaque position part dans une enveloppe par personne, que le serveur et les autres participants ne peuvent pas ouvrir
 *   (`sealLetter`). Il n'y a jamais que la dernière : aucun historique, ni en ligne, ni ici.
 * - Le serveur efface tout à l'heure de fin, à l'arrêt, ou quand l'un des deux quitte le voyage.
 * - Seul l'appareil où le partage a commencé envoie des positions, et seulement quand BagaGang est ouvert.
 * - Une position reçue n'est gardée qu'en mémoire.
 */
import { create } from 'zustand';

import { flushStorage } from '@/data/storage';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { db } from '@/data/db';
import { openLetter, sealLetter } from '@/domain/keyBoxes';
import { fixAge, LONGEST_MS, openShares, readFix, SHORTEST_MS, writeFix, worthSending, type Fix, type ReceivedFix, type Shares } from '@/domain/livePosition';
import { openCardBox } from '@/domain/sealing';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';
import type { PositionTrouble } from './places';
import { currentRemote } from './sync/engine';
import { RemoteFailure, type Remote } from './sync/remote';
import { vault } from './sync/vault';

/** Ce qui manque pour partager dans ce voyage ; `null` : rien. */
export type ShareBlock = 'account' | 'offline-trip' | 'unsealed' | 'locked';

export function shareBlock(tripId: ID, actorId: ID): ShareBlock | null {
  const { accountUserId, keyringLocked } = syncState.get();
  if (!accountUserId || accountUserId !== actorId) return 'account';
  if (!syncState.isTripOnline(tripId)) return 'offline-trip';
  if (!vault.isSealedTrip(tripId)) return 'unsealed';
  // Clé absente ou dépassée ici : rien ne part avec elle.
  if (keyringLocked || !vault.selfKey() || !vault.tripKey(tripId) || !vault.isOpenedTrip(tripId)) return 'locked';
  return null;
}

/** Ma dernière position et ce qui l'empêche, pour l'écran. En mémoire seulement. */
interface Now {
  mine: Fix | null;
  trouble: PositionTrouble | null;
}
export const useMyPosition = create<Now>()(() => ({ mine: null, trouble: null }));

function requireRemote(tripId: ID, actorId: ID): Remote {
  requireTripMember(tripId, actorId);
  const remote = currentRemote();
  const block = shareBlock(tripId, actorId);
  if (!remote || block === 'account') throw new ServiceError('needs-account');
  if (block) throw new ServiceError('forbidden', block);
  return remote;
}

function fromRemote(error: unknown): ServiceError {
  if (error instanceof ServiceError) return error;
  if (error instanceof RemoteFailure && (error.code || error.status)) return new ServiceError('forbidden', error.message);
  return new ServiceError('network', error instanceof Error ? error.message : String(error));
}

/** Les adresses déjà lues, relues toutes les heures (un nouveau téléphone peut en changer). */
const addresses = new Map<string, string>();
const ADDRESSES_MS = 60 * 60_000;
let addressesAt = 0;

/** Les partages qui sont en train de partir : un arrêt demandé entre-temps les annule. */
const starting = new Set<{ tripId: ID; halted: (id: ID) => boolean }>();

/** Partages et arrêts partent UN PAR UN, dans l'ordre : un arrêt n'est jamais doublé par ce qu'il devait arrêter. */
let line: Promise<unknown> = Promise.resolve();
function inLine<T>(work: () => Promise<T>): Promise<T> {
  const mine = line.then(work, work);
  line = mine.catch(() => undefined);
  return mine;
}

/** L'adresse de la boîte de chaque participant qui en a une : lui seul ouvrira ce qui y est mis. */
async function boxesOf(remote: Remote, tripId: ID, viewerIds: readonly ID[]): Promise<Map<ID, string>> {
  const key = vault.tripKey(tripId);
  const { tripEpochs } = syncState.get();
  if (Math.abs(Date.now() - addressesAt) > ADDRESSES_MS) {
    addresses.clear();
    addressesAt = Date.now();
  }
  const slot = (id: ID) => `${tripId}/${tripEpochs[tripId] ?? 0}/${id}`;
  if (key && viewerIds.some((id) => !addresses.has(slot(id)))) {
    for (const card of await remote.selectWhere('trip_cards', 'trip_id', [tripId])) {
      const box = openCardBox(card.sealed, tripId, card.user_id as ID, key);
      if (box) addresses.set(slot(card.user_id as ID), box);
    }
  }
  return new Map(viewerIds.flatMap((id) => (addresses.has(slot(id)) ? [[id, addresses.get(slot(id)) as string] as const] : [])));
}

const blockedBy = (actorId: ID): readonly ID[] => session.get().blockedByUser[actorId] ?? [];

/**
 * Avec qui je peux partager. Une personne qui n'a pas ouvert BagaGang depuis longtemps n'a pas encore de boîte : elle
 * n'est pas dans la réponse.
 */
export async function reachableMembers(tripId: ID, actorId: ID): Promise<ID[]> {
  try {
    const remote = requireRemote(tripId, actorId);
    const { memberIds } = requireTripMember(tripId, actorId);
    const blocked = blockedBy(actorId);
    const others = memberIds.filter((id) => id !== actorId && !blocked.includes(id));
    addresses.clear();
    return [...(await boxesOf(remote, tripId, others)).keys()];
  } catch (error) {
    throw fromRemote(error);
  }
}

function seal(tripId: ID, from: ID, fix: Fix, boxes: ReadonlyMap<ID, string>): Record<ID, string> {
  const key = vault.tripKey(tripId);
  if (!key) throw new ServiceError('forbidden', 'locked');
  const text = writeFix(fix, Date.now());
  return Object.fromEntries([...boxes].map(([to, address]) => [to, sealLetter(text, key, address, { tripId, from, to }, vault.random)]));
}

function keepShares(tripId: ID, viewers: Record<ID, string>): void {
  const { [tripId]: _before, ...others } = syncState.get().positionShares;
  syncState.set({ positionShares: Object.keys(viewers).length > 0 ? { ...others, [tripId]: viewers } : others });
}

/** Partage ma position avec ces personnes jusqu'à `endsAt` (ou change la durée d'un partage). */
export async function sharePosition(tripId: ID, input: { viewerIds: readonly ID[]; endsAt: number; fix: Fix }, actorId: ID): Promise<void> {
  const remote = requireRemote(tripId, actorId);
  const { memberIds } = requireTripMember(tripId, actorId);
  const { endsAt, fix } = input;
  const viewerIds = [...new Set(input.viewerIds)];
  const blocked = blockedBy(actorId);
  if (viewerIds.length === 0 || viewerIds.some((id) => id === actorId || !memberIds.includes(id) || blocked.includes(id))) throw new ServiceError('invalid', 'viewers');
  const length = endsAt - Date.now();
  if (!(length >= SHORTEST_MS && length <= LONGEST_MS + 60_000)) throw new ServiceError('invalid', 'duration');
  const until = new Date(endsAt).toISOString();
  const start = { tripId, halted: (_id: ID): boolean => false };
  starting.add(start);
  const share = async () => {
    // Un arrêt encore en attente ne doit pas arriver APRÈS ce nouveau partage.
    await sendStops(remote);
    const boxes = await boxesOf(remote, tripId, viewerIds);
    if (boxes.size < viewerIds.length) throw new ServiceError('invalid', 'no box');
    const end = await remote.sharePosition(tripId, Math.round(Math.min(length, LONGEST_MS) / 1000), seal(tripId, actorId, fix, boxes));
    if (end === null) throw new ServiceError('forbidden', 'not ready');
    // Pendant ce temps : arrêté, bloqué ou déconnecté ? Alors ce partage-là ne commence pas.
    const now = syncState.get();
    const nowBlocked = blockedBy(actorId);
    const gone = viewerIds.filter((id) => now.accountUserId !== actorId || nowBlocked.includes(id) || start.halted(id));
    if (gone.length > 0) await remote.stopPosition(tripId, gone);
    const kept = viewerIds.filter((id) => !gone.includes(id));
    if (kept.length > 0) keepShares(tripId, { ...now.positionShares[tripId], ...Object.fromEntries(kept.map((id) => [id, until])) });
    return kept.length > 0;
  };
  let started: boolean;
  try {
    started = await inLine(share);
  } catch (error) {
    throw fromRemote(error);
  } finally {
    starting.delete(start);
  }
  if (!started) throw new ServiceError('forbidden', 'halted');
  lastSent.set(tripId, { fix, sentAt: Date.now() });
  useMyPosition.setState({ mine: fix, trouble: null });
  await flushStorage();
}

/**
 * Arrête de partager, tout de suite sur ce téléphone. Sans réseau, la dernière position est effacée du serveur dès qu'il
 * revient (`false`), ou à l'heure de fin.
 */
export async function stopSharing(tripId: ID | null, viewerIds: readonly ID[] | null, actorId: ID): Promise<boolean> {
  if (syncState.get().accountUserId !== actorId) throw new ServiceError('forbidden', 'not the account owner');
  for (const start of starting) {
    if (tripId !== null && start.tripId !== tripId) continue;
    const before = start.halted;
    start.halted = (id) => viewerIds === null || viewerIds.includes(id) || before(id);
  }
  const { positionShares, positionStops } = syncState.get();
  const kept: Shares = {};
  for (const [id, viewers] of Object.entries(positionShares)) {
    const left = tripId !== null && id !== tripId ? viewers : Object.fromEntries(Object.entries(viewers).filter(([viewer]) => viewerIds !== null && !viewerIds.includes(viewer)));
    if (Object.keys(left).length > 0) kept[id] = left;
  }
  syncState.set({
    positionShares: kept,
    positionStops: [...positionStops, ...(viewerIds === null ? [{ tripId, viewerId: null }] : viewerIds.map((viewerId) => ({ tripId, viewerId })))],
  });
  if (Object.keys(kept).length === 0) useMyPosition.setState({ mine: null, trouble: null });
  await flushStorage();
  return flushPositionStops();
}

async function sendStops(remote: Remote): Promise<void> {
  for (const stop of syncState.get().positionStops) {
    await remote.stopPosition(stop.tripId, stop.viewerId === null ? null : [stop.viewerId]);
    syncState.set({ positionStops: syncState.get().positionStops.filter((one) => one !== stop) });
  }
}

/** Envoie les arrêts faits sans réseau. */
export async function flushPositionStops(): Promise<boolean> {
  const remote = currentRemote();
  if (syncState.get().positionStops.length === 0) return true;
  if (!remote || !syncState.get().accountUserId) return false;
  try {
    await inLine(() => sendStops(remote));
    return true;
  } catch {
    return false;
  }
}

/**
 * Avant de se déconnecter ou de réinitialiser : plus personne ne doit voir où je suis, même si le partage a commencé sur
 * un autre appareil. `false` : le serveur n'a pas pu être prévenu, et une position est peut-être encore visible.
 */
export async function hideMyPosition(): Promise<boolean> {
  const { accountUserId, positionShares, positionStops } = syncState.get();
  if (!accountUserId) return true;
  const known = Object.keys(myShares(positionShares)).length > 0 || positionStops.length > 0;
  const told = await stopSharing(null, null, accountUserId).catch(() => false);
  return told || !known;
}

/** Mes autres appareils viennent d'être déconnectés : ce qu'ils partageaient s'arrête aussi. */
export async function stopElsewhere(): Promise<void> {
  const { accountUserId, onlineTripIds } = syncState.get();
  if (!accountUserId) return;
  for (const tripId of onlineTripIds) {
    if (shareBlock(tripId, accountUserId)) continue;
    const read = await readPositions(tripId, accountUserId).catch(() => null);
    const others = (read?.mine ?? []).filter((share) => share.elsewhere).map((share) => share.viewerId);
    if (others.length > 0) await stopSharing(tripId, others, accountUserId);
  }
}

const lastSent = new Map<ID, { fix: Fix; sentAt: number }>();
let sending = false;

/** Mes partages en cours depuis cet appareil. */
export function myShares(shares: Shares = syncState.get().positionShares, now = Date.now()): Shares {
  return openShares(shares, (tripId) => db.get('trips', tripId)?.memberIds ?? [], now);
}

/** Un partage fini ne laisse pas de trace sur l'appareil. */
export function forgetEndedShares(): void {
  const before = syncState.get().positionShares;
  const open = myShares(before);
  const count = (shares: Shares) => Object.values(shares).reduce((sum, viewers) => sum + Object.keys(viewers).length, 0);
  if (count(open) === count(before)) return;
  syncState.set({ positionShares: open });
  if (count(open) === 0) useMyPosition.setState({ mine: null, trouble: null });
}

/** Une nouvelle position du téléphone : elle part à ceux que j'ai choisis, si elle apporte quelque chose. */
export async function sendPosition(fix: Fix): Promise<void> {
  // Une position arrivée après l'arrêt : oubliée.
  if (Object.keys(myShares()).length === 0) return;
  useMyPosition.setState({ mine: fix, trouble: null });
  const me = syncState.get().accountUserId;
  const remote = currentRemote();
  if (sending || !me || !remote) return;
  sending = true;
  try {
    const shares = myShares();
    for (const [tripId, viewers] of Object.entries(shares)) {
      const now = Date.now();
      if (shareBlock(tripId, me) || !worthSending(fix, lastSent.get(tripId) ?? null, now)) continue;
      const boxes = await boxesOf(remote, tripId, Object.keys(viewers));
      // Arrêté pendant ce temps : rien ne part.
      const still = myShares()[tripId] ?? {};
      const left = new Map([...boxes].filter(([id]) => still[id]));
      if (left.size === 0) continue;
      lastSent.set(tripId, { fix, sentAt: now });
      const open = new Set((await remote.movePosition(tripId, seal(tripId, me, fix, left))).map((one) => one.viewer_id));
      // Arrêté depuis un autre appareil, ou fini : cet appareil s'arrête aussi.
      const after = syncState.get().positionShares[tripId] ?? {};
      const gone = Object.keys(viewers).filter((id) => !open.has(id) && after[id] === viewers[id]);
      if (gone.length > 0) keepShares(tripId, Object.fromEntries(Object.entries(after).filter(([id]) => !gone.includes(id))));
    }
  } catch {
    // Pas de réseau : la prochaine position réessaiera.
    lastSent.clear();
  } finally {
    sending = false;
  }
}

/** Quelqu'un que je vois. */
export interface SeenPerson {
  userId: ID;
  fix: Fix;
  /** Instant de la position, à l'heure de CE téléphone (ms). */
  at: number;
  endsAt: number;
}

export interface MyShare {
  viewerId: ID;
  endsAt: number;
  /** Partagé depuis un autre de mes appareils. */
  elsewhere: boolean;
}

export interface TripPositions {
  seen: SeenPerson[];
  mine: MyShare[];
}

/** La base en ligne ne connaît pas encore les positions : on ne le lui redemande qu'une fois par heure. */
const ASK_AGAIN_MS = 60 * 60_000;
let missingSince: number | null = null;

/** Les positions que l'on me montre et mes partages ; `null` si la base en ligne ne sait pas encore le faire. */
export async function readPositions(tripId: ID, actorId: ID): Promise<TripPositions | null> {
  try {
    const remote = requireRemote(tripId, actorId);
    if (missingSince !== null && Math.abs(Date.now() - missingSince) < ASK_AGAIN_MS) return null;
    const rows = await remote.tripPositions(tripId);
    missingSince = rows ? null : Date.now();
    if (!rows) return null;
    if (!syncState.get().positionsReady) syncState.set({ positionsReady: true });
    const now = Date.now();
    const { memberIds } = requireTripMember(tripId, actorId);
    const blocked = blockedBy(actorId);
    const selfKey = vault.selfKey();
    const here = syncState.get().positionShares[tripId] ?? {};
    const seen: SeenPerson[] = [];
    const mine: MyShare[] = [];
    for (const row of rows) {
      // Ce que dit le serveur est vérifié comme le reste.
      if (!Number.isFinite(row.left_seconds) || !Number.isFinite(row.age_seconds) || row.left_seconds <= 0) continue;
      const endsAt = now + Math.min(row.left_seconds * 1000, LONGEST_MS);
      if (row.user_id === actorId ? mine.some((one) => one.viewerId === row.viewer_id) : seen.some((one) => one.userId === row.user_id)) continue;
      if (row.user_id === actorId) {
        mine.push({ viewerId: row.viewer_id, endsAt, elsewhere: !here[row.viewer_id] });
        continue;
      }
      if (row.viewer_id !== actorId || !selfKey || !memberIds.includes(row.user_id) || blocked.includes(row.user_id)) continue;
      const route = { tripId, from: row.user_id, to: actorId };
      let fix: ReceivedFix | null = null;
      for (const key of vault.readingKeys(tripId)) fix ??= readFix(openLetter(row.box, key, selfKey, route));
      if (fix) seen.push({ userId: row.user_id, fix, at: now - fixAge(fix, row.age_seconds, now), endsAt });
    }
    return { seen: seen.sort((a, b) => b.at - a.at), mine };
  } catch (error) {
    throw fromRemote(error);
  }
}

export function resetPositionsForTests(): void {
  addresses.clear();
  lastSent.clear();
  sending = false;
  missingSince = null;
  addressesAt = 0;
  starting.clear();
  line = Promise.resolve();
  useMyPosition.setState({ mine: null, trouble: null });
}
