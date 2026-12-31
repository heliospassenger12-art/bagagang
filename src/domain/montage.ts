/**
 * Mini-montages vidéo : logique PURE (aucun écran, aucun accès au téléphone).
 *
 * Un montage est une SÉLECTION ordonnée de photos et de vidéos des albums du voyage. Escale ne
 * fabrique pas la vidéo : la sélection est envoyée dans l'app Photos, montée dans CapCut, puis la
 * vidéo terminée est rapportée ici.
 *
 * Règle de confidentialité, valable partout : un montage ne « contient » pas les médias, il les
 * DÉSIGNE. Chacun ne voit donc de la sélection que les médias qu'il a lui-même le droit de voir
 * (`visibleMontageMedia`). Un média privé ne peut jamais fuiter par un montage partagé.
 */
import { canBroadcastMedia, canView, canViewMedia, isTripMember } from './permissions';
import type { Album, ID, ISODate, MediaItem, Montage, MontageFormat, MontageStatus, Trip } from './types';
import { routeSummary } from './roadTrip';

// ---------------------------------------------------------------------------
// Limites et formats
// ---------------------------------------------------------------------------

/** Nombre maximal de médias dans un montage (au-delà, CapCut et la photothèque deviennent pénibles). */
export const MAX_MONTAGE_MEDIA = 30;
export const MONTAGE_TITLE_MAX = 60;
export const MONTAGE_INTRO_MAX = 80;

/** Les trois formats proposés, dans l'ordre d'affichage. */
export const MONTAGE_FORMATS: readonly MontageFormat[] = ['9:16', '1:1', '16:9'];
export const DEFAULT_MONTAGE_FORMAT: MontageFormat = '9:16';

const RATIOS: Record<MontageFormat, number> = { '9:16': 9 / 16, '1:1': 1, '16:9': 16 / 9 };

/** Proportion largeur / hauteur d'un format (9:16 → 0,5625). */
export function formatRatio(format: MontageFormat): number {
  return RATIOS[format] ?? RATIOS[DEFAULT_MONTAGE_FORMAT];
}

export function isMontageFormat(value: unknown): value is MontageFormat {
  return typeof value === 'string' && (MONTAGE_FORMATS as readonly string[]).includes(value);
}

/** Plus grand cadre au bon format qui tient dans la place disponible (aperçu, lecteur). */
export function fitFrame(
  format: MontageFormat,
  available: { width: number; height: number },
): { width: number; height: number } {
  const ratio = formatRatio(format);
  const maxWidth = Math.max(0, available.width);
  const maxHeight = Math.max(0, available.height);
  let width = maxWidth;
  let height = width / ratio;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * ratio;
  }
  return { width: Math.floor(width), height: Math.floor(height) };
}

// ---------------------------------------------------------------------------
// Textes par défaut (données, pas des textes d'interface)
// ---------------------------------------------------------------------------

const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

/** « Rome, Italie » → « Rome » : le nom court du lieu, pour les titres. Un long road trip : sa première et sa dernière étape. */
export function shortDestination(destination: string): string {
  return routeSummary(destination.replace(/\s+/g, ' ').trim(), 28);
}

/** Carton de titre proposé : « Rome · mai 2027 » (lieu et mois du départ). */
export function defaultIntro(trip: Pick<Trip, 'destination' | 'name'> & { startDate: ISODate }): string {
  const place = shortDestination(trip.destination) || trip.name.trim();
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(trip.startDate);
  const month = match ? MONTHS[Number(match[2]) - 1] : undefined;
  const when = match && month ? `${month} ${match[1]}` : '';
  return [place, when].filter(Boolean).join(' · ').slice(0, MONTAGE_INTRO_MAX);
}

/** Texte réellement affiché sur le carton de titre : le texte saisi, sinon le titre du montage. */
export function titleCardText(montage: Pick<Montage, 'title' | 'intro'>): string {
  return montage.intro.trim() || montage.title.trim();
}

/**
 * Nom de l'album créé dans l'app Photos : « BagaGang – <titre> ». Les caractères gênants pour un nom
 * d'album (retours à la ligne, « / ») sont remplacés.
 */
export function photosAlbumName(title: string): string {
  const clean = title
    .replace(/[\\/\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `BagaGang – ${clean || 'Montage'}`.slice(0, 80);
}

// ---------------------------------------------------------------------------
// Sélection : nettoyer, ajouter, retirer, changer l'ordre
// ---------------------------------------------------------------------------

/** Identifiants sans vide ni doublon, dans l'ordre d'arrivée. */
export function cleanMediaIds(ids: readonly ID[]): ID[] {
  const seen = new Set<ID>();
  const result: ID[] = [];
  for (const id of ids) {
    if (typeof id !== 'string' || id === '' || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

/** Vrai si les deux listes désignent les mêmes médias dans le même ordre. */
export function sameMediaOrder(a: readonly ID[], b: readonly ID[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

export interface ToggleResult {
  ids: ID[];
  /** `true` quand l'ajout a été refusé parce que la limite est atteinte. */
  limitReached: boolean;
}

/** Ajoute le média à la fin de la sélection, ou le retire s'il y est déjà. */
export function toggleMediaId(ids: readonly ID[], id: ID, max = MAX_MONTAGE_MEDIA): ToggleResult {
  if (ids.includes(id)) return { ids: ids.filter((other) => other !== id), limitReached: false };
  if (ids.length >= max) return { ids: [...ids], limitReached: true };
  return { ids: [...ids, id], limitReached: false };
}

/**
 * Ajoute plusieurs médias d'un coup (« tout l'album ») sans dépasser la limite.
 * `skipped` = nombre de médias laissés de côté faute de place.
 */
export function addMediaIds(
  ids: readonly ID[],
  toAdd: readonly ID[],
  max = MAX_MONTAGE_MEDIA,
): { ids: ID[]; skipped: number } {
  const result = [...ids];
  let skipped = 0;
  for (const id of cleanMediaIds(toAdd)) {
    if (result.includes(id)) continue;
    if (result.length >= max) skipped += 1;
    else result.push(id);
  }
  return { ids: result, skipped };
}

/** Déplace l'élément de la position `from` à la position `to` (positions hors limites : ramenées aux bords). */
export function moveMediaId(ids: readonly ID[], from: number, to: number): ID[] {
  const result = [...ids];
  if (!Number.isInteger(from) || from < 0 || from >= result.length) return result;
  const target = Math.min(Math.max(0, Math.round(to)), result.length - 1);
  if (target === from) return result;
  const [moved] = result.splice(from, 1);
  result.splice(target, 0, moved);
  return result;
}

// ---------------------------------------------------------------------------
// Qui voit quoi dans la sélection
// ---------------------------------------------------------------------------

export interface MontageMediaInput {
  /** Identifiants enregistrés dans le montage, dans l'ordre. */
  mediaIds: readonly ID[];
  /** Lignes de la table `media` (on n'y prend que les identifiants demandés). */
  media: readonly MediaItem[];
  /** Lignes de la table `albums`. */
  albums: readonly Album[];
  /** La personne qui REGARDE (identité affichée), pas forcément l'auteur du montage. */
  userId: ID;
  trip: Pick<Trip, 'id' | 'memberIds'>;
}

export interface MontageMedia {
  /** Médias utilisables par cette personne, dans l'ordre du montage. */
  items: MediaItem[];
  /** Médias de la sélection qu'elle ne peut pas voir, ou qui ont été supprimés. */
  unavailable: number;
}

function resolveMedia(
  input: MontageMediaInput,
  allowed: (media: MediaItem, album: Album | undefined) => boolean,
): MontageMedia {
  const mediaById = new Map(input.media.map((item) => [item.id, item]));
  const albumsById = new Map(input.albums.map((album) => [album.id, album]));
  const ids = cleanMediaIds(input.mediaIds);
  const items: MediaItem[] = [];
  for (const id of ids) {
    const item = mediaById.get(id);
    if (!item || item.tripId !== input.trip.id) continue;
    const album = albumsById.get(item.albumId);
    if (!album || album.tripId !== input.trip.id) continue;
    if (allowed(item, album)) items.push(item);
  }
  return { items, unavailable: ids.length - items.length };
}

/**
 * Ce qu'une personne a le droit de VOIR de la sélection (aperçu animé, vignettes) : seulement les
 * médias des albums qu'elle voit elle-même. Les autres sont comptés dans `unavailable`, sans rien
 * révéler d'eux.
 */
export function visibleMontageMedia(input: MontageMediaInput): MontageMedia {
  return resolveMedia(input, (item, album) => canViewMedia(item, album, input.userId, input.trip));
}

/**
 * Ce que l'AUTEUR peut envoyer hors de l'app (album Photos pour CapCut) : les médias qu'il voit ET
 * qu'il a le droit de diffuser (`canBroadcastMedia`).
 */
export function exportableMontageMedia(input: MontageMediaInput): MontageMedia {
  return resolveMedia(input, (item, album) => canBroadcastMedia(item, album, input.userId, input.trip).allowed);
}

export interface MontageCandidateGroup {
  album: Album;
  /** Médias de cet album, du plus ancien au plus récent (l'ordre d'un récit). */
  items: MediaItem[];
}

function time(value: string): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Tout ce que la personne peut mettre dans un montage : les médias de TOUS les albums du voyage
 * qu'elle voit et peut diffuser, rangés par album. Les albums sans média n'apparaissent pas.
 */
export function montageCandidates(input: {
  media: readonly MediaItem[];
  albums: readonly Album[];
  userId: ID;
  trip: Pick<Trip, 'id' | 'memberIds'>;
}): MontageCandidateGroup[] {
  const { media, albums, userId, trip } = input;
  return albums
    .filter((album) => album.tripId === trip.id && canView(album, userId, trip))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.name.localeCompare(b.name))
    .map((album) => ({
      album,
      items: media
        .filter(
          (item) =>
            item.albumId === album.id &&
            item.tripId === trip.id &&
            canBroadcastMedia(item, album, userId, trip).allowed,
        )
        .sort(
          (a, b) =>
            time(a.takenAt) - time(b.takenAt) || time(a.createdAt) - time(b.createdAt) || a.id.localeCompare(b.id),
        ),
    }))
    .filter((group) => group.items.length > 0);
}

/** Ce qu'un autre écran propose de mettre d'office dans un NOUVEAU montage (album, sélection de médias). */
export interface MontagePreselection {
  /** Médias cochés dans un album. */
  mediaIds?: readonly ID[];
  /** Album entier. */
  albumId?: ID | null;
}

export interface InitialSelection {
  /** Médias retenus, dans l'ordre du récit (album par album, du plus ancien au plus récent). */
  ids: ID[];
  /** Médias laissés de côté faute de place (limite du montage). */
  skipped: number;
  /** Médias demandés mais refusés : inconnus, invisibles ou non diffusables par cette personne. */
  refused: number;
}

/**
 * Sélection de départ d'un nouveau montage ouvert depuis un album ou une sélection de médias.
 * On ne garde QUE des médias présents dans `groups`, c'est-à-dire ceux que la personne voit et peut
 * diffuser (`montageCandidates`) : un identifiant glissé dans l'adresse ne fait donc rien entrer.
 */
export function initialMontageSelection(
  groups: readonly MontageCandidateGroup[],
  preselection: MontagePreselection | null | undefined,
  max = MAX_MONTAGE_MEDIA,
): InitialSelection {
  const asked = new Set(cleanMediaIds(preselection?.mediaIds ?? []));
  const albumId = preselection?.albumId || null;
  const wanted: ID[] = [];
  for (const group of groups) {
    for (const item of group.items) {
      if (asked.has(item.id) || group.album.id === albumId) wanted.push(item.id);
    }
  }
  const kept = new Set(wanted);
  let refused = 0;
  asked.forEach((id) => {
    if (!kept.has(id)) refused += 1;
  });
  const { ids, skipped } = addMediaIds([], wanted, max);
  return { ids, skipped, refused };
}

// ---------------------------------------------------------------------------
// Accord des auteurs (médias d'autres participants)
// ---------------------------------------------------------------------------

/**
 * Auteurs dont il faut l'accord : ceux des médias choisis qui ne sont pas de moi. Les médias déjà
 * dans le montage (`alreadyIn`) ne comptent pas : l'accord a été déclaré quand ils ont été ajoutés.
 */
export function consentAuthorIds(
  items: readonly Pick<MediaItem, 'id' | 'authorId'>[],
  userId: ID,
  alreadyIn: readonly ID[] = [],
): ID[] {
  const known = new Set(alreadyIn);
  const authors: ID[] = [];
  for (const item of items) {
    if (item.authorId === userId || known.has(item.id)) continue;
    if (!authors.includes(item.authorId)) authors.push(item.authorId);
  }
  return authors;
}

/**
 * « Empreinte » de l'accord à donner. L'écran mémorise l'empreinte cochée : si la liste des médias
 * concernés change, l'empreinte change et la case se décoche toute seule.
 */
export function consentKey(
  items: readonly Pick<MediaItem, 'id' | 'authorId'>[],
  userId: ID,
  alreadyIn: readonly ID[] = [],
): string {
  const known = new Set(alreadyIn);
  return items
    .filter((item) => item.authorId !== userId && !known.has(item.id))
    .map((item) => `${item.authorId}:${item.id}`)
    .sort()
    .join('|');
}

// ---------------------------------------------------------------------------
// Aperçu animé : diapositives et durées
// ---------------------------------------------------------------------------

/** Durées de l'aperçu animé, en millisecondes. */
export const TITLE_CARD_MS = 2500;
export const PHOTO_SLIDE_MS = 3000;
/** Vidéo dont on ne connaît pas la durée (import depuis un navigateur). */
export const VIDEO_FALLBACK_MS = 5000;
export const CROSSFADE_MS = 600;

export type MontageSlide =
  | { key: string; kind: 'title'; text: string; durationMs: number }
  | { key: string; kind: 'photo'; media: MediaItem; durationMs: number }
  | { key: string; kind: 'video'; media: MediaItem; durationMs: number };

function videoDurationMs(media: Pick<MediaItem, 'durationMs'>): number {
  const value = media.durationMs;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : VIDEO_FALLBACK_MS;
}

/** Zoom lent appliqué aux photos pendant leur passage (1 → 1,08). */
export const PHOTO_ZOOM = 0.08;

/**
 * Comment poser un média dans le cadre de l'aperçu :
 * - `cover` : il remplit le cadre (on accepte de rogner un peu les bords) ;
 * - `contain` : il est montré en entier sur un fond flou, quand le remplir en couperait trop
 *   (photo horizontale dans un film vertical, par exemple).
 * Taille inconnue : `contain`, pour ne rien couper au hasard.
 */
export function slideFit(media: Pick<MediaItem, 'width' | 'height'>, format: MontageFormat): 'cover' | 'contain' {
  const { width, height } = media;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 'contain';
  const mediaRatio = width / height;
  const frameRatio = formatRatio(format);
  // Part de l'image qui resterait visible si elle remplissait le cadre.
  const kept = Math.min(mediaRatio / frameRatio, frameRatio / mediaRatio);
  return kept >= 0.65 ? 'cover' : 'contain';
}

/** Les diapositives de l'aperçu : le carton de titre, puis chaque média visible dans l'ordre. */
export function buildSlides(montage: Pick<Montage, 'title' | 'intro'>, items: readonly MediaItem[]): MontageSlide[] {
  const slides: MontageSlide[] = [];
  const text = titleCardText(montage);
  if (text) slides.push({ key: 'title', kind: 'title', text, durationMs: TITLE_CARD_MS });
  for (const media of items) {
    if (media.kind === 'video') {
      slides.push({ key: media.id, kind: 'video', media, durationMs: videoDurationMs(media) });
    } else {
      slides.push({ key: media.id, kind: 'photo', media, durationMs: PHOTO_SLIDE_MS });
    }
  }
  return slides;
}

/** Durée estimée du montage : carton de titre + 3 s par photo + durée des vidéos. */
export function estimateDurationMs(items: readonly Pick<MediaItem, 'kind' | 'durationMs'>[], withTitleCard = true): number {
  if (items.length === 0) return 0;
  let total = withTitleCard ? TITLE_CARD_MS : 0;
  for (const item of items) total += item.kind === 'video' ? videoDurationMs(item) : PHOTO_SLIDE_MS;
  return total;
}

/** Durée lisible sans texte : « 0:07 », « 1:05 », « 1:02:03 ». */
export function clockDuration(durationMs: number | null | undefined): string {
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs < 0) return '';
  const totalSeconds = Math.round(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const two = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

export function countKinds(items: readonly Pick<MediaItem, 'kind'>[]): { photos: number; videos: number } {
  let photos = 0;
  let videos = 0;
  for (const item of items) {
    if (item.kind === 'video') videos += 1;
    else photos += 1;
  }
  return { photos, videos };
}

// ---------------------------------------------------------------------------
// État du montage et étapes du guide CapCut
// ---------------------------------------------------------------------------

/**
 * État après un changement de sélection : un montage « envoyé vers Photos » redevient un brouillon
 * (l'album Photos ne correspond plus), un montage terminé le reste.
 */
export function statusAfterSelectionChange(
  montage: Pick<Montage, 'status' | 'mediaIds'>,
  nextIds: readonly ID[],
): MontageStatus {
  if (montage.status !== 'exported') return montage.status;
  return sameMediaOrder(montage.mediaIds, nextIds) ? 'exported' : 'draft';
}

export type GuideStepState = 'todo' | 'current' | 'done';

export interface GuideSteps {
  /** a. Envoyer la sélection dans Photos. */
  send: GuideStepState;
  /** b. Ouvrir CapCut. */
  capcut: GuideStepState;
  /** c. Rapporter la vidéo. */
  result: GuideStepState;
}

/** Où en est le montage dans le parcours en trois étapes. */
export function guideSteps(montage: Pick<Montage, 'status' | 'resultFile'>): GuideSteps {
  if (montage.status === 'done' || montage.resultFile) return { send: 'done', capcut: 'done', result: 'done' };
  if (montage.status === 'exported') return { send: 'done', capcut: 'current', result: 'current' };
  return { send: 'current', capcut: 'todo', result: 'todo' };
}

// ---------------------------------------------------------------------------
// Listes (écran du voyage, espace « Souvenirs »)
// ---------------------------------------------------------------------------

/** Les montages les plus récemment modifiés d'abord. */
export function sortMontages<T extends Pick<Montage, 'id' | 'updatedAt' | 'createdAt'>>(montages: readonly T[]): T[] {
  return [...montages].sort(
    (a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
  );
}

/** Montages d'un voyage que la personne a le droit de voir. */
export function visibleMontages(
  montages: readonly Montage[],
  userId: ID,
  trip: Pick<Trip, 'id' | 'memberIds'>,
): Montage[] {
  return sortMontages(montages.filter((montage) => montage.tripId === trip.id && canView(montage, userId, trip)));
}

/**
 * Pour l'espace « Souvenirs » : les montages TERMINÉS (vidéo rapportée) visibles par la personne,
 * tous voyages confondus. Un voyage dont elle ne fait pas (ou plus) partie ne donne rien.
 */
export function finishedMontagesFor(
  montages: readonly Montage[],
  trips: readonly Pick<Trip, 'id' | 'memberIds'>[],
  userId: ID,
): Montage[] {
  const tripsById = new Map(trips.map((trip) => [trip.id, trip]));
  return sortMontages(
    montages.filter((montage) => {
      const trip = tripsById.get(montage.tripId);
      return !!trip && !!montage.resultFile && isTripMember(trip, userId) && canView(montage, userId, trip);
    }),
  );
}
