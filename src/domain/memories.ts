/**
 * Espace « Souvenirs » : ce qu'une personne garde dans l'app, tous voyages confondus
 * (cartes postales, vidéos, albums, favoris), y compris après la fin d'un voyage.
 *
 * Logique PURE, et mêmes règles privé / partagé que partout ailleurs :
 * - seuls les voyages dont la personne est PARTICIPANTE donnent des souvenirs ;
 * - dans un voyage, seulement ce qu'elle a le droit de voir (`canView`, `canViewMedia`).
 * Rien d'un élément privé d'un autre participant ne sort d'ici : ni l'élément, ni son compteur.
 */
import { todayISO, tripStatus } from './dates';
import { canView, canViewMedia, isTripMember } from './permissions';
import type { Album, ID, ISODate, ISODateTime, MediaItem, Montage, Postcard, Trip } from './types';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Filtres proposés en haut de l'écran. */
export const MEMORY_FILTERS = ['all', 'postcards', 'videos', 'albums', 'favorites'] as const;
export type MemoryFilter = (typeof MEMORY_FILTERS)[number];

export function isMemoryFilter(value: unknown): value is MemoryFilter {
  return typeof value === 'string' && (MEMORY_FILTERS as readonly string[]).includes(value);
}

/** Lignes brutes de la base (tous voyages, toutes personnes) : `buildMemories` fait le tri. */
export interface MemoryRows {
  trips: readonly Trip[];
  albums: readonly Album[];
  media: readonly MediaItem[];
  postcards: readonly Postcard[];
  montages: readonly Montage[];
}

/** Un album gardé en souvenir : sa couverture et ce qu'il contient. */
export interface AlbumMemory {
  album: Album;
  /** Médias de l'album (tous visibles, puisque l'album l'est), du plus récent au plus ancien. */
  media: MediaItem[];
  /** Média de couverture (choisi par le propriétaire, sinon le plus récent qui a une image). */
  cover: MediaItem | undefined;
  photos: number;
  videos: number;
}

/** Les souvenirs d'UN voyage que la personne a le droit de voir. */
export interface TripMemories {
  trip: Trip;
  /** Le voyage est terminé (ses souvenirs restent dans l'app). */
  finished: boolean;
  /** Cartes postales, les plus récentes d'abord. */
  postcards: Postcard[];
  /** Montages TERMINÉS (vidéo rapportée), les plus récents d'abord. */
  montages: Montage[];
  /** Vidéos des albums, les plus récentes d'abord. */
  videos: MediaItem[];
  /** Albums : ceux qui contiennent quelque chose d'abord. */
  albums: AlbumMemory[];
  /** Photos et vidéos que la personne a mises en favori (dans les albums qu'elle voit encore). */
  favorites: MediaItem[];
}

export interface MemoryCounts {
  postcards: number;
  /** Montages terminés + vidéos des albums. */
  videos: number;
  albums: number;
  /** Photos rangées dans les albums. */
  photos: number;
  favorites: number;
  /** Cartes postales + vidéos + albums (un favori est déjà compté dans son album). */
  all: number;
}

/** Un souvenir mis en avant dans la rangée « À la une ». */
export type FeaturedMemory =
  | { kind: 'postcard'; key: string; date: ISODateTime; trip: Trip; postcard: Postcard }
  | { kind: 'montage'; key: string; date: ISODateTime; trip: Trip; montage: Montage }
  | { kind: 'video'; key: string; date: ISODateTime; trip: Trip; media: MediaItem };

/** Nombre de souvenirs dans la rangée « À la une ». */
export const FEATURED_LIMIT = 8;

// ---------------------------------------------------------------------------
// Petits outils de tri
// ---------------------------------------------------------------------------

function time(iso: string | null | undefined): number {
  const value = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(value) ? 0 : value;
}

/** Du plus récent au plus ancien, avec un départage stable (deux écrans montrent le même ordre). */
function newestFirst<T extends { id: ID }>(items: readonly T[], dateOf: (item: T) => string): T[] {
  return [...items].sort((a, b) => time(dateOf(b)) - time(dateOf(a)) || a.id.localeCompare(b.id));
}

/** Fichier IMAGE d'un média : la photo elle-même, ou la miniature d'une vidéo. */
function hasPreview(media: Pick<MediaItem, 'kind' | 'file' | 'thumbnailFile'>): boolean {
  return media.kind === 'photo' ? !!media.file : !!media.thumbnailFile;
}

/** Couverture d'un album : le média choisi s'il est toujours là, sinon le plus récent qui a une image. */
function coverOf(album: Pick<Album, 'coverMediaId'>, newest: readonly MediaItem[]): MediaItem | undefined {
  const chosen = album.coverMediaId ? newest.find((item) => item.id === album.coverMediaId) : undefined;
  if (chosen && hasPreview(chosen)) return chosen;
  return newest.find(hasPreview);
}

/** Voyages du plus récent au plus ancien (date de début, puis de fin, puis de création). */
export function sortTripsNewestFirst<T extends Pick<Trip, 'id' | 'startDate' | 'endDate' | 'createdAt'>>(
  trips: readonly T[],
): T[] {
  return [...trips].sort(
    (a, b) =>
      b.startDate.localeCompare(a.startDate) ||
      b.endDate.localeCompare(a.endDate) ||
      b.createdAt.localeCompare(a.createdAt) ||
      a.id.localeCompare(b.id),
  );
}

// ---------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------

/**
 * Tous les souvenirs que `viewerId` garde dans l'app, rangés par voyage (du plus récent au plus
 * ancien). Chaque voyage dont la personne est participante est présent, même sans souvenir : c'est
 * l'écran qui décide de masquer les voyages vides.
 *
 * RÈGLE DE CONFIDENTIALITÉ (testée) : un voyage dont la personne ne fait pas partie ne donne rien ;
 * la carte, le montage ou l'album privé d'un autre n'apparaît pas et ne se compte pas ; un média
 * suit son album.
 */
export function buildMemories(
  rows: MemoryRows,
  viewerId: ID | null | undefined,
  today: ISODate = todayISO(),
): TripMemories[] {
  if (!viewerId) return [];
  const trips = sortTripsNewestFirst(rows.trips.filter((trip) => isTripMember(trip, viewerId)));

  return trips.map((trip) => {
    const albums = rows.albums.filter((album) => album.tripId === trip.id && canView(album, viewerId, trip));
    const albumsById = new Map(albums.map((album) => [album.id, album]));
    // Un média n'est gardé que si SON album est visible (et appartient bien à ce voyage).
    const media = newestFirst(
      rows.media.filter((item) => {
        const album = albumsById.get(item.albumId);
        return item.tripId === trip.id && !!album && canViewMedia(item, album, viewerId, trip);
      }),
      (item) => item.takenAt || item.createdAt,
    );

    const albumMemories = albums.map<AlbumMemory>((album) => {
      const inAlbum = media.filter((item) => item.albumId === album.id);
      const videos = inAlbum.filter((item) => item.kind === 'video').length;
      return { album, media: inAlbum, cover: coverOf(album, inAlbum), photos: inAlbum.length - videos, videos };
    });
    // Les albums remplis d'abord, puis les plus récents.
    albumMemories.sort(
      (a, b) =>
        Number(b.photos + b.videos > 0) - Number(a.photos + a.videos > 0) ||
        time(b.album.createdAt) - time(a.album.createdAt) ||
        a.album.id.localeCompare(b.album.id),
    );

    return {
      trip,
      finished: tripStatus(trip, today) === 'past',
      postcards: newestFirst(
        rows.postcards.filter((postcard) => postcard.tripId === trip.id && canView(postcard, viewerId, trip)),
        (postcard) => postcard.createdAt,
      ),
      montages: newestFirst(
        rows.montages.filter(
          (montage) => montage.tripId === trip.id && !!montage.resultFile && canView(montage, viewerId, trip),
        ),
        (montage) => montage.updatedAt,
      ),
      videos: media.filter((item) => item.kind === 'video'),
      albums: albumMemories,
      favorites: media.filter((item) => item.favoriteBy.includes(viewerId)),
    };
  });
}

// ---------------------------------------------------------------------------
// Compteurs et filtres
// ---------------------------------------------------------------------------

/** Compteurs d'un voyage. */
export function tripMemoryCounts(group: TripMemories): MemoryCounts {
  const postcards = group.postcards.length;
  const videos = group.montages.length + group.videos.length;
  const albums = group.albums.length;
  const photos = group.albums.reduce((sum, entry) => sum + entry.photos, 0);
  return { postcards, videos, albums, photos, favorites: group.favorites.length, all: postcards + videos + albums };
}

/** Compteurs de tous les voyages réunis (ce sont eux qu'affichent les filtres). */
export function countMemories(groups: readonly TripMemories[]): MemoryCounts {
  const total: MemoryCounts = { postcards: 0, videos: 0, albums: 0, photos: 0, favorites: 0, all: 0 };
  for (const group of groups) {
    const counts = tripMemoryCounts(group);
    total.postcards += counts.postcards;
    total.videos += counts.videos;
    total.albums += counts.albums;
    total.photos += counts.photos;
    total.favorites += counts.favorites;
    total.all += counts.all;
  }
  return total;
}

/** Nombre de souvenirs d'un voyage pour un filtre donné. */
export function countForFilter(counts: MemoryCounts, filter: MemoryFilter): number {
  return counts[filter];
}

/**
 * Ce qu'il reste d'un voyage une fois le filtre appliqué : les rubriques qui ne correspondent pas
 * sont vidées. `all` garde tout (les favoris restent dans leurs albums : ils ne sont pas répétés).
 */
export function applyFilter(group: TripMemories, filter: MemoryFilter): TripMemories {
  return {
    ...group,
    postcards: filter === 'all' || filter === 'postcards' ? group.postcards : [],
    montages: filter === 'all' || filter === 'videos' ? group.montages : [],
    videos: filter === 'all' || filter === 'videos' ? group.videos : [],
    albums: filter === 'all' || filter === 'albums' ? group.albums : [],
    favorites: filter === 'favorites' ? group.favorites : [],
  };
}

/** Les voyages qui ont au moins un souvenir pour ce filtre, déjà filtrés. */
export function filterMemories(groups: readonly TripMemories[], filter: MemoryFilter): TripMemories[] {
  return groups
    .filter((group) => countForFilter(tripMemoryCounts(group), filter) > 0)
    .map((group) => applyFilter(group, filter));
}

// ---------------------------------------------------------------------------
// « À la une »
// ---------------------------------------------------------------------------

/**
 * Les dernières cartes postales et vidéos, tous voyages confondus, les plus récentes d'abord.
 * À construire à partir de `buildMemories` : la confidentialité est donc déjà appliquée.
 */
export function featuredMemories(groups: readonly TripMemories[], limit = FEATURED_LIMIT): FeaturedMemory[] {
  const all: FeaturedMemory[] = [];
  for (const { trip, postcards, montages, videos } of groups) {
    for (const postcard of postcards) {
      all.push({ kind: 'postcard', key: `postcard:${postcard.id}`, date: postcard.createdAt, trip, postcard });
    }
    for (const montage of montages) {
      all.push({ kind: 'montage', key: `montage:${montage.id}`, date: montage.updatedAt, trip, montage });
    }
    for (const media of videos) {
      all.push({ kind: 'video', key: `video:${media.id}`, date: media.createdAt, trip, media });
    }
  }
  return all
    .sort((a, b) => time(b.date) - time(a.date) || a.key.localeCompare(b.key))
    .slice(0, Math.max(0, limit));
}

// ---------------------------------------------------------------------------
// Raccourcis des états vides
// ---------------------------------------------------------------------------

/**
 * Voyage proposé par les raccourcis « Créer une carte postale », « Ouvrir les albums »… :
 * le voyage en cours, sinon le prochain, sinon le dernier terminé. `undefined` sans aucun voyage.
 */
export function suggestedTrip<T extends Pick<Trip, 'id' | 'startDate' | 'endDate' | 'createdAt'>>(
  trips: readonly T[],
  today: ISODate = todayISO(),
): T | undefined {
  const newest = sortTripsNewestFirst(trips);
  const ongoing = newest.find((trip) => tripStatus(trip, today) === 'ongoing');
  if (ongoing) return ongoing;
  // Le prochain départ = le voyage à venir qui commence le plus tôt.
  const upcoming = newest.filter((trip) => tripStatus(trip, today) === 'upcoming');
  if (upcoming.length > 0) return upcoming[upcoming.length - 1];
  return newest[0];
}
