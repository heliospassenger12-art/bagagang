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
 * Tables synchronisées : `SYNCED_TABLES` (src/domain/sync.ts). Cas particuliers : la fiche privée
 * (`profiles`, une seule ligne par personne, lue par elle seule) et les réglages par média d'un film
 * (légendes), envoyés à part dans `montage_clips` pour ne les montrer qu'à qui voit aussi le média.
 */
import { AppState, type AppStateStatus } from 'react-native';

import { db, type Change } from '@/data/db';
import { syncState } from '@/data/syncState';
import { joinTripBudgets } from '@/domain/budget';
import { boxAddress } from '@/domain/keyBoxes';
import { isBareCard, openCard, pickCard, sealCard } from '@/domain/sealing';
import {
  MARK_TABLES,
  myReactions,
  camelToSnake,
  canPushRow,
  DEFERRED_LINKS,
  FILE_AUTHOR_FIELD,
  FILE_FIELDS,
  filesOf,
  mimeTypeOf,
  SENT_LAST,
  storagePathOf,
  cursorWithMargin,
  dequeue,
  enqueue,
  fromRemoteRow,
  isSyncedTable,
  laterOf,
  montageClipRows,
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
  TRIP_TABLES,
  type TripTable,
  withMontageClips,
} from '@/domain/sync';
import type { ChatMessage, ID, Montage, PlanEvent, TableName, Tables, Trip, User, UserProfile } from '@/domain/types';
import { isUnnamed } from '@/domain/users';
import { takeMyGuestPlaces } from '@/services/expenses';
import { deleteFile } from '@/services/files';
import { syncRemindersForCurrentUser } from '@/services/reminderSync';
import { adoptMoves } from '@/services/stepVoices';

import { supabaseClient } from './client';
import { checkDevices } from './devices';
import { RemoteFailure, supabaseRemote, type Remote } from './remote';
import { isShut, MissingKey, sealedRemote } from './sealedRemote';
import { addSteps, hasUnsaid, hearSteps, keepVoices } from './stepCards';
import { followTripKeys, rotateDueKeys } from './tripKeys';
import { checkSealing, isTripSealed, noteCompanions, syncKeyring, vault } from './vault';
import { failedDownloads, failedLately, lateRows, noteUploaded, outgoingFilesOf, receiveSiteFiles, retryFilesOf, siteShelf, stopSiteFiles, whenSiteFilesArrive } from './siteFiles';

/** Coordonnées privées et avatar d'une personne (champs de l'app ; voir `pickCard`). */
const PRIVATE_USER_FIELDS = ['lastName', 'phone', 'email', 'paypalMe', 'avatar'] as const;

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
  if (remoteOverride !== undefined) return remoteOverride ? sealedRemote(remoteOverride, vault) : null;
  if (cachedRemote) return cachedRemote;
  const client = supabaseClient();
  // Tout passe par le chiffrement : aucun autre endroit de l'app ne parle à la base des voyages.
  cachedRemote = client ? sealedRemote(supabaseRemote(client), vault) : null;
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
    case 'profiles':
      // Fiche privée : seulement la sienne, dès qu'on est connecté (elle sert dans tous les voyages).
      return !!row && row.userId === me;
    default:
      return (
        !!row &&
        syncState.isTripOnline(row.tripId as ID | undefined) &&
        canPushRow(table, row, me, table === 'media' ? db.get('albums', row.albumId as ID)?.ownerId : null)
      );
  }
}

function onLocalChange(change: Change): void {
  if (change.origin !== 'local' || !isSyncedTable(change.table)) return;
  const me = syncState.get().accountUserId;
  if (!me) return;
  const row = (change.row ?? change.before) as unknown as Record<string, unknown> | undefined;
  if (change.aside) {
    // Ma réponse, ou l'heure que je change : elles partent dans ma carte, pas avec la ligne.
    if (syncState.isTripOnline(row?.tripId as ID | undefined)) schedule(PUSH_DELAY_MS);
    return;
  }
  if (shouldSend(change.table, row, change.id, me)) {
    // Un message tout neuf : « en attente » dans la discussion jusqu'à ce qu'il soit vraiment parti.
    const fresh = change.table === 'messages' && change.op === 'upsert' && (change.before as ChatMessage | undefined)?.status !== 'sent';
    noteChange({ table: change.table, id: change.id, op: change.op, ...(fresh ? { fresh } : null) });
    return;
  }
  // Favori, réaction ou « lu » posé sur la photo ou le message d'un autre.
  if (change.op === 'upsert' && MARK_TABLES.includes(change.table) && row && syncState.isTripOnline(row.tripId as ID)) {
    noteChange({ table: change.table, id: change.id, op: 'mine' });
  }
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

/**
 * Retire du serveur les participants retirés sur ce téléphone. On n'y AJOUTE jamais personne : on
 * n'entre dans un voyage que par son invitation (`join_trip`), le créateur y est mis par la base.
 */
async function pushMembers(remote: Remote, trip: Trip): Promise<void> {
  const rows = await remote.selectWhere('trip_members', 'trip_id', [trip.id]);
  const onServer = new Set(rows.map((row) => row.user_id as ID));
  const wanted = new Set(trip.memberIds);
  // On ne retire que les personnes que CE téléphone a vues puis retirées : quelqu'un qui vient de
  // rejoindre (et que le téléphone ne connaît pas encore) reste.
  const known = new Set(syncState.get().knownMembers[trip.id] ?? []);
  const result = new Set(onServer);
  for (const userId of onServer) {
    if (!wanted.has(userId) && known.has(userId) && userId !== trip.createdBy) {
      await remote.deleteMember(trip.id, userId);
      result.delete(userId);
    }
  }
  setKnownMembers(trip.id, [...result]);
}

/** Quelqu'un que ce téléphone ne connaissait pas dans ce voyage : on le dira (`ArrivalsCard`). */
function noteArrivals(tripId: ID, memberIds: ID[]): void {
  const { knownMembers, arrivals, accountUserId } = syncState.get();
  const known = knownMembers[tripId];
  const kept = arrivals.filter((one) => one.tripId !== tripId || memberIds.includes(one.userId));
  // Première lecture du voyage ici : tout le monde est « déjà là ».
  const fresh = known ? memberIds.filter((id) => id !== accountUserId && !known.includes(id)) : [];
  if (fresh.length > 0 || kept.length < arrivals.length) {
    syncState.set({ arrivals: [...kept, ...fresh.map((userId) => ({ tripId, userId }))] });
  }
}

function setKnownMembers(tripId: ID, memberIds: ID[]): void {
  noteArrivals(tripId, memberIds);
  if (syncState.get().knownMembers[tripId]?.join() === memberIds.join()) return;
  syncState.set({ knownMembers: { ...syncState.get().knownMembers, [tripId]: memberIds } });
}

/** Vrai si une ligne attend encore son premier envoi (création dans la file). */
function waitingInOutbox(table: SyncedTable, id: ID | null | undefined): boolean {
  return !!id && syncState.get().outbox.some((entry) => entry.table === table && entry.id === id && entry.op !== 'delete');
}

/**
 * Envoie un changement. Renvoie `false` s'il faudra le renvoyer encore une fois : un billet et son
 * événement se citent l'un l'autre ; le billet part d'abord sans le lien, puis avec, une fois
 * l'événement arrivé sur le serveur.
 */
async function sendOne(remote: Remote, entry: OutboxEntry): Promise<boolean> {
  const remoteTable = remoteTableName(entry.table);
  if (entry.op === 'mine') {
    const me = syncState.get().accountUserId;
    if (!me) return true;
    if (entry.table === 'media') {
      const media = db.get('media', entry.id);
      if (media) await remote.setMediaFavorite(entry.id, media.favoriteBy.includes(me));
    } else if (entry.table === 'messages') {
      const message = db.get('messages', entry.id);
      if (message) await remote.setMessageMarks(entry.id, myReactions(message.reactions, me), message.readBy.includes(me));
    }
    return true;
  }
  if (entry.op === 'delete') {
    await remote.deleteByIds(remoteTable, [entry.id]);
    if (entry.table === 'trips') syncState.removeOnlineTrip(entry.id);
    return true;
  }
  const row = db.get(entry.table, entry.id);
  if (!row) return true; // supprimée entre-temps : sa suppression est (ou sera) dans la file
  if (entry.table === 'profiles') return sendProfile(remote, row as UserProfile);
  // Prénom passé à la première ouverture : il ne remplace jamais celui que le compte connaît déjà (2e téléphone).
  if (entry.table === 'users' && isUnnamed(row as User)) {
    const [known] = await remote.selectWhere('users', 'id', [entry.id]);
    if (known && !isUnnamed({ name: String(known.name) })) {
      applyUser(known);
      return true;
    }
  }
  await uploadFilesOf(remote, entry.table, row as unknown as Record<string, unknown>);
  const remoteRow = toRemoteRow<SyncedTable>(entry.table, row as Tables[SyncedTable]);
  let complete = true;
  const link = DEFERRED_LINKS[entry.table];
  if (link) {
    const column = camelToSnake(link.field);
    if (waitingInOutbox(link.target, remoteRow[column] as ID | null)) {
      remoteRow[column] = null;
      complete = false;
    }
  }
  await remote.save(remoteTable, remoteRow);
  if (entry.table === 'trips') await pushMembers(remote, row as Trip);
  if (entry.table === 'montages') await remote.replaceMontageClips(entry.id, montageClipRows(row as Montage));
  return complete;
}

/**
 * Fiche privée : une seule par personne sur le serveur. Si un autre téléphone en a déjà envoyé une
 * (autre identifiant), on garde la plus récente des deux, sous l'identifiant du serveur ; les budgets des deux s'ajoutent.
 */
async function sendProfile(remote: Remote, profile: UserProfile): Promise<boolean> {
  const [existing] = await remote.selectWhere('profiles', 'user_id', [profile.userId]);
  if (!existing || existing.id === profile.id) {
    await remote.save('profiles', toRemoteRow('profiles', profile));
    return true;
  }
  const server = fromRemoteRow('profiles', existing);
  const merged: UserProfile =
    profile.updatedAt > server.updatedAt
      ? { ...profile, id: server.id, createdAt: server.createdAt, tripBudgets: joinTripBudgets(server.tripBudgets, profile.tripBudgets) }
      : server;
  if (merged !== server) await remote.save('profiles', toRemoteRow('profiles', merged));
  adoptProfile(merged);
  return true;
}

/**
 * Range la fiche du serveur sur le téléphone, à la place d'une copie locale d'un autre identifiant. Y restent les budgets qu'elle ne peut
 * pas connaître : ceux des voyages qui n'existent qu'ici ; tous, si elle vient d'une version de l'app qui n'en parlait pas.
 */
function adoptProfile(server: UserProfile): void {
  const here = db
    .list('profiles', (row) => row.userId === server.userId)
    .flatMap((row) => Object.entries(row.tripBudgets ?? {}))
    .filter(([tripId]) => !server.tripBudgets || (!!db.get('trips', tripId) && !syncState.isTripOnline(tripId)));
  const profile = here.length > 0 ? { ...server, tripBudgets: joinTripBudgets(server.tripBudgets, Object.fromEntries(here)) } : server;
  db.list('profiles', (row) => row.userId === profile.userId && row.id !== profile.id).forEach((old) => {
    db.applyRemote({ table: 'profiles', op: 'delete', id: old.id, row: null, at: profile.updatedAt });
    syncState.set({ outbox: syncState.get().outbox.filter((entry) => !(entry.table === 'profiles' && entry.id === old.id)) });
  });
  db.applyRemote({ table: 'profiles', op: 'upsert', id: profile.id, row: profile, at: profile.updatedAt }, { serverWins: true });
}

/** Films reçus : on y remet les réglages par média (légendes) que le serveur accepte de nous montrer. */
async function withVisibleClips(remote: Remote, raws: RemoteRow[]): Promise<Montage[]> {
  const montages = raws.map((raw) => fromRemoteRow('montages', raw));
  if (montages.length === 0) return [];
  const clips = await remote.selectWhere('montage_clips', 'montage_id', montages.map((montage) => montage.id));
  return montages.map((montage) => withMontageClips(montage, clips));
}

/**
 * Dépose les fichiers cités par une ligne (PDF d'un billet, photo du chat) avant la ligne elle-même ; sur le site, seulement
 * ceux que quelqu'un d'autre voit (`siteFiles.ts`).
 * Un fichier refusé par le serveur n'empêche pas l'envoi de la ligne ; une coupure de réseau, si.
 */
async function uploadFilesOf(remote: Remote, table: SyncedTable, row: Record<string, unknown>): Promise<void> {
  const tripId = row.tripId as ID | undefined;
  if (!tripId) return;
  // Seul l'auteur d'une ligne dépose ses fichiers : le serveur refuse qu'on écrase celui d'un autre.
  const authorField = FILE_AUTHOR_FIELD[table];
  if (!authorField || row[authorField] !== syncState.get().accountUserId) return;
  for (const relativePath of outgoingFilesOf(table as TripTable, row as Record<string, unknown> & { id: ID; tripId: ID })) {
    const path = storagePathOf(tripId, relativePath);
    if (syncState.get().uploadedFiles.includes(path)) continue;
    try {
      if (await remote.uploadFile(path, relativePath, mimeTypeOf(relativePath))) noteUploaded(path);
      // Le site n'a rien pu en faire (illisible…) : il n'y revient qu'à la prochaine ouverture.
      else if (siteShelf()) localFailures.set(`fichier/${path}`, MAX_LOCAL_FAILURES);
    } catch (error) {
      if (error instanceof MissingKey) throw error;
      const failure = error instanceof RemoteFailure ? error : null;
      // Chiffrement impossible sur le moment (mémoire, place…) : on réessaie, puis la ligne part sans le fichier.
      if (!failure && noteLocalFailure(`fichier/${path}`) < MAX_LOCAL_FAILURES) throw new RemoteFailure(describe(error));
      // Fichier trop lourd (413), mal formé (400)… : il ne passera jamais, la ligne part sans lui.
      const refused =
        !!failure?.status && failure.status >= 400 && failure.status < 500 && failure.status !== 408 && failure.status !== 429;
      if (failure && !refused && remoteErrorAction(failure) === 'retry') throw error;
      console.warn('[sync] fichier refusé', path, error);
      // Refusé par le serveur : inutile d'insister. Problème d'ici : il repartira avec la prochaine version de la ligne.
      if (failure) {
        noteUploaded(path);
        syncState.set({ refusedFiles: [...syncState.get().refusedFiles, path] });
      }
    }
  }
}

/** Photos : on s'arrête là pour ce passage, le temps d'envoyer et de recevoir le reste. */
const FILES_PER_PASS_MS = 10_000;

/** Autre chose qu'une photo attend depuis `since` (un message écrit pendant l'envoi d'un album). */
function lighterWaits(since: number): boolean {
  return syncState.get().outbox.some((entry) => !SENT_LAST.includes(entry.table) && (entry.seq ?? 0) > since * 1000);
}

/** Site : dépose ce qui vient d'être partagé (album rempli avant, billet déjà là), puis renvoie sa ligne pour prévenir les autres. */
async function sendLateFiles(remote: Remote): Promise<void> {
  const startedAt = Date.now();
  const given = (path: string) => (localFailures.get(`fichier/${path}`) ?? 0) >= MAX_LOCAL_FAILURES;
  for (const { table, row } of await lateRows(given)) {
    if (waitingInOutbox(table, row.id)) continue;
    await uploadFilesOf(remote, table, row);
    noteChange({ table, id: row.id, op: 'upsert' });
    if (Date.now() - startedAt > FILES_PER_PASS_MS || lighterWaits(startedAt)) return;
  }
}

/** Copie sur le téléphone les fichiers des billets et du chat reçus des autres. */
async function downloadMissingFiles(remote: Remote): Promise<void> {
  if (siteShelf()) {
    await sendLateFiles(remote);
    receiveSiteFiles(remote);
    return;
  }
  for (const table of TRIP_TABLES) {
    if (!FILE_FIELDS[table]) continue;
    const rows = db.list(table, (row) => syncState.isTripOnline(row.tripId)) as unknown as Record<string, unknown>[];
    for (const row of rows) {
      for (const relativePath of filesOf(table, row)) {
        const path = storagePathOf(row.tripId as ID, relativePath);
        if (failedLately(path)) continue;
        try {
          if (await remote.downloadFile(path, relativePath)) {
            syncState.set({ filesVersion: syncState.get().filesVersion + 1 });
          }
          failedDownloads.delete(path);
        } catch (error) {
          const failure = error instanceof RemoteFailure ? error : null;
          // Pas de réseau : on s'arrête là, tout sera retenté au prochain passage.
          if (!failure || (!failure.code && !failure.status)) return;
          failedDownloads.set(path, Date.now());
        }
      }
    }
  }
}

/** Échecs dus à l'app (et non au serveur), par changement en attente. Remis à zéro au redémarrage. */
const localFailures = new Map<string, number>();
const MAX_LOCAL_FAILURES = 3;

function noteLocalFailure(key: string): number {
  const count = (localFailures.get(key) ?? 0) + 1;
  localFailures.set(key, count);
  return count;
}

/** Remet la devise du serveur. `false` : rien à corriger (le refus est alors définitif). */
async function restoreCurrency(remote: Remote, tripId: ID): Promise<boolean> {
  const [raw] = await remote.selectWhere('trips', 'id', [tripId]).catch(() => []);
  const local = db.get('trips', tripId);
  if (!raw || !local || raw.base_currency === local.baseCurrency) return false;
  const row: Trip = { ...local, baseCurrency: raw.base_currency as Trip['baseCurrency'] };
  db.applyRemote({ table: 'trips', op: 'upsert', id: tripId, row, at: local.updatedAt }, { serverWins: true });
  return true;
}

/** Envoie la file d'attente. Renvoie `false` si le serveur ne répond pas (on réessaiera). */
async function push(remote: Remote): Promise<boolean> {
  let resend = false;
  const startedAt = Date.now();
  let filesSince: number | null = null;
  let paused = false;
  for (const entry of orderOutbox(syncState.get().outbox)) {
    const last = entry.op === 'upsert' && SENT_LAST.includes(entry.table);
    if (last) {
      // Au moins une photo par passage ; les suivantes attendent si un message est arrivé, ou si cela dure.
      paused ||= filesSince !== null && (Date.now() - filesSince > FILES_PER_PASS_MS || lighterWaits(startedAt));
      filesSince ??= Date.now();
    }
    // Un film attend ses photos ; un album ne s'efface qu'après le départ de celles qu'on en a sorties, sinon elles partiraient avec lui.
    if (paused && (last || (entry.op === 'delete' && entry.table === 'albums'))) {
      resend = true;
      continue;
    }
    try {
      if (!(await sendOne(remote, entry))) {
        resend = true;
        continue;
      }
    } catch (error) {
      // Voyage chiffré dont la clé manque encore ici : ce changement attend, les autres passent.
      if (error instanceof MissingKey) continue;
      const failure = error instanceof RemoteFailure ? error : null;
      // Erreur de l'app elle-même (ligne illisible…) : 3 essais, puis on retire ce changement pour
      // qu'il ne bloque pas tous les suivants.
      const giveUp = !failure && noteLocalFailure(outboxKey(entry)) >= MAX_LOCAL_FAILURES;
      if (!giveUp && remoteErrorAction(failure) === 'retry') {
        syncState.set({ lastError: describe(error) });
        return false;
      }
      // Devise figée (une dépense existe) : on reprend celle du voyage, et les autres changements repartent.
      if (failure && entry.table === 'trips' && /currency-locked/.test(failure.message) && (await restoreCurrency(remote, entry.id))) {
        resend = true;
        continue;
      }
      // Refusé par les règles de la base : ce changement ne passera jamais, on le retire.
      console.warn('[sync] changement refusé', entry, error);
      syncState.set({ rejectedCount: syncState.get().rejectedCount + 1, lastError: describe(error) });
    }
    localFailures.delete(outboxKey(entry));
    syncState.set({ outbox: dequeue(syncState.get().outbox, entry) });
  }
  if (resend) schedule(PUSH_DELAY_MS);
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
    // Les lignes illisibles (voyage dont on n'a pas la clé…) comptent pour avancer, mais ne sont pas gardées.
    all.push(...page.filter((row) => !isShut(row)));
    page.forEach((row) => {
      cursor = laterOf(cursor, syncedAtOf(row));
    });
    if (page.length < PAGE_SIZE) break;
    since = syncedAtOf(page[page.length - 1]);
  }
  if (cursor) syncState.set({ cursors: { ...syncState.get().cursors, [table]: cursor } });
  return all;
}

/** Fiche d'une personne. Coordonnées absentes de la ligne reçue (illisibles ici) : on garde celles connues. */
function applyUser(raw: RemoteRow): void {
  const row = fromRemoteRow('users', raw);
  const known = db.get('users', row.id);
  const kept: Partial<User> = {};
  if (known) for (const field of PRIVATE_USER_FIELDS) if (!(camelToSnake(field) in raw)) kept[field] = known[field];
  applyRow('users', { ...row, ...kept });
}

function forgetContacts(userId: ID): void {
  const user = db.get('users', userId);
  if (!user) return;
  const row: User = { ...user, lastName: null, phone: null, email: null, paypalMe: null, avatar: null };
  db.applyRemote({ table: 'users', op: 'upsert', id: userId, row, at: user.updatedAt }, { serverWins: true });
}

function applyRow<K extends SyncedTable>(table: K, row: Tables[K]): void {
  // Un changement fait sur ce téléphone et pas encore envoyé passe avant la version du serveur.
  if (waitingInOutbox(table, row.id)) return;
  // Une ligne ne change jamais de voyage, et son album ou sa liste est du même voyage : sinon, un voyage en
  // clair servirait à remplacer le contenu d'un voyage chiffré.
  const { tripId, albumId, checklistId } = row as { tripId?: ID; albumId?: ID; checklistId?: ID };
  if (tripId) {
    const others = [
      db.get(table, row.id) as { tripId?: ID } | undefined,
      albumId ? db.get('albums', albumId) : undefined,
      checklistId ? db.get('checklists', checklistId) : undefined,
    ];
    if (others.some((other) => other?.tripId && other.tripId !== tripId)) return;
  }
  // Sinon, le serveur fait foi : il date lui-même chaque écriture (l'heure du téléphone peut être fausse).
  const ready = table === 'planEvents' ? (keepVoices(row as PlanEvent) as Tables[K]) : row;
  db.applyRemote({ table, op: 'upsert', id: row.id, row: ready, at: row.updatedAt }, { serverWins: true });
}

/**
 * Dernière version vue de chaque fiche et de chaque étape : les cartes ne sont relues que si l'une a changé (qui dépose sa carte
 * renvoie sa fiche). Au démarrage, elles le sont une fois.
 */
const seenRows = new Map<string, unknown>();
let stepsDue = true;

function noteSeen(table: string, rows: readonly RemoteRow[]): void {
  for (const row of rows) {
    const key = `${table}/${String(row.id)}`;
    if (seenRows.get(key) === row.synced_at) continue;
    seenRows.set(key, row.synced_at);
    stepsDue = true;
  }
}

function forgetSeen(): void {
  seenRows.clear();
  stepsDue = true;
}

/** Fichiers (chemins relatifs) cités par une ligne du téléphone. */
function localFilesOf(table: TableName, row: unknown): string[] {
  if (!row || !isSyncedTable(table) || !FILE_FIELDS[table]) return [];
  return filesOf(table, row as Record<string, unknown>);
}

/**
 * Efface du téléphone les copies de fichiers que plus aucune ligne ne cite (la ligne a été supprimée,
 * ou on ne nous la montre plus) : une photo retirée du partage ne doit pas rester sur les téléphones.
 */
function dropUnusedLocalFiles(paths: string[]): void {
  const candidates = [...new Set(paths)];
  if (candidates.length === 0) return;
  const cited = new Set<string>();
  for (const table of TRIP_TABLES) {
    if (!FILE_FIELDS[table]) continue;
    db.list(table).forEach((row) => localFilesOf(table, row).forEach((path) => cited.add(path)));
  }
  candidates.filter((path) => !cited.has(path)).forEach((path) => void deleteFile(path));
}

/** Efface du téléphone un voyage et tout ce qu'il contient (supprimé, ou la personne en a été retirée). */
export function removeTripLocally(tripId: ID): void {
  const files: string[] = [];
  db.tableNames().forEach((table: TableName) => {
    if (table === 'trips') return;
    db.list(table, (row) => (row as { tripId?: ID }).tripId === tripId).forEach((row) => {
      files.push(...localFilesOf(table, row));
      db.applyRemote({ table, op: 'delete', id: row.id, row: null, at: new Date().toISOString() });
    });
  });
  db.applyRemote({ table: 'trips', op: 'delete', id: tripId, row: null, at: new Date().toISOString() });
  dropUnusedLocalFiles(files);
  syncState.removeOnlineTrip(tripId);
  syncState.set({
    outbox: syncState.get().outbox.filter((entry) => entry.id !== tripId),
    uploadedFiles: syncState.get().uploadedFiles.filter((path) => !path.startsWith(`${tripId}/`)),
    refusedFiles: syncState.get().refusedFiles.filter((path) => !path.startsWith(`${tripId}/`)),
  });
}

/** Personnes citées par une ligne reçue (pour afficher leur prénom). */
function authorsOf(raw: RemoteRow): ID[] {
  // Un ami sans l'app qui a payé n'a pas de fiche : la demander apprendrait seulement au serveur qu'il a payé.
  const guests = Array.isArray(raw.guests) ? raw.guests.map((guest: { id?: unknown } | null) => guest?.id) : [];
  return ['paid_by', 'owner_id', 'sender_id', 'added_by', 'created_by']
    .map((column) => raw[column])
    .filter((value): value is ID => typeof value === 'string' && !guests.includes(value));
}

/** Récupère les fiches des personnes que l'on ne connaît pas encore. */
async function fetchMissingUsers(remote: Remote, ids: ID[]): Promise<void> {
  const missing = [...new Set(ids)].filter((id) => !db.get('users', id));
  if (missing.length === 0) return;
  const rows = await remote.selectWhere('users', 'id', missing);
  rows.forEach(applyUser);
}

/** Relit la liste complète des participants d'un voyage. Renvoie `false` si l'on n'en fait plus partie. */
async function refreshMembers(remote: Remote, tripId: ID, me: ID, everyone = false): Promise<boolean> {
  const rows = await remote.selectWhere('trip_members', 'trip_id', [tripId]);
  const memberIds = rows
    .slice()
    .sort((a, b) => Number(a.position) - Number(b.position))
    .map((row) => row.user_id as ID);
  if (!memberIds.includes(me)) {
    removeTripLocally(tripId);
    return false;
  }
  noteCompanions(tripId, memberIds);
  await fetchMissingUsers(remote, memberIds);
  const trip = db.get('trips', tripId);
  const known = syncState.get().knownMembers[tripId];
  if (isTripSealed(tripId)) {
    // Nouveau dans un voyage chiffré : ses coordonnées ne viennent plus que de sa carte chiffrée.
    const recheck = memberIds.filter((id) => id !== me && (everyone || !known?.includes(id)));
    if (recheck.length > 0) {
      const found = await remote.selectWhere('users', 'id', recheck);
      found.forEach(applyUser);
      // Fiche non renvoyée : ce qu'on avait de cette personne était en clair, donc peut-être faux (PayPal…).
      recheck.filter((id) => !found.some((row) => row.id === id)).forEach(forgetContacts);
    }
  }
  let merged = memberIds;
  if (trip && known && waitingInOutbox('trips', tripId)) {
    // Changement des participants pas encore envoyé : on garde les ajouts et retraits faits ici.
    const removedHere = known.filter((id) => !trip.memberIds.includes(id));
    const addedHere = trip.memberIds.filter((id) => !known.includes(id) && !memberIds.includes(id));
    merged = [...memberIds.filter((id) => !removedHere.includes(id) || id === trip.createdBy), ...addedHere];
  }
  setKnownMembers(tripId, memberIds);
  if (trip && trip.memberIds.join() !== merged.join()) {
    stepsDue = true;
    // Même `updatedAt` : seule la liste des participants change (sans passer par la file d'envoi).
    db.applyRemote({ table: 'trips', op: 'upsert', id: tripId, row: { ...trip, memberIds: merged }, at: trip.updatedAt });
  }
  return true;
}

/** Télécharge un voyage en entier (voyage rejoint, ou découvert pour la première fois). */
export async function fetchTripFully(remote: Remote, tripId: ID, me: ID): Promise<boolean> {
  const [raw] = await remote.selectWhere('trips', 'id', [tripId]);
  if (!raw) return false;
  const current = db.get('trips', tripId);
  // Voyage chiffré lu ici pour la première fois : rien n'y part avant la fin de cette lecture (`MissingKey`).
  const opening = isTripSealed(tripId) && !syncState.get().openedTripIds.includes(tripId);
  applyRow('trips', fromRemoteRow('trips', raw, { memberIds: current?.memberIds ?? [raw.created_by as ID] }));
  syncState.addOnlineTrip(tripId);
  if (!(await refreshMembers(remote, tripId, me, opening))) return false;
  const authors: ID[] = [];
  for (const table of TRIP_TABLES) {
    const rows = await remote.selectWhere(remoteTableName(table), 'trip_id', [tripId]);
    if (table === 'montages') (await withVisibleClips(remote, rows)).forEach((montage) => applyRow('montages', montage));
    else rows.forEach((raw) => applyRow(table, fromRemoteRow(table, raw)));
    rows.forEach((raw) => authors.push(...authorsOf(raw)));
  }
  stepsDue = true;
  // Anciens participants cités (payeur d'une vieille dépense, auteur d'un message…).
  await fetchMissingUsers(remote, authors);
  const { lockedTripIds, openedTripIds } = syncState.get();
  syncState.set({
    lockedTripIds: lockedTripIds.filter((id) => id !== tripId),
    ...(opening ? { openedTripIds: [...openedTripIds, tripId] } : {}),
  });
  return true;
}

// ---------------------------------------------------------------------------
// Chiffrement : clés, coordonnées, voyages à rouvrir (voir `vault.ts`)
// ---------------------------------------------------------------------------

/**
 * La clé personnelle vient d'arriver sur cet appareil : ses propres coordonnées en ligne redeviennent
 * lisibles. On réunit les deux (ce téléphone passe devant), puis tout repart chiffré.
 */
async function adoptMyself(remote: Remote, me: ID): Promise<void> {
  const [raw] = await remote.selectWhere('users', 'id', [me]);
  const local = db.get('users', me);
  if (raw && local) {
    const server = fromRemoteRow('users', raw);
    const found: Partial<User> = {};
    const before = syncState.get().contactsWhenLocked;
    for (const field of PRIVATE_USER_FIELDS) {
      if (!(camelToSnake(field) in raw)) continue;
      // Pas touché ici pendant que le trousseau était fermé : la version en ligne est la plus récente.
      const untouched = before ? (local[field] ?? null) === (before[field] ?? null) : !local[field] && !!server[field];
      if (untouched) found[field] = server[field];
    }
    if (Object.keys(found).length > 0) {
      db.applyRemote({ table: 'users', op: 'upsert', id: me, row: { ...local, ...found }, at: local.updatedAt }, { serverWins: true });
    }
  }
  // Fiche privée : la plus récente des deux (celle d'ici n'est peut-être qu'une vieille copie, ou une copie vide).
  const [online] = await remote.selectWhere('profiles', 'user_id', [me]);
  const [mine] = db.list('profiles', (row) => row.userId === me);
  const server = online ? fromRemoteRow('profiles', online) : null;
  if (server && !(mine && mine.updatedAt > server.updatedAt)) adoptProfile(server);
  syncState.set({ selfPending: false, selfFirst: false, contactsWhenLocked: null });
  noteChange({ table: 'users', id: me, op: 'upsert' });
  // Renvoyée même inchangée : une fiche d'avant le chiffrement est ainsi remplacée par sa version chiffrée.
  db.list('profiles', (row) => row.userId === me).forEach((row) => noteChange({ table: 'profiles', id: row.id, op: 'upsert' }));
}

/** Voyages chiffrés dont la clé vient d'arriver : on les relit en entier AVANT d'y envoyer quoi que ce soit. */
async function openLockedTrips(remote: Remote, me: ID): Promise<void> {
  const { lockedTripIds, openedTripIds, onlineTripIds, tripKeys } = syncState.get();
  const closed = onlineTripIds.filter((id) => !openedTripIds.includes(id));
  for (const tripId of new Set([...lockedTripIds, ...closed])) {
    if (tripKeys[tripId] && !(await fetchTripFully(remote, tripId, me))) {
      // On n'en fait plus partie, ou il a été supprimé.
      syncState.set({ lockedTripIds: syncState.get().lockedTripIds.filter((id) => id !== tripId) });
    }
  }
}

/**
 * Une ancienne version de l'app a pu ranger ici un voyage chiffré sans le comprendre (« Voyage protégé »,
 * dépenses « · »). On retire cette copie vide : la supprimer ou la modifier toucherait le vrai voyage.
 * Il revient en entier avec sa clé.
 */
function hideUnreadableTrips(): void {
  const { onlineTripIds, openedTripIds, tripKeys } = syncState.get();
  for (const tripId of onlineTripIds) {
    if (tripKeys[tripId] || openedTripIds.includes(tripId) || !isTripSealed(tripId)) continue;
    removeTripLocally(tripId);
    // Une suppression en attente ne dit pas de quel voyage elle vient : dans le doute, elle n'a pas lieu.
    syncState.set({ outbox: syncState.get().outbox.filter((entry) => entry.op !== 'delete') });
    vault.onLocked('trips', tripId);
  }
}

/** Prépare les clés avant tout envoi. Une base pas encore à jour : rien ne change. */
async function prepareKeys(remote: Remote, me: ID): Promise<void> {
  if (!(await checkSealing(remote))) return;
  hideUnreadableTrips();
  try {
    await syncKeyring(remote, me);
  } catch (error) {
    // Un refus durable (et non une coupure) ne doit pas bloquer tous les envois ; les clés restent ici.
    if (remoteErrorAction(error instanceof RemoteFailure ? error : null) === 'retry') throw error;
    console.warn('[sync] trousseau refusé', error);
  }
  await followTripKeys(remote, me, (tripId) => fetchTripFully(remote, tripId, me));
  if (syncState.get().selfPending && syncState.get().selfKey) await adoptMyself(remote, me);
  await openLockedTrips(remote, me);
}

/**
 * Dépose mes coordonnées, chiffrées, dans chaque voyage chiffré où elles ont changé ; ma fiche est
 * ensuite renvoyée, pour que les autres téléphones voient qu'il y a du nouveau. `steps` : aussi dès que j'ai quelque chose à dire
 * d'une étape (après la réception : on connaît alors toutes celles dont un autre de mes téléphones a parlé).
 */
async function sendCards(remote: Remote, me: ID, steps = false): Promise<void> {
  const user = db.get('users', me);
  // Trousseau fermé, fiche pas encore relue : ce téléphone ne connaît peut-être pas ses vraies coordonnées.
  if (!user || isUnnamed(user) || !vault.active() || !vault.selfReady()) return;
  const contacts = pickCard(toRemoteRow('users', user));
  // L'adresse de ma boîte : elle sert à me donner la prochaine clé quand quelqu'un quitte le voyage.
  const box = boxAddress(vault.selfKey() as Uint8Array);
  const empty = isBareCard(contacts);
  let sent = false;
  for (const tripId of syncState.get().onlineTripIds) {
    const key = vault.tripKey(tripId);
    const epoch = syncState.get().tripEpochs[tripId] ?? 0;
    let card: RemoteRow = { ...contacts, box };
    const print = JSON.stringify([card, epoch]);
    if (!key || syncState.get().strandedTripIds.includes(tripId) || waitingInOutbox('trips', tripId)) continue;
    if (syncState.get().sentCards[tripId] === print && !(steps && hasUnsaid(tripId, me))) continue;
    if (refusedCards.get(tripId) === print) continue;
    const mine = (await remote.selectWhere('trip_cards', 'trip_id', [tripId])).find((row) => row.user_id === me);
    if (empty && !syncState.get().sentCards[tripId]) {
      // Rien à dire et rien envoyé d'ici : on garde ce qu'un autre de mes téléphones a déposé.
      const known = vault.readingKeys(tripId).map((one) => openCard(mine?.sealed, tripId, me, one)).find((one) => one !== null);
      if (known) card = { ...known, name: contacts.name, color: contacts.color, box };
    }
    try {
      const full = addSteps(card, mine, tripId, me, key);
      await remote.saveCard(tripId, me, sealCard(full.card, tripId, me, key, vault.random));
      syncState.set({ sentCards: { ...syncState.get().sentCards, [tripId]: print } });
      full.sent();
      // Notée dans la file : même si l'app se ferme ici, les autres seront prévenus.
      noteChange({ table: 'users', id: me, op: 'upsert' });
      sent = true;
    } catch (error) {
      if (remoteErrorAction(error instanceof RemoteFailure ? error : null) === 'retry') throw error;
      console.warn('[sync] coordonnées refusées', error);
      refusedCards.set(tripId, print);
    }
  }
  if (sent) await push(remote);
}

/** Quelqu'un est parti : nouvelle clé, puis le voyage repart fermé avec elle (le prochain lien la contient). */
async function changeKeys(remote: Remote, me: ID): Promise<void> {
  let changed: ID[];
  try {
    changed = await rotateDueKeys(remote, me);
  } catch (error) {
    if (remoteErrorAction(error instanceof RemoteFailure ? error : null) === 'retry') throw error;
    console.warn('[sync] clé non changée', error);
    return;
  }
  if (changed.length === 0) return;
  for (const tripId of changed) await resealTrip(remote, tripId);
  await push(remote);
  // La nouvelle clé rejoint le trousseau, et ma carte repart avec elle.
  again = true;
}

/** Renvoie la ligne du voyage avec la clé du moment, sans écraser ce qu'un autre vient d'y changer. */
export async function resealTrip(remote: Remote, tripId: ID): Promise<void> {
  const [raw] = await remote.selectWhere('trips', 'id', [tripId]);
  const trip = db.get('trips', tripId);
  if (raw && trip) applyRow('trips', fromRemoteRow('trips', raw, { memberIds: trip.memberIds }));
  noteChange({ table: 'trips', id: tripId, op: 'upsert' });
}

/** Cartes refusées par la base depuis l'ouverture de l'app : on n'insiste pas à chaque passage. */
const refusedCards = new Map<ID, string>();

/** Au plus ce nombre de traces retenues comme « déjà appliquées » (elles ne couvrent qu'une minute). */
const MAX_APPLIED_TRACES = 2000;

/**
 * Applique les suppressions enregistrées par le serveur : ligne supprimée, ou ligne qu'on ne nous
 * montre plus (partage retiré). Les dernières traces sont RELUES à chaque passage (marge d'une
 * minute, pour ne pas en manquer une écrite en même temps) mais chacune n'est appliquée qu'UNE fois :
 * sinon un album retiré du partage puis repartagé disparaîtrait de nouveau au passage suivant.
 */
async function applyDeletions(remote: Remote, me: ID, touchedTrips: Set<ID>): Promise<void> {
  let since = cursorWithMargin(syncState.get().deletionsCursor);
  let cursor = syncState.get().deletionsCursor;
  const applied = new Set(syncState.get().appliedDeletions);
  const seen: { key: string; at: string }[] = [];
  const files: string[] = [];
  for (;;) {
    const page = await remote.deletionsSince(since, PAGE_SIZE);
    for (const deletion of page) {
      const at = normalizeTimestamp(deletion.deleted_at) as string;
      cursor = laterOf(cursor, at);
      const key = `${deletion.table_name}/${deletion.row_id}/${at}`;
      seen.push({ key, at });
      if (applied.has(key)) continue;
      if (deletion.table_name === 'trips') {
        removeTripLocally(deletion.row_id);
      } else if (deletion.table_name === 'trip_members') {
        if (!deletion.trip_id) continue;
        if (deletion.row_id === me) removeTripLocally(deletion.trip_id);
        else if (db.get('trips', deletion.trip_id)) touchedTrips.add(deletion.trip_id);
      } else {
        const table = snakeToCamel(deletion.table_name) as TableName;
        if (db.tableNames().includes(table)) {
          files.push(...localFilesOf(table, db.get(table, deletion.row_id)));
          db.applyRemote({ table, op: 'delete', id: deletion.row_id, row: null, at: deletion.deleted_at });
        }
      }
    }
    if (page.length < PAGE_SIZE) break;
    since = normalizeTimestamp(page[page.length - 1].deleted_at) as string;
  }
  dropUnusedLocalFiles(files);
  if (!cursor) return;
  // On ne retient que les traces qui seront relues au prochain passage.
  const floor = cursorWithMargin(cursor);
  syncState.set({
    deletionsCursor: cursor,
    appliedDeletions: seen
      .filter((trace) => !floor || trace.at > floor)
      .map((trace) => trace.key)
      .slice(-MAX_APPLIED_TRACES),
  });
}

/** Au plus un ménage par jour des fichiers en ligne que plus rien ne cite. */
const FILE_SWEEP_PERIOD_MS = 24 * 60 * 60_000;

/**
 * Efface du stockage en ligne MES fichiers que plus aucune ligne ne cite (billet supprimé, photo
 * remplacée, voyage supprimé) : sans cela ils resteraient sur le serveur pour toujours. Jamais
 * bloquant : au moindre échec, on réessaiera un autre jour.
 */
async function sweepOrphanFiles(remote: Remote): Promise<void> {
  const last = syncState.get().lastFileSweepAt;
  if (syncState.get().outbox.length > 0) return;
  if (last && Date.now() - Date.parse(last) < FILE_SWEEP_PERIOD_MS) return;
  try {
    const orphans = await remote.myOrphanFiles();
    if (orphans.length > 0) {
      await remote.removeFiles(orphans);
      const gone = new Set(orphans);
      syncState.set({
        uploadedFiles: syncState.get().uploadedFiles.filter((path) => !gone.has(path)),
        refusedFiles: syncState.get().refusedFiles.filter((path) => !gone.has(path)),
      });
    }
    syncState.set({ lastFileSweepAt: new Date().toISOString() });
  } catch (error) {
    console.warn('[sync] ménage des fichiers reporté', error);
  }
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
    // Avant de lire les fiches : celles de ces personnes ne valent plus en clair.
    noteCompanions(tripId, [raw.user_id as ID]);
    if (db.get('trips', tripId) && syncState.isTripOnline(tripId)) touchedTrips.add(tripId);
    else newTrips.add(tripId);
  }
  const users = await readSince(remote, 'users');
  users.forEach(applyUser);
  noteSeen('users', users);
  // Ma fiche privée (le serveur ne renvoie que la sienne). Si une fiche locale attend l'envoi, même
  // sous un autre identifiant (2e téléphone), c'est l'envoi qui choisira la plus récente des deux.
  const profileWaiting = syncState.get().outbox.some((entry) => entry.table === 'profiles');
  for (const raw of await readSince(remote, 'profiles')) {
    const profile = fromRemoteRow('profiles', raw);
    if (profile.userId === me && !profileWaiting) adoptProfile(profile);
  }
  const authors: ID[] = [];
  for (const table of TRIP_TABLES) {
    const known: RemoteRow[] = [];
    for (const raw of await readSince(remote, remoteTableName(table))) {
      const tripId = raw.trip_id as ID;
      if (db.get('trips', tripId) && syncState.isTripOnline(tripId)) {
        retryFilesOf(table, raw);
        known.push(raw);
        authors.push(...authorsOf(raw));
      } else {
        newTrips.add(tripId);
      }
    }
    if (table === 'montages') (await withVisibleClips(remote, known)).forEach((montage) => applyRow('montages', montage));
    else known.forEach((raw) => applyRow(table, fromRemoteRow(table, raw)));
    if (table === 'planEvents') noteSeen(table, known);
  }
  await fetchMissingUsers(remote, authors);

  for (const tripId of newTrips) await fetchTripFully(remote, tripId, me);
  for (const tripId of touchedTrips) if (!newTrips.has(tripId)) await refreshMembers(remote, tripId, me);
  takeMyGuestPlaces(me);

  if (stepsDue) {
    await hearSteps(remote, me);
    stepsDue = false;
    // Une étape a pu changer d'heure, ou de monde : ses rappels suivent sans attendre la prochaine ouverture.
    void syncRemindersForCurrentUser();
  }
  await adoptMoves(me);

  if (!syncState.get().pulledOnce) {
    syncState.set({ pulledOnce: true });
    // On connaît maintenant tous ses voyages : si aucun n'est en clair, les coordonnées en clair s'effacent.
    if (vault.active() && vault.selfReady() && vault.clearContacts() === 'erase' && db.get('users', me)) {
      noteChange({ table: 'users', id: me, op: 'upsert' });
    }
  }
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

async function sessionState(remote: Remote, me: ID): Promise<'ok' | 'gone' | 'unknown'> {
  try {
    return await remote.checkSession(me);
  } catch {
    return 'unknown';
  }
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
      if ((await sessionState(remote, me)) === 'gone') {
        // Plus de session, ou celle d'un autre compte : rien ne part, rien n'arrive. L'app repasse
        // en « ce téléphone seulement » ; les changements en attente partiront à la reconnexion.
        syncState.set({ accountUserId: null, accountEmail: null, status: 'off' });
        return;
      }
      syncState.set({ status: 'syncing' });
      try {
        await prepareKeys(remote, me);
        const pushed = await push(remote);
        // Le serveur ne répond pas : inutile d'essayer de lire, on réessaiera plus tard.
        if (pushed) {
          await sendCards(remote, me);
          await changeKeys(remote, me);
          await pull(remote, me);
          await sendCards(remote, me, true);
          await downloadMissingFiles(remote);
          await sweepOrphanFiles(remote);
          await checkDevices(remote).catch((error) => console.warn('[sync] appareils non lus', error));
        }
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
  forgetSeen();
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
  // Site : un écran montre une photo qui n'est pas encore ici, on va la chercher tout de suite.
  const shelf = siteShelf();
  if (shelf) stopFns.push(shelf.onAsked(() => receiveSiteFiles(currentRemote())));
  void syncNow();
  return stopSync;
}

export function stopSync(): void {
  stopFns.forEach((stop) => stop());
  stopFns = [];
  stopSiteFiles();
  if (timer) clearTimeout(timer);
  timer = null;
}

/** Arrête la synchro et attend la fin du passage en cours. `false` s'il ne finit pas à temps. */
export async function quietSync(timeoutMs = 12_000): Promise<boolean> {
  stopSync();
  let late: ReturnType<typeof setTimeout> | undefined;
  const ended = await Promise.race([
    Promise.all([running, whenSiteFilesArrive()]).then(() => true, () => true),
    new Promise<boolean>((resolve) => {
      late = setTimeout(() => resolve(false), timeoutMs);
    }),
  ]);
  clearTimeout(late);
  return ended;
}

/** Fin du passage en cours, quelle que soit sa durée. */
export async function whenSyncEnds(): Promise<void> {
  await running?.catch(() => undefined);
  await whenSiteFilesArrive();
}

/** Avant de se déconnecter : envoie ce qui attend encore, sans faire patienter plus que `timeoutMs`. */
export async function sendBeforeLeaving(timeoutMs = 8_000): Promise<void> {
  if (!syncState.get().accountUserId || syncState.get().outbox.length === 0) return;
  let late: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    syncNow().catch(() => undefined),
    new Promise<void>((resolve) => {
      late = setTimeout(resolve, timeoutMs);
    }),
  ]);
  clearTimeout(late);
}

/** Tests : attend la fin de la synchro en cours et annule les envois programmés. */
export async function settleForTests(): Promise<void> {
  failedDownloads.clear();
  localFailures.clear();
  refusedCards.clear();
  forgetSeen();
  if (timer) clearTimeout(timer);
  timer = null;
  if (running) await running;
  await whenSiteFilesArrive();
}
