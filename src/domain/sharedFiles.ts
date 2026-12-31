/**
 * Photos et billets partagés DEPUIS LE SITE : ce qui part, à quelle taille, et ce qui reste sur l'appareil (choix du 30/12).
 *
 * L'app du téléphone envoie tous les fichiers d'un voyage en ligne, chiffrés. Le site n'envoie que ce que QUELQU'UN D'AUTRE voit,
 * en plus petit : la place en ligne est comptée (1 Go en tout, 5 Go relus par mois). Un album, une photo ou un billet privé ne
 * partent jamais du site, ni une vidéo. Le chiffrement, lui, est le même (`fileTransport.web.ts`).
 */
import { audienceOf } from './permissions';
import { filesOf, type SyncedTable } from './sync';
import type { Album, ID, MediaItem, Shareable, Trip } from './types';

/** Comment un fichier part : au-delà de `keepBelow` octets ou de `maxEdge` pixels, l'image est redessinée ; au-delà de `maxBytes`, elle reste ici. */
export interface SendPlan {
  /** Plus grand côté, en pixels ; absent : le fichier part tel quel (PDF, carte Wallet). */
  maxEdge?: number;
  quality?: number;
  keepBelow?: number;
  maxBytes: number;
}

/** Une photo d'album : assez grande pour un écran et une page de livre, environ 300 Ko. */
const PHOTO: SendPlan = { maxEdge: 1600, quality: 0.75, keepBelow: 350_000, maxBytes: 1_500_000 };
export const MOST_TICKET_BYTES = 5_000_000;
/** Un billet pris en photo : le code-barres doit rester net. */
const TICKET_IMAGE: SendPlan = { maxEdge: 2048, quality: 0.8, keepBelow: 1_000_000, maxBytes: MOST_TICKET_BYTES };
const TICKET_FILE: SendPlan = { maxBytes: MOST_TICKET_BYTES };

/** Photos d'albums partagés qui partent du site, par voyage (les siennes et celles des autres). */
export const MOST_SHARED_PHOTOS = 300;

const IMAGE = /\.(jpe?g|png|webp|gif|heic|heif)$/i;

/** Ce que devient ce fichier en partant du site ; `null` : il n'en part jamais (vidéo, son, dossier inconnu). */
export function sendPlanOf(relativePath: string): SendPlan | null {
  const image = IMAGE.test(relativePath);
  if (relativePath.startsWith('tickets/')) return image ? TICKET_IMAGE : /\.(pdf|pkpass)$/i.test(relativePath) ? TICKET_FILE : null;
  return image && /^(media|chat|postcards)\//.test(relativePath) ? PHOTO : null;
}

export interface Viewpoint {
  me: ID;
  trip: Pick<Trip, 'memberIds'>;
  albumOf: (albumId: ID) => Album | undefined;
}

/** Quelqu'un d'autre que moi voit cette ligne (une photo suit son album, un message est à tout le voyage). */
export function seenByOthers(table: SyncedTable, row: object, { me, trip, albumOf }: Viewpoint): boolean {
  if (table === 'messages') return trip.memberIds.some((id) => id !== me);
  const item = table === 'media' ? albumOf((row as MediaItem).albumId) : (row as Shareable);
  return !!item?.visibility && audienceOf(item, trip).some((id) => id !== me);
}

/** Fichiers d'une ligne à MOI que le site envoie. Vide : privée, vue de personne, ou rien qui puisse partir. */
export function siteFilesOf(table: SyncedTable, row: object, view: Viewpoint): string[] {
  if (table !== 'media' && table !== 'tickets' && table !== 'messages' && table !== 'postcards') return [];
  if (!seenByOthers(table, row, view)) return [];
  return filesOf(table, row as Record<string, unknown>).filter((path) => sendPlanOf(path) !== null);
}

/**
 * Photos d'albums partagés au-delà de la limite : les dernières ajoutées, toujours les mêmes d'un passage à l'autre. Une photo
 * copiée dans deux albums ne compte qu'une fois.
 */
export function photosOverLimit(media: readonly MediaItem[], view: Viewpoint, most = MOST_SHARED_PHOTOS): Set<string> {
  const shared = media.filter((item) => item.kind === 'photo' && seenByOthers('media', item, view));
  if (shared.length <= most) return new Set();
  shared.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  return new Set([...new Set(shared.map((item) => item.file))].slice(most));
}

/** Où en sont MES photos et vidéos d'un album partagé, vu de cet appareil. */
export interface AlbumSending {
  /** Pas encore arrivées chez les autres. */
  waiting: number;
  /** Restent ici : limite du voyage atteinte. */
  over: number;
  /** Restent ici : trop lourdes, refusées, ou que ce navigateur n'a pas pu garder. */
  refused: number;
  /** Restent ici : le site n'envoie pas les vidéos. */
  videos: number;
}

export function albumSending(
  mine: readonly MediaItem[],
  known: {
    sent: (file: string) => boolean;
    refused: (file: string) => boolean;
    over: ReadonlySet<string>;
    /** Le fichier est bien sur cet appareil (sinon il est arrivé d'un autre, il n'a pas à repartir d'ici). */
    here: (file: string) => boolean;
  },
): AlbumSending {
  const out: AlbumSending = { waiting: 0, over: 0, refused: 0, videos: 0 };
  for (const { file, kind } of mine) {
    if (!known.here(file)) continue;
    // Une vidéo venue de mon téléphone est en ligne : elle, les autres l'ont.
    if (kind === 'video') out.videos += known.sent(file) ? 0 : 1;
    else if (known.refused(file)) out.refused += 1;
    else if (known.sent(file)) continue;
    else if (known.over.has(file)) out.over += 1;
    else out.waiting += 1;
  }
  return out;
}

const SIGNATURES: readonly { type: string; at: number; bytes: readonly number[] }[] = [
  { type: 'image/jpeg', at: 0, bytes: [0xff, 0xd8, 0xff] },
  { type: 'image/png', at: 0, bytes: [0x89, 0x50, 0x4e, 0x47] },
  { type: 'image/gif', at: 0, bytes: [0x47, 0x49, 0x46, 0x38] },
  { type: 'image/webp', at: 8, bytes: [0x57, 0x45, 0x42, 0x50] },
  { type: 'application/pdf', at: 0, bytes: [0x25, 0x50, 0x44, 0x46] },
];

/**
 * Le vrai type d'un fichier reçu, lu dans ses premiers octets ; `null` s'il n'est pas dans cette courte liste (l'extension
 * décide alors, `mimeTypeOf`). Jamais une page web ni un dessin SVG : le navigateur les exécuterait.
 */
export function typeOfBytes(bytes: Uint8Array): string | null {
  return SIGNATURES.find(({ at, bytes: wanted }) => wanted.every((value, index) => bytes[at + index] === value))?.type ?? null;
}
