/**
 * Hors ligne : logique PURE (aucun import React ni Expo), testée dans offline.test.ts.
 *
 * Aujourd'hui, tout ce que contient un voyage est DÉJÀ enregistré sur le téléphone (base locale +
 * fichiers dans le dossier de l'app). Ce fichier sert à le vérifier et à le montrer :
 * 1. `selectVisibleTripData` ne garde d'un voyage que ce qu'une personne a le droit de voir ;
 * 2. `buildOfflineInventory` compte ces éléments par catégorie et liste leurs fichiers ;
 * 3. `buildOfflineReport` y ajoute l'état de chaque fichier (présent, manquant, taille).
 *
 * RÈGLE privé / partagé : tout est calculé APRÈS le tri de l'étape 1. Un élément privé d'un autre
 * participant ne laisse donc aucune trace : ni dans les nombres, ni dans les tailles, ni dans la
 * liste des fichiers manquants. Le carnet de voyage (PDF) repart du même tri.
 */
import { isPlaced } from './itinerary';
import { canView, canViewMedia, isTripMember } from './permissions';
import { postcardDesignFiles } from './postcards';
import type {
  Album,
  ChatMessage,
  Checklist,
  ChecklistItem,
  Expense,
  ID,
  MediaItem,
  Montage,
  PlanEvent,
  Postcard,
  Shareable,
  Ticket,
  Trip,
} from './types';

// ---------------------------------------------------------------------------
// 1. Ce qu'une personne voit d'un voyage
// ---------------------------------------------------------------------------

/** Les lignes d'un voyage, toutes tables confondues (privées et partagées mélangées). */
export interface TripRows {
  checklists: readonly Checklist[];
  checklistItems: readonly ChecklistItem[];
  expenses: readonly Expense[];
  planEvents: readonly PlanEvent[];
  tickets: readonly Ticket[];
  albums: readonly Album[];
  media: readonly MediaItem[];
  messages: readonly ChatMessage[];
  postcards: readonly Postcard[];
  montages: readonly Montage[];
}

/** Les mêmes lignes, réduites à ce qu'UNE personne a le droit de voir. */
export interface VisibleTripData {
  checklists: Checklist[];
  checklistItems: ChecklistItem[];
  expenses: Expense[];
  planEvents: PlanEvent[];
  tickets: Ticket[];
  albums: Album[];
  media: MediaItem[];
  messages: ChatMessage[];
  postcards: Postcard[];
  montages: Montage[];
}

export function emptyTripData(): VisibleTripData {
  return {
    checklists: [],
    checklistItems: [],
    expenses: [],
    planEvents: [],
    tickets: [],
    albums: [],
    media: [],
    messages: [],
    postcards: [],
    montages: [],
  };
}

type TripAccess = Pick<Trip, 'id' | 'memberIds'>;

/**
 * Ne garde que les lignes de CE voyage que `viewerId` a le droit de voir.
 * - élément privé / partagé : `canView` ;
 * - ligne d'une liste : visible si sa liste l'est ; photo ou vidéo : visible si son album l'est ;
 * - chat : un message pas encore parti (`pending`, `failed`) n'est visible que de son auteur.
 * Une personne qui ne participe pas au voyage ne voit rien.
 */
export function selectVisibleTripData(rows: TripRows, trip: TripAccess, viewerId: ID): VisibleTripData {
  if (!isTripMember(trip, viewerId)) return emptyTripData();
  const inTrip = <T extends { tripId: ID }>(list: readonly T[]): T[] => list.filter((row) => row.tripId === trip.id);
  const visible = <T extends Shareable & { tripId: ID }>(list: readonly T[]): T[] =>
    inTrip(list).filter((row) => canView(row, viewerId, trip));

  const checklists = visible(rows.checklists);
  const listIds = new Set(checklists.map((list) => list.id));
  const albums = visible(rows.albums);
  const albumsById = new Map(albums.map((album) => [album.id, album]));

  return {
    checklists,
    checklistItems: inTrip(rows.checklistItems).filter((item) => listIds.has(item.checklistId)),
    expenses: visible(rows.expenses),
    planEvents: visible(rows.planEvents),
    tickets: visible(rows.tickets),
    albums,
    media: inTrip(rows.media).filter((media) => canViewMedia(media, albumsById.get(media.albumId), viewerId, trip)),
    messages: inTrip(rows.messages).filter((message) => message.status === 'sent' || message.senderId === viewerId),
    postcards: visible(rows.postcards),
    montages: visible(rows.montages),
  };
}

// ---------------------------------------------------------------------------
// 2. Inventaire : nombres et fichiers par catégorie
// ---------------------------------------------------------------------------

export const OFFLINE_CATEGORIES = [
  'checklists',
  'expenses',
  'planning',
  'tickets',
  'albums',
  'chat',
  'postcards',
  'montages',
] as const;
export type OfflineCategoryId = (typeof OFFLINE_CATEGORIES)[number];

/** Nature d'un fichier, pour l'expliquer s'il manque. */
export type OfflineFileKind =
  | 'ticket-file'
  | 'photo'
  | 'video'
  | 'thumbnail'
  | 'chat-photo'
  | 'chat-video'
  | 'postcard-image'
  | 'postcard-photo'
  | 'montage-video';

export interface OfflineFileRef {
  /** Chemin relatif au dossier de l'app (ou adresse complète dans un navigateur). */
  path: string;
  category: OfflineCategoryId;
  kind: OfflineFileKind;
  /** Nom de l'élément qui utilise le fichier (billet, album, carte, montage). Vide pour le chat. */
  itemTitle: string;
}

export interface OfflineCategoryInventory {
  id: OfflineCategoryId;
  /** Éléments principaux : listes, dépenses, étapes, billets, albums, messages, cartes, montages. */
  count: number;
  /**
   * Détail utile à afficher : lignes des listes, étapes placées sur la carte, photos et vidéos des
   * albums. `null` quand il n'y a rien à préciser.
   */
  innerCount: number | null;
  /** Poids approximatif des informations écrites (titres, montants, messages…), en octets. */
  dataBytes: number;
  /** Fichiers utilisés par cette catégorie, sans doublon. */
  files: OfflineFileRef[];
}

/** Longueur d'un texte en octets (UTF-8), sans dépendre d'une API du téléphone. */
export function utf8Length(text: string): number {
  let bytes = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      // Moitié haute d'un caractère sur deux unités (émoji…) : 4 octets pour la paire.
      bytes += 4;
      index += 1;
    } else bytes += 3;
  }
  return bytes;
}

/** Poids approximatif de lignes de la base, telles qu'elles sont enregistrées (JSON). */
function rowsBytes(...lists: readonly (readonly unknown[])[]): number {
  let bytes = 0;
  for (const list of lists) {
    for (const row of list) bytes += utf8Length(JSON.stringify(row) ?? '');
  }
  return bytes;
}

/** Ajoute des fichiers sans doublon (un même chemin n'est compté qu'une fois par catégorie). */
function collectFiles(
  category: OfflineCategoryId,
  entries: readonly { path: string | null | undefined; kind: OfflineFileKind; itemTitle: string }[],
): OfflineFileRef[] {
  const seen = new Set<string>();
  const files: OfflineFileRef[] = [];
  for (const entry of entries) {
    if (typeof entry.path !== 'string' || entry.path === '' || seen.has(entry.path)) continue;
    seen.add(entry.path);
    files.push({ path: entry.path, category, kind: entry.kind, itemTitle: entry.itemTitle });
  }
  return files;
}

/** Compte ce que la personne voit, catégorie par catégorie, et liste les fichiers correspondants. */
export function buildOfflineInventory(data: VisibleTripData): OfflineCategoryInventory[] {
  const albumNames = new Map(data.albums.map((album) => [album.id, album.name]));

  const byId: Record<OfflineCategoryId, OfflineCategoryInventory> = {
    checklists: {
      id: 'checklists',
      count: data.checklists.length,
      innerCount: data.checklistItems.length,
      dataBytes: rowsBytes(data.checklists, data.checklistItems),
      files: [],
    },
    expenses: {
      id: 'expenses',
      count: data.expenses.length,
      innerCount: null,
      dataBytes: rowsBytes(data.expenses),
      files: [],
    },
    planning: {
      id: 'planning',
      count: data.planEvents.length,
      // « Sur la carte » : même règle que l'itinéraire (un transport placé à l'arrivée seulement compte).
      innerCount: data.planEvents.filter(isPlaced).length,
      dataBytes: rowsBytes(data.planEvents),
      files: [],
    },
    tickets: {
      id: 'tickets',
      count: data.tickets.length,
      innerCount: null,
      dataBytes: rowsBytes(data.tickets),
      files: collectFiles(
        'tickets',
        data.tickets.map((ticket) => ({ path: ticket.file, kind: 'ticket-file', itemTitle: ticket.title })),
      ),
    },
    albums: {
      id: 'albums',
      count: data.albums.length,
      innerCount: data.media.length,
      dataBytes: rowsBytes(data.albums, data.media),
      files: collectFiles(
        'albums',
        data.media.flatMap((media) => {
          const itemTitle = albumNames.get(media.albumId) ?? '';
          return [
            { path: media.file, kind: media.kind === 'video' ? ('video' as const) : ('photo' as const), itemTitle },
            { path: media.thumbnailFile, kind: 'thumbnail' as const, itemTitle },
          ];
        }),
      ),
    },
    chat: {
      id: 'chat',
      count: data.messages.length,
      innerCount: null,
      dataBytes: rowsBytes(data.messages),
      files: collectFiles(
        'chat',
        data.messages.flatMap((message) => [
          {
            path: message.mediaFile,
            kind: message.kind === 'video' ? ('chat-video' as const) : ('chat-photo' as const),
            itemTitle: '',
          },
          { path: message.mediaThumbnailFile, kind: 'thumbnail' as const, itemTitle: '' },
        ]),
      ),
    },
    postcards: {
      id: 'postcards',
      count: data.postcards.length,
      innerCount: null,
      dataBytes: rowsBytes(data.postcards),
      files: collectFiles(
        'postcards',
        data.postcards.flatMap((card) => [
          { path: card.frontFile, kind: 'postcard-image' as const, itemTitle: card.title },
          { path: card.backFile, kind: 'postcard-image' as const, itemTitle: card.title },
          ...postcardDesignFiles(card.design).map((path) => ({
            path,
            kind: 'postcard-photo' as const,
            itemTitle: card.title,
          })),
        ]),
      ),
    },
    montages: {
      id: 'montages',
      count: data.montages.length,
      innerCount: null,
      dataBytes: rowsBytes(data.montages),
      files: collectFiles(
        'montages',
        data.montages.flatMap((montage) => [
          { path: montage.resultFile, kind: 'montage-video' as const, itemTitle: montage.title },
          { path: montage.resultThumbnailFile, kind: 'thumbnail' as const, itemTitle: montage.title },
        ]),
      ),
    },
  };
  return OFFLINE_CATEGORIES.map((id) => byId[id]);
}

/** Chemins de tous les fichiers de l'inventaire, sans doublon : ceux qu'il faut aller contrôler. */
export function inventoryFilePaths(inventory: readonly OfflineCategoryInventory[]): string[] {
  return Array.from(new Set(inventory.flatMap((category) => category.files.map((file) => file.path))));
}

// ---------------------------------------------------------------------------
// 3. Rapport : état de chaque fichier
// ---------------------------------------------------------------------------

/**
 * - `present` : le fichier est sur le téléphone, avec sa taille ;
 * - `missing` : il est noté dans le voyage mais introuvable ;
 * - `unknown` : impossible à contrôler ici (dans un navigateur, il n'y a pas de dossier d'app).
 */
export type OfflineFileState = { status: 'present'; bytes: number } | { status: 'missing' } | { status: 'unknown' };

export interface OfflineCategoryReport {
  id: OfflineCategoryId;
  count: number;
  innerCount: number | null;
  dataBytes: number;
  /** Fichiers utilisés par la catégorie. */
  fileCount: number;
  /** Taille totale des fichiers dont la taille est connue. */
  fileBytes: number;
  /** Fichiers impossibles à contrôler (navigateur). */
  unknownFiles: number;
  missing: OfflineFileRef[];
  /** Taille occupée : informations écrites + fichiers connus. */
  bytes: number;
  /** Vrai si aucun fichier ne manque. */
  complete: boolean;
}

export interface OfflineReport {
  categories: OfflineCategoryReport[];
  total: {
    /** Tout ce qui est compté : éléments principaux, plus les lignes des listes et les photos et vidéos des albums. */
    count: number;
    /** Fichiers différents, toutes catégories confondues. */
    fileCount: number;
    fileBytes: number;
    dataBytes: number;
    unknownFiles: number;
    bytes: number;
  };
  /** Tous les fichiers manquants, sans doublon. */
  missing: OfflineFileRef[];
  /** Vrai si rien ne manque : tout le voyage (vu par cette personne) est utilisable sans réseau. */
  complete: boolean;
  /** Vrai si la taille de TOUS les fichiers est connue (faux dans un navigateur dès qu'il y a un fichier). */
  sizesKnown: boolean;
}

/** Catégories dont le détail (`innerCount`) s'ajoute au total : une liste contient des lignes, un album des médias. */
const CONTAINER_CATEGORIES: ReadonlySet<OfflineCategoryId> = new Set(['checklists', 'albums']);

function safeBytes(state: OfflineFileState | undefined): number {
  if (!state || state.status !== 'present') return 0;
  return Number.isFinite(state.bytes) && state.bytes > 0 ? Math.round(state.bytes) : 0;
}

/**
 * Assemble l'inventaire et l'état des fichiers. Un fichier sans état connu compte comme `unknown`.
 * Dans le total, un fichier utilisé par deux catégories (une photo d'album reprise sur une carte
 * postale) n'est compté qu'une fois.
 */
export function buildOfflineReport(
  inventory: readonly OfflineCategoryInventory[],
  states: ReadonlyMap<string, OfflineFileState>,
): OfflineReport {
  const categories: OfflineCategoryReport[] = inventory.map((category) => {
    let fileBytes = 0;
    let unknownFiles = 0;
    const missing: OfflineFileRef[] = [];
    for (const file of category.files) {
      const state = states.get(file.path);
      if (!state || state.status === 'unknown') unknownFiles += 1;
      else if (state.status === 'missing') missing.push(file);
      else fileBytes += safeBytes(state);
    }
    return {
      id: category.id,
      count: category.count,
      innerCount: category.innerCount,
      dataBytes: category.dataBytes,
      fileCount: category.files.length,
      fileBytes,
      unknownFiles,
      missing,
      bytes: category.dataBytes + fileBytes,
      complete: missing.length === 0,
    };
  });

  const seen = new Set<string>();
  const missing: OfflineFileRef[] = [];
  let fileBytes = 0;
  let unknownFiles = 0;
  for (const category of inventory) {
    for (const file of category.files) {
      if (seen.has(file.path)) continue;
      seen.add(file.path);
      const state = states.get(file.path);
      if (!state || state.status === 'unknown') unknownFiles += 1;
      else if (state.status === 'missing') missing.push(file);
      else fileBytes += safeBytes(state);
    }
  }
  const dataBytes = categories.reduce((sum, category) => sum + category.dataBytes, 0);
  return {
    categories,
    total: {
      count: categories.reduce(
        (sum, category) => sum + category.count + (CONTAINER_CATEGORIES.has(category.id) ? (category.innerCount ?? 0) : 0),
        0,
      ),
      fileCount: seen.size,
      fileBytes,
      dataBytes,
      unknownFiles,
      bytes: dataBytes + fileBytes,
    },
    missing,
    complete: missing.length === 0,
    sizesKnown: unknownFiles === 0,
  };
}

// ---------------------------------------------------------------------------
// Affichage d'une taille
// ---------------------------------------------------------------------------

/** Espace insécable entre le nombre et l'unité. */
const NBSP = ' ';

/**
 * Taille lisible, à la française et comme l'affiche l'iPhone (1 Ko = 1 000 octets) :
 * « 850 octets », « 1,2 Ko », « 340 Ko », « 12,4 Mo », « 1,25 Go ».
 */
export function formatBytes(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? Math.round(bytes) : 0;
  if (safe < 1000) return `${safe}${NBSP}${safe < 2 ? 'octet' : 'octets'}`;
  const units = ['Ko', 'Mo', 'Go', 'To'];
  let value = safe / 1000;
  let unit = 0;
  while (value >= 999.5 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  // Deux décimales pour les gigaoctets (un écart de 10 Mo compte), une sous 100, aucune au-delà.
  const decimals = unit >= 2 ? 2 : value < 99.95 ? 1 : 0;
  // `Number(...)` retire les zéros inutiles : « 12,0 » devient « 12 ».
  const text = String(Number(value.toFixed(decimals))).replace('.', ',');
  return `${text}${NBSP}${units[unit]}`;
}
