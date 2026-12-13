/**
 * Le « contrôle à l'entrée » du partage vers les réseaux sociaux.
 *
 * Fonctions PURES (aucun écran, aucun accès au téléphone) : à partir des lignes
 * de la base, elles décident quels médias l'identité affichée a le droit de
 * diffuser hors de l'app. Tout passe par `canBroadcastMedia` :
 * - média d'un album que je ne vois pas, ou album privé d'un autre → EXCLU ;
 * - média d'un autre dans un album partagé avec moi → gardé, mais il faudra
 *   confirmer avoir l'accord de son auteur avant tout partage.
 */
import { canBroadcastMedia } from '@/domain/permissions';
import { MAX_CAROUSEL } from '@/domain/social';
import type { Album, ID, MediaItem, Trip } from '@/domain/types';

/** `missing` = le média a été supprimé (ou n'a jamais existé). */
export type ExclusionReason = 'missing' | 'not-visible' | 'private-of-other';

export interface ExcludedMedia {
  mediaId: ID;
  reason: ExclusionReason;
}

/** Les médias d'un même auteur (autre que moi) pour lesquels il faut son accord. */
export interface ConsentGroup {
  authorId: ID;
  mediaIds: ID[];
  photos: number;
  videos: number;
}

export interface ShareSelection {
  /** Médias diffusables, dans l'ordre demandé, limités à `max`. */
  shareable: MediaItem[];
  /** Auteurs dont il faut l'accord (vide = rien à confirmer). */
  needsConsentFrom: ConsentGroup[];
  /** Médias écartés d'office, avec la raison. */
  excluded: ExcludedMedia[];
  /** Nombre de médias autorisés mais laissés de côté car au-delà de la limite. */
  overLimit: number;
}

export interface ShareSelectionInput {
  /** Identifiants demandés par l'écran précédent, dans l'ordre. */
  requestedIds: readonly ID[];
  /** Lignes de la table `media` (on n'y prend que les identifiants demandés). */
  media: readonly MediaItem[];
  /** Lignes de la table `albums`. */
  albums: readonly Album[];
  /** Identité affichée (« Je suis… »), jamais l'utilisateur du téléphone. */
  userId: ID;
  trip: Pick<Trip, 'id' | 'memberIds'>;
  /** Médias retirés à la main dans l'écran. */
  removedIds?: ReadonlySet<ID>;
  /** Taille maximale de la sélection (un carrousel Instagram = 10). */
  max?: number;
}

/** `"a, b,,a"` → `['a', 'b']` (paramètre d'URL `mediaIds`). */
export function parseIdList(value: string | string[] | undefined): ID[] {
  const raw = Array.isArray(value) ? value.join(',') : (value ?? '');
  const ids = raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  return Array.from(new Set(ids));
}

function time(value: string): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Identifiants à proposer : ceux passés dans l'URL, sinon tous les médias de
 * l'album demandé, du plus récent au plus ancien (même ordre que la grille de l'album).
 */
export function resolveRequestedIds(input: {
  mediaIds: readonly ID[];
  albumId: ID | null;
  media: readonly MediaItem[];
}): ID[] {
  if (input.mediaIds.length > 0) return [...input.mediaIds];
  if (!input.albumId) return [];
  return input.media
    .filter((item) => item.albumId === input.albumId)
    .sort(
      (a, b) =>
        time(b.takenAt) - time(a.takenAt) || time(b.createdAt) - time(a.createdAt) || b.id.localeCompare(a.id),
    )
    .map((item) => item.id);
}

/** Applique les règles de diffusion à la sélection demandée. */
export function buildShareSelection(input: ShareSelectionInput): ShareSelection {
  const { requestedIds, media, albums, userId, trip, removedIds } = input;
  const max = Math.max(0, input.max ?? MAX_CAROUSEL);
  const mediaById = new Map(media.map((item) => [item.id, item]));
  const albumsById = new Map(albums.map((album) => [album.id, album]));

  const allowed: { item: MediaItem; needsConsent: boolean }[] = [];
  const excluded: ExcludedMedia[] = [];

  for (const id of new Set(requestedIds)) {
    const item = mediaById.get(id);
    if (!item) {
      excluded.push({ mediaId: id, reason: 'missing' });
      continue;
    }
    const album = albumsById.get(item.albumId);
    // Un identifiant d'un autre voyage glissé dans l'URL ne doit jamais passer.
    if (item.tripId !== trip.id || (album && album.tripId !== trip.id)) {
      excluded.push({ mediaId: id, reason: 'not-visible' });
      continue;
    }
    const decision = canBroadcastMedia(item, album, userId, trip);
    if (!decision.allowed) {
      excluded.push({ mediaId: id, reason: decision.reason });
      continue;
    }
    allowed.push({ item, needsConsent: decision.needsAuthorConsent });
  }

  // Les retraits faits à la main passent avant la limite : retirer une photo
  // laisse sa place à la suivante.
  const candidates = removedIds ? allowed.filter((entry) => !removedIds.has(entry.item.id)) : allowed;
  const kept = candidates.slice(0, max);

  const groups = new Map<ID, ConsentGroup>();
  for (const { item, needsConsent } of kept) {
    if (!needsConsent) continue;
    const group = groups.get(item.authorId) ?? { authorId: item.authorId, mediaIds: [], photos: 0, videos: 0 };
    group.mediaIds.push(item.id);
    if (item.kind === 'video') group.videos += 1;
    else group.photos += 1;
    groups.set(item.authorId, group);
  }

  return {
    shareable: kept.map((entry) => entry.item),
    needsConsentFrom: Array.from(groups.values()),
    excluded,
    overLimit: candidates.length - kept.length,
  };
}

/** Tous les médias pour lesquels l'accord d'un autre participant est requis. */
export function consentMediaIds(selection: Pick<ShareSelection, 'needsConsentFrom'>): ID[] {
  return selection.needsConsentFrom.flatMap((group) => group.mediaIds);
}

/**
 * « Empreinte » de l'accord à donner. L'écran mémorise l'empreinte cochée : si
 * la liste des médias concernés change (autre identité, média ajouté par la
 * limite…), l'empreinte change et la case se décoche toute seule.
 */
export function consentKey(selection: Pick<ShareSelection, 'needsConsentFrom'>): string {
  return selection.needsConsentFrom.map((group) => `${group.authorId}:${group.mediaIds.join(',')}`).join('|');
}

/** Les boutons de partage et d'enregistrement ne sont actifs que si cette fonction dit oui. */
export function canShareNow(
  selection: Pick<ShareSelection, 'shareable' | 'needsConsentFrom'>,
  confirmedKey: string | null,
): boolean {
  if (selection.shareable.length === 0) return false;
  if (selection.needsConsentFrom.length === 0) return true;
  return confirmedKey !== null && confirmedKey === consentKey(selection);
}

export interface ExclusionSummary {
  total: number;
  missing: number;
  notVisible: number;
  privateOfOther: number;
}

/** Compte les exclusions par raison, pour les expliquer à l'écran. */
export function summarizeExcluded(excluded: readonly ExcludedMedia[]): ExclusionSummary {
  const summary: ExclusionSummary = { total: excluded.length, missing: 0, notVisible: 0, privateOfOther: 0 };
  for (const entry of excluded) {
    if (entry.reason === 'missing') summary.missing += 1;
    else if (entry.reason === 'private-of-other') summary.privateOfOther += 1;
    else summary.notVisible += 1;
  }
  return summary;
}

/** Albums d'où viennent les médias gardés, sans doublon, dans l'ordre de la sélection. */
export function sourceAlbums(shareable: readonly MediaItem[], albums: readonly Album[]): Album[] {
  const albumsById = new Map(albums.map((album) => [album.id, album]));
  const seen = new Set<ID>();
  const result: Album[] = [];
  for (const item of shareable) {
    if (seen.has(item.albumId)) continue;
    seen.add(item.albumId);
    const album = albumsById.get(item.albumId);
    if (album) result.push(album);
  }
  return result;
}
