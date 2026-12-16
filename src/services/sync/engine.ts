/**
 * Moteur de synchronisation entre téléphones.
 *
 * Principe : le téléphone garde TOUT en local (l'app marche sans réseau) et échange avec le serveur
 * seulement ce qui a changé.
 *
 * - ENVOI : chaque modification locale d'un voyage en ligne est notée dans une file d'attente
 *   (`syncState.outbox`, gardée même si l'app se ferme), puis envoyée dès que possible.
 * - RÉCEPTION : on demande au serveur les lignes écrites depuis la dernière fois (`synced_at`),
 *   et les suppressions (`sync_deletions`). Elles sont appliquées avec `db.applyRemote`, qui ne
 *   les renvoie jamais au serveur.
 * - Conflit : « le dernier qui écrit gagne » (comparaison de `updatedAt`).
 *
 * Tables synchronisées aujourd'hui : personnes, voyages (et participants), dépenses.
 */
import { AppState, type AppStateStatus } from 'react-native';

import { db, type Change } from '@/data/db';
import { syncState } from '@/data/syncState';
import {
  cursorWithMargin,
  enqueue,
  fromRemoteRow,
  isSyncedTable,
  laterOf,
  normalizeTimestamp,
  orderOutbox,
  outboxKey,
  remoteErrorAction,
  remoteTableName,
  snakeToCamel,
  syncedAtOf,
  toRemoteRow,
  type OutboxEntry,
  type RemoteRow,
  type SyncedTable,
} from '@/domain/sync';
import type { ID, TableName, Tables, Trip } from '@/domain/types';

import { supabaseClient } from './client';
import { RemoteFailure, supabaseRemote, type Remote } from './remote';

const PAGE_SIZE = 500;
const PUSH_DELAY_MS = 800;
const PULL_DELAY_MS = 400;
const PERIOD_MS = 30_000;

// ---------------------------------------------------------------------------
// Accès au serveur (remplaçable dans les tests)
// ---------------------------------------------------------------------------

let remoteOverride: Remote | null | undefined;
let cachedRemote: Remote | null = null;

/** Tests : remplace le serveur (`null` = pas de serveur). `undefined` rétablit Supabase. */
export function setRemoteForTests(remote: Remote | null | undefined): void {
  remoteOverride = remote;
}

export function currentRemote(): Remote | null {
  if (remoteOverride !== undefined) return remoteOverride;
  if (cachedRemote) return cachedRemote;
  const client = supabaseClient();
  cachedRemote = client ? supabaseRemote(client) : null;
  return cachedRemote;
}

// ---------------------------------------------------------------------------
// Quels changements locaux partent au serveur
// ---------------------------------------------------------------------------

/** Vrai si cette ligne doit être envoyée (voyage en ligne, ou la personne connectée elle-même). */
export function shouldSend(table: SyncedTable, row: Record<string, unknown> | undefined, id: ID, me: ID): boolean {
  switch (table) {
    case 'users':
      // Chacun n'écrit que sa propre fiche ; les voyageurs de démonstration restent sur le téléphone.
      return id === me && row?.isSimulated !== true;
    case 'trips':
      return syncState.isTripOnline(id);
    case 'expenses':
      return syncState.isTripOnline(row?.tripId as ID | undefined);
    default:
      return false;
  }
}

function onLocalChange(change: Change): void {
  if (change.origin !== 'local' || !isSyncedTable(change.table)) return;
  const me = syncState.get().accountUserId;
  if (!me) return;
  const row = (change.row ?? change.before) as unknown as Record<string, unknown> | undefined;
  if (!shouldSend(change.table, row, change.id, me)) return;
  noteChange({ table: change.table, id: change.id, op: change.op });
}

let seq = 0;

/** Ajoute un changement à la file d'attente et programme l'envoi. */
export function noteChange(entry: OutboxEntry): void {
  seq += 1;
  syncState.set({ outbox: enqueue(syncState.get().outbox, { ...entry, seq: Date.now() * 1000 + (seq % 1000) }) });
  schedule(PUSH_DELAY_MS);
}

// ---------------------------------------------------------------------------
// Envoi
// ---------------------------------------------------------------------------

/** Aligne les participants du serveur sur ceux du téléphone. */
async function pushMembers(remote: Remote, trip: Trip): Promise<void> {
  const rows = await remote.selectWhere('trip_members', 'trip_id', [trip.id]);
  const onServer = new Set(rows.map((row) => row.user_id as ID));
  const wanted = new Set(trip.memberIds);
  await remote.insertMembers(
    trip.memberIds
      .map((userId, position) => ({ trip_id: trip.id, user_id: userId, position }))
      .filter((row) => !onServer.has(row.user_id)),
  );
  for (const userId of onServer) {
    if (!wanted.has(userId) && userId !== trip.createdBy) await remote.deleteMember(trip.id, userId);
  }
}

async function sendOne(remote: Remote, entry: OutboxEntry): Promise<void> {
  const remoteTable = remoteTableName(entry.table);
  if (entry.op === 'delete') {
    await remote.deleteByIds(remoteTable, [entry.id]);
    if (entry.table === 'trips') syncState.removeOnlineTrip(entry.id);
    return;
  }
  const row = db.get(entry.table, entry.id);
  if (!row) return; // supprimée entre-temps : sa suppression est (ou sera) dans la file
  await remote.save(remoteTable, toRemoteRow(entry.table, row as Tables[SyncedTable]));
  if (entry.table === 'trips') await pushMembers(remote, row as Trip);
}

/** Envoie la file d'attente. Renvoie `false` si le serveur ne répond pas (on réessaiera). */
async function push(remote: Remote): Promise<boolean> {
  for (const entry of orderOutbox(syncState.get().outbox)) {
    try {
      await sendOne(remote, entry);
    } catch (error) {
      const failure = error instanceof RemoteFailure ? error : null;
      if (remoteErrorAction(failure) === 'retry') {
        syncState.set({ lastError: describe(error) });
        return false;
      }
      // Refusé par les règles de la base : ce changement ne passera jamais, on le retire.
      console.warn('[sync] changement refusé', entry, error);
      syncState.set({ rejectedCount: syncState.get().rejectedCount + 1, lastError: describe(error) });
    }
    const key = outboxKey(entry);
    // Retire l'entrée envoyée, sauf si une modification plus récente l'a remplacée pendant l'envoi.
    syncState.set({
      outbox: syncState.get().outbox.filter((item) => outboxKey(item) !== key || item.seq !== entry.seq),
    });
  }
  return true;
}

// ---------------------------------------------------------------------------
// Réception
// ---------------------------------------------------------------------------

/** Lit, page après page, les lignes d'une table écrites depuis le dernier passage. */
async function readSince(remote: Remote, table: string): Promise<RemoteRow[]> {
  const all: RemoteRow[] = [];
  let since = cursorWithMargin(syncState.get().cursors[table]);
  let cursor: string | null = syncState.get().cursors[table] ?? null;
  for (;;) {
    const page = await remote.selectSince(table, since, PAGE_SIZE);
    all.push(...page);
    page.forEach((row) => {
      cursor = laterOf(cursor, syncedAtOf(row));
    });
    if (page.length < PAGE_SIZE) break;
    since = syncedAtOf(page[page.length - 1]);
  }
  if (cursor) syncState.set({ cursors: { ...syncState.get().cursors, [table]: cursor } });
  return all;
}

function applyRow<K extends SyncedTable>(table: K, row: Tables[K]): void {
  db.applyRemote({ table, op: 'upsert', id: row.id, row, at: row.updatedAt });
}

/** Efface du téléphone un voyage et tout ce qu'il contient (supprimé, ou la personne en a été retirée). */
export function removeTripLocally(tripId: ID): void {
  db.tableNames().forEach((table: TableName) => {
    if (table === 'trips') return;
    db.list(table, (row) => (row as { tripId?: ID }).tripId === tripId).forEach((row) => {
      db.applyRemote({ table, op: 'delete', id: row.id, row: null, at: new Date().toISOString() });
    });
  });
  db.applyRemote({ table: 'trips', op: 'delete', id: tripId, row: null, at: new Date().toISOString() });
  syncState.removeOnlineTrip(tripId);
  syncState.set({ outbox: syncState.get().outbox.filter((entry) => entry.id !== tripId) });
}

/** Récupère les fiches des personnes que l'on ne connaît pas encore. */
async function fetchMissingUsers(remote: Remote, ids: ID[]): Promise<void> {
  const missing = [...new Set(ids)].filter((id) => !db.get('users', id));
  if (missing.length === 0) return;
  const rows = await remote.selectWhere('users', 'id', missing);
  rows.forEach((raw) => applyRow('users', fromRemoteRow('users', raw)));
}

/** Relit la liste complète des participants d'un voyage. Renvoie `false` si l'on n'en fait plus partie. */
async function refreshMembers(remote: Remote, tripId: ID, me: ID): Promise<boolean> {
  const rows = await remote.selectWhere('trip_members', 'trip_id', [tripId]);
  const memberIds = rows
    .slice()
    .sort((a, b) => Number(a.position) - Number(b.position))
    .map((row) => row.user_id as ID);
  if (!memberIds.includes(me)) {
    removeTripLocally(tripId);
    return false;
  }
  await fetchMissingUsers(remote, memberIds);
  const trip = db.get('trips', tripId);
  if (trip && trip.memberIds.join() !== memberIds.join()) {
    // Même `updatedAt` : seule la liste des participants change.
    applyRow('trips', { ...trip, memberIds });
  }
  return true;
}

/** Télécharge un voyage en entier (voyage rejoint, ou découvert pour la première fois). */
export async function fetchTripFully(remote: Remote, tripId: ID, me: ID): Promise<boolean> {
  const [raw] = await remote.selectWhere('trips', 'id', [tripId]);
  if (!raw) return false;
  const current = db.get('trips', tripId);
  applyRow('trips', fromRemoteRow('trips', raw, { memberIds: current?.memberIds ?? [raw.created_by as ID] }));
  syncState.addOnlineTrip(tripId);
  if (!(await refreshMembers(remote, tripId, me))) return false;
  const expenses = await remote.selectWhere('expenses', 'trip_id', [tripId]);
  expenses.forEach((row) => applyRow('expenses', fromRemoteRow('expenses', row)));
  await fetchMissingUsers(
    remote,
    expenses.flatMap((row) => [row.paid_by as ID, row.owner_id as ID]),
  );
  return true;
}

async function applyDeletions(remote: Remote, me: ID, touchedTrips: Set<ID>): Promise<void> {
  let since = cursorWithMargin(syncState.get().deletionsCursor);
  let cursor = syncState.get().deletionsCursor;
  for (;;) {
    const page = await remote.deletionsSince(since, PAGE_SIZE);
    for (const deletion of page) {
      cursor = laterOf(cursor, normalizeTimestamp(deletion.deleted_at) as string);
      if (deletion.table_name === 'trips') {
        removeTripLocally(deletion.row_id);
      } else if (deletion.table_name === 'trip_members') {
        if (!deletion.trip_id) continue;
        if (deletion.row_id === me) removeTripLocally(deletion.trip_id);
        else if (db.get('trips', deletion.trip_id)) touchedTrips.add(deletion.trip_id);
      } else {
        const table = snakeToCamel(deletion.table_name) as TableName;
        if (db.tableNames().includes(table)) {
          db.applyRemote({ table, op: 'delete', id: deletion.row_id, row: null, at: deletion.deleted_at });
        }
      }
    }
    if (page.length < PAGE_SIZE) break;
    since = normalizeTimestamp(page[page.length - 1].deleted_at) as string;
  }
  if (cursor) syncState.set({ deletionsCursor: cursor });
}

async function pull(remote: Remote, me: ID): Promise<void> {
  const touchedTrips = new Set<ID>();
  const newTrips = new Set<ID>();

  await applyDeletions(remote, me, touchedTrips);

  for (const raw of await readSince(remote, 'trips')) {
    const id = raw.id as ID;
    const current = db.get('trips', id);
    if (!current || !syncState.isTripOnline(id)) {
      newTrips.add(id);
      continue;
    }
    applyRow('trips', fromRemoteRow('trips', raw, { memberIds: current.memberIds }));
  }
  for (const raw of await readSince(remote, 'trip_members')) {
    const tripId = raw.trip_id as ID;
    if (db.get('trips', tripId) && syncState.isTripOnline(tripId)) touchedTrips.add(tripId);
    else newTrips.add(tripId);
  }
  for (const raw of await readSince(remote, 'users')) {
    applyRow('users', fromRemoteRow('users', raw));
  }
  for (const raw of await readSince(remote, 'expenses')) {
    const tripId = raw.trip_id as ID;
    if (db.get('trips', tripId) && syncState.isTripOnline(tripId)) applyRow('expenses', fromRemoteRow('expenses', raw));
    else newTrips.add(tripId);
  }

  for (const tripId of newTrips) await fetchTripFully(remote, tripId, me);
  for (const tripId of touchedTrips) if (!newTrips.has(tripId)) await refreshMembers(remote, tripId, me);
}

// ---------------------------------------------------------------------------
// Cadence : quand synchroniser
// ---------------------------------------------------------------------------

let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | null = null;

function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function schedule(delayMs: number): void {
  if (!syncState.get().accountUserId) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void syncNow();
  }, delayMs);
}

/** Envoie puis reçoit les changements. Sans effet si l'on n'est pas connecté. */
export async function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      const me = syncState.get().accountUserId;
      const remote = currentRemote();
      if (!me || !remote) {
        syncState.set({ status: 'off' });
        return;
      }
      syncState.set({ status: 'syncing' });
      try {
        const pushed = await push(remote);
        // Le serveur ne répond pas : inutile d'essayer de lire, on réessaiera plus tard.
        if (pushed) await pull(remote, me);
        syncState.set({
          status: pushed ? 'idle' : 'error',
          lastSyncAt: new Date().toISOString(),
          ...(pushed && syncState.get().outbox.length === 0 ? { lastError: null } : {}),
        });
      } catch (error) {
        // Une simple coupure de réseau est normale (métro, avion) : on ne la signale pas comme une panne.
        const networkOnly = error instanceof RemoteFailure && !error.code && !error.status;
        if (!networkOnly) console.warn('[sync] synchronisation impossible', error);
        syncState.set({ status: 'error', lastError: describe(error) });
      }
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Demande une synchronisation rapide (ex. le serveur signale un changement). */
export function requestSync(): void {
  schedule(PULL_DELAY_MS);
}

let stopFns: (() => void)[] = [];

/**
 * Branche le moteur (une seule fois, après la relecture des données du téléphone) : écoute les
 * changements locaux, le temps réel, le retour dans l'app, et synchronise toutes les 30 s.
 */
export function startSync(): () => void {
  stopSync();
  stopFns.push(db.subscribe(onLocalChange));
  const remote = currentRemote();
  if (remote && syncState.get().accountUserId) stopFns.push(remote.watch(requestSync));
  const interval = setInterval(() => {
    if (AppState.currentState === 'active') void syncNow();
  }, PERIOD_MS);
  stopFns.push(() => clearInterval(interval));
  const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
    if (state === 'active') void syncNow();
  });
  stopFns.push(() => subscription.remove());
  void syncNow();
  return stopSync;
}

export function stopSync(): void {
  stopFns.forEach((stop) => stop());
  stopFns = [];
  if (timer) clearTimeout(timer);
  timer = null;
}

/** Tests : attend la fin de la synchro en cours et annule les envois programmés. */
export async function settleForTests(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = null;
  if (running) await running;
}
