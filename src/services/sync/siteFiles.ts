/**
 * Les fichiers partagés, depuis le SITE (choix du 30/12). L'app du téléphone dépose et reçoit tout ; le site compte la place en
 * ligne et la connexion :
 * - il dépose seulement ce que quelqu'un d'autre voit (`domain/sharedFiles.ts`), même si cela vient d'être partagé ;
 * - il va chercher les billets d'office (il les faut sans réseau), et le reste quand un écran le demande.
 * Le chiffrement est celui du moteur : la clé vient de `sealedRemote`, le fichier est fermé et ouvert par `fileTransport.web.ts`.
 */
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { syncState } from '@/data/syncState';
import { photosOverLimit, siteFilesOf, type Viewpoint } from '@/domain/sharedFiles';
import { FILE_AUTHOR_FIELD, FILE_FIELDS, filesOf, storagePathOf, TRIP_TABLES, type RemoteRow, type TripTable } from '@/domain/sync';
import type { ID, Trip } from '@/domain/types';
import { deleteFile } from '@/services/files';
import { onWebFilesAsked, webFiles } from '@/services/webFiles';

import { RemoteFailure } from './remoteFailure';
import type { Remote } from './remote';
import { vault } from './vault';

/** Les fichiers de ce navigateur, vus par la synchro. */
export interface SiteShelf {
  /** Chemins gardés ici. */
  present(): Promise<ReadonlySet<string>>;
  /** Chemins qu'un écran veut montrer et qui ne sont pas ici. */
  asked(): ReadonlySet<string>;
  onAsked(listener: () => void): () => void;
  /** Le serveur n'a pas (encore) ce fichier. */
  lack(relativePath: string): void;
}

const browserShelf: SiteShelf = { present: webFiles.present, asked: webFiles.asked, lack: webFiles.lack, onAsked: onWebFilesAsked };
let override: SiteShelf | null | undefined;

/** Tests : joue le site (ou un téléphone, `null`). `undefined` rétablit la vraie plateforme. */
export function setSiteForTests(shelf: SiteShelf | null | undefined): void {
  override = shelf;
}

/** `null` sur un téléphone. */
export function siteShelf(): SiteShelf | null {
  if (override !== undefined) return override;
  return Platform.OS === 'web' ? browserShelf : null;
}

type FileRow = Record<string, unknown> & { id: ID; tripId: ID };

function rowsWithFiles(table: TripTable, filter: (row: FileRow) => boolean): FileRow[] {
  return (db.list(table) as unknown as FileRow[]).filter(filter);
}

/** Le fichier est en ligne : il ne repart plus d'ici. */
export function noteUploaded(path: string): void {
  const { uploadedFiles } = syncState.get();
  if (!uploadedFiles.includes(path)) syncState.set({ uploadedFiles: [...uploadedFiles, path] });
}

// ---------------------------------------------------------------------------
// Ce qui part
// ---------------------------------------------------------------------------

/** Ce que le site dépose pour chaque ligne à moi ; la limite d'un voyage n'est comptée qu'une fois. */
function outgoingPlanner(): (table: TripTable, row: FileRow) => string[] {
  const me = syncState.get().accountUserId;
  const trips = new Map<ID, { view: Viewpoint; over?: ReadonlySet<string> } | null>();
  const viewOf = (trip: Trip | undefined) =>
    // Voyage en clair, d'avant le chiffrement (ou clé absente ici) : le site n'y dépose rien.
    me && trip && vault.tripKey(trip.id) ? { view: { me, trip, albumOf: (id: ID) => db.get('albums', id) } } : null;
  return (table, row) => {
    if (!trips.has(row.tripId)) trips.set(row.tripId, viewOf(db.get('trips', row.tripId)));
    const known = trips.get(row.tripId);
    const files = known ? siteFilesOf(table, row, known.view) : [];
    if (!known || table !== 'media' || files.length === 0) return files;
    known.over ??= photosOverLimit(db.list('media', (item) => item.tripId === row.tripId), known.view);
    return files.filter((file) => !known.over?.has(file));
  };
}

/** Fichiers à déposer avec cette ligne : tous sur un téléphone, seulement ceux que quelqu'un d'autre voit sur le site. */
export function outgoingFilesOf(table: TripTable, row: FileRow): string[] {
  return siteShelf() ? outgoingPlanner()(table, row) : filesOf(table, row);
}

/** Le site d'abord par ce qui presse : un billet avant trois cents photos. */
const SITE_TABLES: readonly TripTable[] = ['tickets', 'messages', 'postcards', 'media'];

/**
 * Mes lignes dont un fichier partagé est ici mais pas en ligne : album ou billet partagé après coup, premier participant arrivé,
 * photos d'avant cette version. `given` : fichiers qu'on a renoncé à envoyer.
 */
export async function lateRows(given: (path: string) => boolean): Promise<{ table: TripTable; row: FileRow }[]> {
  const shelf = siteShelf();
  const me = syncState.get().accountUserId;
  if (!shelf || !me) return [];
  const here = await shelf.present();
  const uploaded = new Set(syncState.get().uploadedFiles);
  const planned = outgoingPlanner();
  return SITE_TABLES.flatMap((table) => {
    const isLate = (row: FileRow) => (file: string) => {
      const path = storagePathOf(row.tripId, file);
      return here.has(file) && !uploaded.has(path) && !given(path);
    };
    return rowsWithFiles(table, (row) => row[FILE_AUTHOR_FIELD[table]!] === me && syncState.isTripOnline(row.tripId))
      .filter((row) => filesOf(table, row).some(isLate(row)) && planned(table, row).some(isLate(row)))
      .map((row) => ({ table, row }));
  });
}

// ---------------------------------------------------------------------------
// Ce qui arrive
// ---------------------------------------------------------------------------

/**
 * Fichiers qu'on n'a pas pu recevoir, et quand. Supabase répond « introuvable » aussi bien pour un fichier pas encore déposé par
 * son auteur que pour un fichier refusé : on réessaie 10 min plus tard, ou dès que sa ligne revient (l'auteur la renvoie après
 * l'avoir déposé).
 */
export const failedDownloads = new Map<string, number>();
const DOWNLOAD_RETRY_MS = 10 * 60_000;

export function failedLately(path: string): boolean {
  const at = failedDownloads.get(path);
  return at !== undefined && Date.now() - at < DOWNLOAD_RETRY_MS;
}

/** On l'a demandé, et le serveur ne l'a pas (encore) : il est toujours sur l'appareil de la personne qui l'a ajouté. */
export function isElsewhere(tripId: ID, relativePath: string): boolean {
  return Platform.OS === 'web' ? webFiles.isLacking(relativePath) : failedLately(storagePathOf(tripId, relativePath));
}

/** Version (heure du serveur) de chaque ligne à fichier déjà reçue. */
export const fileRows = new Map<ID, unknown>();

/** Une ligne revient : son auteur vient peut-être de déposer le fichier qui manquait, on le redemande sans attendre. */
export function retryFilesOf(table: TripTable, raw: RemoteRow): void {
  const id = raw.id as ID;
  if (!FILE_FIELDS[table] || fileRows.get(id) === raw.synced_at) return;
  fileRows.set(id, raw.synced_at);
  const row = db.get(table, id) as unknown as FileRow | undefined;
  if (row) filesOf(table, row).forEach((file) => failedDownloads.delete(storagePathOf(row.tripId, file)));
}

const MOST_AT_ONCE = 3;
/** Fichiers en route, et réceptions pas encore finies. */
const onTheWay = new Set<string>();
const receptions = new Set<Promise<void>>();
/** Synchro arrêtée (déconnexion) : ce qui est en route finit, rien d'autre ne part. */
let closing = false;

interface Wanted {
  path: string;
  relativePath: string;
  mine: boolean;
}

/** Fichiers cités par les voyages en ligne. */
function citedFiles(me: ID): Map<string, Wanted & { ticket: boolean }> {
  const cited = new Map<string, Wanted & { ticket: boolean }>();
  for (const table of TRIP_TABLES) {
    if (!FILE_FIELDS[table]) continue;
    for (const row of rowsWithFiles(table, (one) => syncState.isTripOnline(one.tripId))) {
      for (const relativePath of filesOf(table, row)) {
        const mine = row[FILE_AUTHOR_FIELD[table]!] === me;
        cited.set(relativePath, { path: storagePathOf(row.tripId, relativePath), relativePath, mine, ticket: table === 'tickets' });
      }
    }
  }
  return cited;
}

/** Le prochain fichier à aller chercher : le dernier demandé par un écran d'abord, puis les billets. */
function nextWanted(shelf: SiteShelf, here: ReadonlySet<string>, me: ID): Wanted | null {
  const cited = citedFiles(me);
  const free = (one: Wanted) => !here.has(one.relativePath) && !onTheWay.has(one.path) && !failedLately(one.path);
  for (const relativePath of [...shelf.asked()].reverse()) {
    const one = cited.get(relativePath);
    // Voyage qui n'est pas en ligne : personne ne peut nous l'envoyer.
    if (!one) shelf.lack(relativePath);
    else if (free(one)) return one;
  }
  for (const one of cited.values()) if (one.ticket && free(one)) return one;
  return null;
}

/** Va chercher un fichier. `false` : pas de réseau, inutile d'insister maintenant. */
async function receiveOne(remote: Remote, shelf: SiteShelf, me: ID, { path, relativePath, mine }: Wanted): Promise<boolean> {
  try {
    if (await remote.downloadFile(path, relativePath)) {
      // Retiré du partage (ou compte quitté) pendant le trajet : il ne reste pas ici.
      if (syncState.get().accountUserId !== me || !citedFiles(me).has(relativePath)) await deleteFile(relativePath);
      else if (mine) noteUploaded(path);
    }
    failedDownloads.delete(path);
    return true;
  } catch (error) {
    const failure = error instanceof RemoteFailure ? error : null;
    if (!failure || (!failure.code && !failure.status)) return false;
    failedDownloads.set(path, Date.now());
    shelf.lack(relativePath);
    return true;
  }
}

async function fetchWanted(remote: Remote, shelf: SiteShelf): Promise<void> {
  const here = await shelf.present();
  const me = syncState.get().accountUserId;
  const started: Promise<void>[] = [];
  while (me && !closing && onTheWay.size < MOST_AT_ONCE) {
    const one = nextWanted(shelf, here, me);
    if (!one) break;
    onTheWay.add(one.path);
    started.push(
      receiveOne(remote, shelf, me, one).then((reached) => {
        onTheWay.delete(one.path);
        return reached ? fetchWanted(remote, shelf) : undefined;
      }),
    );
  }
  await Promise.all(started);
}

/** Site : va chercher ce qui manque, trois fichiers à la fois, sans faire attendre les messages. */
export function receiveSiteFiles(remote: Remote | null): void {
  const shelf = siteShelf();
  if (!shelf || !remote) return;
  closing = false;
  const reception = fetchWanted(remote, shelf)
    .catch((error: unknown) => console.warn('[sync] fichiers non reçus', error))
    .finally(() => receptions.delete(reception));
  receptions.add(reception);
}

export function stopSiteFiles(): void {
  closing = true;
}

/** Fin des réceptions en cours. */
export async function whenSiteFilesArrive(): Promise<void> {
  while (receptions.size > 0) await Promise.all(receptions);
}
