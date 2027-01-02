/**
 * Mini-montages vidéo : toutes les écritures, et le « pont » avec CapCut.
 *
 * CapCut n'offre aucun moyen à une autre app de lui envoyer des fichiers ou de créer un projet.
 * Le seul chemin honnête passe par la photothèque :
 *   1. BagaGang range la sélection dans un album de l'app Photos (« BagaGang – <titre> ») ;
 *   2. on ouvre CapCut et on choisit cet album ;
 *   3. une fois la vidéo exportée par CapCut, on la rapporte ici.
 *
 * Règles de confidentialité :
 * - un montage est PRIVÉ par défaut ; partagé, les autres le voient (titre, état, vidéo finale)
 *   mais seul son auteur le modifie, l'envoie vers Photos ou le supprime ;
 * - un montage DÉSIGNE des médias d'albums : chaque média doit appartenir au voyage, être visible
 *   et diffusable par l'auteur (`canBroadcastMedia`) ; pour le média d'un autre, l'auteur du
 *   montage doit déclarer avoir son accord (`needs-author` sinon) ;
 * - un média supprimé ou devenu invisible est simplement ignoré (affichage et envoi) ;
 * - diffuser hors de l'app la vidéo finale de quelqu'un d'autre demande aussi son accord.
 */
import { File as FsFile } from 'expo-file-system';
import {
  ImageManipulator,
  SaveFormat,
  type ImageManipulatorContext,
  type ImageRef,
} from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import type { VideoPlayer, VideoThumbnail } from 'expo-video';
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { session } from '@/data/session';
import {
  DEFAULT_MONTAGE_FORMAT,
  MAX_MONTAGE_MEDIA,
  MONTAGE_INTRO_MAX,
  MONTAGE_TITLE_MAX,
  cleanMediaIds,
  exportableMontageMedia,
  isMontageFormat,
  photosAlbumName,
  statusAfterSelectionChange,
} from '@/domain/montage';
import { DEFAULT_MONTAGE_EDIT, MAX_CAPCUT_MEDIA, normalizeMontageEdit } from '@/domain/montageEdit';
import { PRIVATE, canBroadcastMedia, normalizeShare, type ShareSettings } from '@/domain/permissions';
import type { ID, Montage, MontageFormat, Trip } from '@/domain/types';

import { ServiceError } from './errors';
import { copyToCache, deleteFile, extensionOf, importFile, isFleeting, uriFor, type FileFolder } from './files';
import { applyShare, requireCanManage, requireCanView, requireRow, requireText, requireTripMember } from './guards';
import { eraseLocationInCopy } from './locationFreeCopy';
import { saveToPhotoLibrary, type SaveResult } from './media';
import {
  THUMBNAIL_JPEG_QUALITY,
  THUMBNAIL_MAX_EDGE,
  assetKind,
  errorMessage,
  isDisposableTempUri,
  mimeFromExtension,
  normalizeDurationMs,
  resolveExtension,
  thumbnailTimeSeconds,
} from './mediaHelpers';
import { canUseSheet, openPhotosSheet, readForSheet } from './photosSheet';
import { shareFile, type ShareOutcome } from './share';
import { siteOnAndroid } from './webApp';

const FOLDER: FileFolder = 'montages';

/** Schéma d'ouverture de CapCut (non documenté) et page de téléchargement. */
const CAPCUT_URL = 'capcut://';
const CAPCUT_APP_STORE = 'https://apps.apple.com/app/id1500855883';
const CAPCUT_ANDROID_PACKAGE = 'com.lemon.lvoverseas';

// ---------------------------------------------------------------------------
// Vérifications
// ---------------------------------------------------------------------------

function cleanTitle(title: string): string {
  return requireText(title, 'title').replace(/\s+/g, ' ').slice(0, MONTAGE_TITLE_MAX);
}

function cleanIntro(intro: string | undefined): string {
  return (intro ?? '').replace(/\s+/g, ' ').trim().slice(0, MONTAGE_INTRO_MAX);
}

function cleanFormat(format: MontageFormat | undefined): MontageFormat {
  if (format === undefined) return DEFAULT_MONTAGE_FORMAT;
  if (!isMontageFormat(format)) throw new ServiceError('invalid', 'format');
  return format;
}

/**
 * Contrôle une sélection de médias avant de l'enregistrer.
 * - trop de médias → `invalid` ;
 * - un média d'un autre voyage, supprimé, invisible ou non diffusable par l'acteur → `forbidden` ;
 * - un média d'un autre participant AJOUTÉ à la sélection sans accord déclaré → `needs-author`
 *   (les médias déjà présents dans le montage ont eu leur accord au moment de leur ajout).
 */
function checkSelection(
  trip: Trip,
  mediaIds: readonly ID[],
  actorId: ID,
  options: { alreadyIn?: readonly ID[]; authorConsent?: boolean; max?: number },
): ID[] {
  const ids = cleanMediaIds(mediaIds);
  if (ids.length > (options.max ?? MAX_MONTAGE_MEDIA)) throw new ServiceError('invalid', 'too many media');
  const known = new Set(options.alreadyIn ?? []);
  let needsAuthor = false;
  for (const id of ids) {
    const media = db.get('media', id);
    const album = media ? db.get('albums', media.albumId) : undefined;
    if (!media || !album || media.tripId !== trip.id || album.tripId !== trip.id) {
      throw new ServiceError('forbidden', 'media not in this trip');
    }
    const decision = canBroadcastMedia(media, album, actorId, trip);
    if (!decision.allowed) throw new ServiceError('forbidden', 'media not shareable');
    if (decision.needsAuthorConsent && !known.has(id)) needsAuthor = true;
  }
  if (needsAuthor && !options.authorConsent) throw new ServiceError('needs-author', 'author consent required');
  return ids;
}

function updateRow(montageId: ID, patch: Partial<Montage>): Montage {
  const updated = db.update('montages', montageId, patch);
  if (!updated) throw new ServiceError('not-found', `montages/${montageId}`);
  return updated;
}

// ---------------------------------------------------------------------------
// Créer, modifier, partager, supprimer
// ---------------------------------------------------------------------------

export interface MontageInput {
  title: string;
  /** 9:16 par défaut. */
  format?: MontageFormat;
  /** Texte du carton de titre. */
  intro?: string;
  /** Médias des albums du voyage, dans l'ordre du montage. */
  mediaIds?: readonly ID[];
  /** « J'ai l'accord des auteurs » : obligatoire si la sélection contient le média d'un autre. */
  authorConsent?: boolean;
  /** Privé par défaut. */
  share?: ShareSettings;
}

export async function createMontage(tripId: ID, input: MontageInput, actorId: ID): Promise<Montage> {
  const trip = requireTripMember(tripId, actorId);
  const title = cleanTitle(input.title);
  const format = cleanFormat(input.format);
  const mediaIds = checkSelection(trip, input.mediaIds ?? [], actorId, { authorConsent: input.authorConsent });
  const montage: Montage = {
    ...newEntity(),
    tripId,
    title,
    mediaIds,
    format,
    intro: cleanIntro(input.intro),
    status: 'draft',
    exportedAt: null,
    exportAlbumName: null,
    resultFile: null,
    resultThumbnailFile: null,
    resultDurationMs: null,
    edit: DEFAULT_MONTAGE_EDIT,
    ownerId: actorId,
    ...normalizeShare(input.share ?? PRIVATE, actorId, trip),
  };
  return db.insert('montages', montage);
}

/** Modifie le titre, le format ou le carton de titre. Réservé à l'auteur du montage. */
export async function updateMontage(
  montageId: ID,
  patch: { title?: string; format?: MontageFormat; intro?: string },
  actorId: ID,
): Promise<Montage> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);
  const next: Partial<Montage> = {};
  if (patch.title !== undefined) next.title = cleanTitle(patch.title);
  if (patch.format !== undefined) next.format = cleanFormat(patch.format);
  if (patch.intro !== undefined) next.intro = cleanIntro(patch.intro);
  if (Object.keys(next).length === 0) return montage;
  return updateRow(montageId, next);
}

/**
 * Remplace la sélection (ajouts, retraits, nouvel ordre). Réservé à l'auteur du montage.
 * Si le montage avait déjà été envoyé vers Photos et que la sélection change, il redevient un
 * brouillon : l'album Photos ne correspond plus, il faudra le renvoyer.
 */
export async function setMontageMedia(
  montageId: ID,
  mediaIds: readonly ID[],
  actorId: ID,
  options: { authorConsent?: boolean } = {},
): Promise<Montage> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);
  const trip = requireRow('trips', montage.tripId);
  const ids = checkSelection(trip, mediaIds, actorId, {
    alreadyIn: montage.mediaIds,
    authorConsent: options.authorConsent,
  });
  const status = statusAfterSelectionChange(montage, ids);
  // Les réglages propres à un média retiré (légende, durée, transition) sont oubliés.
  const patch: Partial<Montage> = { mediaIds: ids, status, edit: normalizeMontageEdit(montage.edit, ids) };
  if (status === 'draft' && montage.status === 'exported') {
    patch.exportedAt = null;
    patch.exportAlbumName = null;
  }
  return updateRow(montageId, patch);
}

/**
 * Enregistre les réglages du montage joué dans BagaGang (style, musique, transitions, effets,
 * textes, réglages par média). Réservé à l'auteur. La valeur est toujours remise d'aplomb
 * (`normalizeMontageEdit`, qui ne garde que les médias du montage : ce champ est lu par tous ceux
 * qui voient le montage). La sélection pour CapCut n'est pas ici (`sendMontageToPhotos`).
 */
export async function updateMontageEdit(montageId: ID, edit: unknown, actorId: ID): Promise<Montage> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);
  return updateRow(montageId, { edit: normalizeMontageEdit(edit, montage.mediaIds) });
}

/** Passe le montage en privé, partagé au groupe ou à certains. Réservé à son auteur. */
export async function setMontageShare(montageId: ID, share: ShareSettings, actorId: ID): Promise<Montage> {
  return applyShare('montages', montageId, share, actorId);
}

/**
 * Note que la sélection a été envoyée dans l'app Photos. Réservé à l'auteur.
 * `albumName` : l'album créé (« BagaGang – … »), ou `null` si les médias ont été enregistrés sans album.
 * Un montage déjà terminé le reste.
 */
export async function markExported(
  montageId: ID,
  actorId: ID,
  options: { albumName?: string | null } = {},
): Promise<Montage> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);
  return updateRow(montageId, {
    status: montage.resultFile ? 'done' : 'exported',
    exportedAt: new Date().toISOString(),
    exportAlbumName: options.albumName ?? null,
  });
}

/** Vrai pour une adresse complète (navigateur : `blob:`, `data:`, `http:`…). */
function isAbsoluteUri(value: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith('/');
}

/** Un fichier de montage est une copie rangée dans le dossier `montages` de l'app, et rien d'autre. */
function requireMontageFile(file: string, montageId: ID): void {
  if (isAbsoluteUri(file)) {
    // Dans un navigateur il n'y a pas de dossier d'app : l'adresse d'origine est gardée telle quelle.
    if (Platform.OS !== 'web') throw new ServiceError('invalid', 'absolute file uri');
    return;
  }
  if (!file.startsWith(`${FOLDER}/`) || file.includes('..')) {
    throw new ServiceError('invalid', 'file outside montages folder');
  }
  const usedElsewhere = db.list(
    'montages',
    (row) => row.id !== montageId && (row.resultFile === file || row.resultThumbnailFile === file),
  );
  if (usedElsewhere.length > 0) throw new ServiceError('invalid', 'file of another montage');
}

export interface MontageResultInput {
  /** Vidéo déjà copiée dans l'app (dossier `montages`), chemin relatif. */
  file: string;
  thumbnailFile?: string | null;
  durationMs?: number | null;
}

/**
 * Attache la vidéo terminée au montage (ou remplace la précédente, dont les fichiers sont effacés).
 * Réservé à l'auteur. Le montage passe à « terminé ».
 */
export async function attachResult(montageId: ID, result: MontageResultInput, actorId: ID): Promise<Montage> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);
  const file = requireText(result.file, 'file');
  const thumbnailFile = result.thumbnailFile || null;
  requireMontageFile(file, montageId);
  if (thumbnailFile) requireMontageFile(thumbnailFile, montageId);
  const durationMs =
    typeof result.durationMs === 'number' && Number.isFinite(result.durationMs) && result.durationMs > 0
      ? Math.round(result.durationMs)
      : null;

  const updated = updateRow(montageId, {
    status: 'done',
    resultFile: file,
    resultThumbnailFile: thumbnailFile,
    resultDurationMs: durationMs,
  });
  for (const old of [montage.resultFile, montage.resultThumbnailFile]) {
    if (old && old !== file && old !== thumbnailFile) await deleteFile(old);
  }
  return updated;
}

/** Supprime le montage et sa vidéo. Les photos des albums ne sont pas touchées. Réservé à l'auteur. */
export async function deleteMontage(montageId: ID, actorId: ID): Promise<void> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);
  db.remove('montages', montageId);
  session.setCapcutSelection(montageId, null);
  await deleteFile(montage.resultFile);
  await deleteFile(montage.resultThumbnailFile);
}

// ---------------------------------------------------------------------------
// Étape a : envoyer la sélection dans l'app Photos
// ---------------------------------------------------------------------------

type MediaLibraryModule = typeof import('expo-media-library');
type LibraryAlbum = InstanceType<MediaLibraryModule['Album']>;

/** Chargement différé : l'absence du module ne doit pas empêcher l'app de démarrer. */
function loadMediaLibrary(): MediaLibraryModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- chargement différé volontaire
    return require('expo-media-library') as MediaLibraryModule;
  } catch {
    return null;
  }
}

/** Site : médias lus, prêts pour la feuille de partage. */
export interface ReadyForPhotos {
  status: 'ready';
  files: readonly { mediaId: ID; file: File }[];
  /** Illisibles, ou en trop pour un seul envoi. */
  failed: number;
  skipped: number;
}

export type SendToPhotosOutcome =
  /** Les médias sont dans l'album `albumName` de l'app Photos, dans l'ordre du montage. */
  | { status: 'album'; albumName: string; saved: number; failed: number; skipped: number }
  /** Album impossible (accès limité, refus…) : les médias sont dans Photos, sans album dédié. */
  | { status: 'library'; saved: number; failed: number; skipped: number }
  /** Site : la feuille de partage s'ouvre au toucher suivant (`savePreparedMedia`). */
  | ReadyForPhotos
  /** Site : la feuille s'est refermée après un choix. */
  | { status: 'sheet'; saved: number; failed: number; skipped: number }
  /** Accès à Photos refusé : rien n'a été envoyé. */
  | { status: 'denied' }
  /** Navigateur sans feuille de partage, ou photothèque inaccessible sur cet appareil. */
  | { status: 'unavailable' }
  /** Aucun média disponible dans la sélection. */
  | { status: 'empty'; skipped: number }
  /** Rien n'a pu être enregistré (fichiers illisibles, place manquante…). */
  | { status: 'failed'; skipped: number };

function report(onProgress: ((done: number, total: number) => void) | undefined, done: number, total: number): void {
  try {
    onProgress?.(done, total);
  } catch {
    // Une erreur d'affichage ne doit pas interrompre l'envoi.
  }
}

/**
 * Range les fichiers dans l'album `albumName` de l'app Photos, l'un après l'autre (l'ordre d'ajout
 * est l'ordre affiché dans l'album). Renvoie `null` si l'album n'a pas pu être créé du tout :
 * l'appelant se rabat alors sur un simple enregistrement dans Photos.
 */
async function fillPhotosAlbum(
  library: MediaLibraryModule,
  albumName: string,
  uris: readonly string[],
  onProgress?: (done: number, total: number) => void,
): Promise<{ saved: number; failed: number } | null> {
  let album: LibraryAlbum | null = null;
  try {
    album = await library.Album.get(albumName);
  } catch {
    album = null;
  }
  // Nouvel envoi du même montage : on vide d'abord l'album pour qu'il ne contienne que la sélection
  // actuelle. Les anciennes copies restent dans la photothèque (iOS ne supprime rien sans demander).
  if (album && Platform.OS === 'ios') {
    try {
      const previous = await album.getAssets();
      if (previous.length > 0) await album.removeAssets(previous);
    } catch {
      // Tant pis : les nouveaux médias s'ajouteront à la suite des anciens.
    }
  }

  let saved = 0;
  let failed = 0;
  for (const uri of uris) {
    try {
      if (album) {
        await library.Asset.create(uri, album);
      } else {
        // Le premier média crée l'album (`false` : sur Android le fichier de l'app est copié, pas déplacé).
        album = await library.Album.create(albumName, [uri], false);
      }
      saved += 1;
    } catch {
      // Création de l'album refusée dès le premier média : inutile d'insister, on change de méthode.
      if (!album && saved === 0) return null;
      failed += 1;
    }
    report(onProgress, saved + failed, uris.length);
  }
  return { saved, failed };
}

export interface SendToPhotosOptions {
  /**
   * Médias à envoyer pour CapCut, choisis librement parmi tous les albums du voyage (sinon : la
   * sélection du montage). Retenue comme « dernière sélection CapCut » sur le téléphone de l'auteur
   * seulement (`session.capcutSelectionByMontage`), jamais dans la ligne partagée du montage.
   */
  mediaIds?: readonly ID[];
  /** « J'ai l'accord des auteurs » : obligatoire pour le média d'un autre qui n'est pas déjà dans le montage. */
  authorConsent?: boolean;
}

/** Ce que l'auteur voit ET peut diffuser, relu juste avant que les médias ne sortent de l'app. */
function exportable(montage: Montage, mediaIds: readonly ID[], actorId: ID) {
  const trip = requireRow('trips', montage.tripId);
  return exportableMontageMedia({
    mediaIds,
    media: db.list('media', (row) => row.tripId === trip.id),
    albums: db.list('albums', (row) => row.tripId === trip.id),
    userId: actorId,
    trip,
  });
}

/**
 * Envoie la sélection du montage dans l'app Photos pour pouvoir la choisir dans CapCut.
 * Réservé à l'auteur. Seuls les médias qu'il voit ET peut diffuser partent ; les autres sont
 * comptés dans `skipped`. Si l'envoi réussit, le montage passe à « envoyé vers Photos ».
 *
 * L'album dédié demande l'accès COMPLET à la photothèque. S'il est refusé ou limité, on se rabat
 * sur un simple enregistrement dans Photos (statut `library`). Sur le site, les médias sont
 * seulement préparés (`ready`) : `savePreparedMedia` ouvre la feuille de partage au toucher suivant.
 */
export async function sendMontageToPhotos(
  montageId: ID,
  actorId: ID,
  onProgress?: (done: number, total: number) => void,
  options: SendToPhotosOptions = {},
): Promise<SendToPhotosOutcome> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);
  const trip = requireRow('trips', montage.tripId);
  let mediaIds: readonly ID[] = montage.mediaIds;
  if (options.mediaIds) {
    // Sélection libre pour CapCut : mêmes contrôles qu'un montage, sans la limite de 30 médias.
    mediaIds = checkSelection(trip, options.mediaIds, actorId, {
      alreadyIn: montage.mediaIds,
      authorConsent: options.authorConsent,
      max: MAX_CAPCUT_MEDIA,
    });
    session.setCapcutSelection(montageId, mediaIds);
  }
  const selection = exportable(montage, mediaIds, actorId);
  const skipped = selection.unavailable;
  if (selection.items.length === 0) return { status: 'empty', skipped };

  const paths = selection.items.map((item) => item.file);
  if (Platform.OS === 'web') {
    if (!canUseSheet()) return { status: 'unavailable' };
    const read = await readForSheet(paths, (done, total) => report(onProgress, done, total));
    const files = selection.items.flatMap(({ id }, index) => (read[index] ? [{ mediaId: id, file: read[index] }] : []));
    return files.length > 0 ? { status: 'ready', files, failed: paths.length - files.length, skipped } : { status: 'failed', skipped };
  }
  const albumName = photosAlbumName(montage.title);
  const library = loadMediaLibrary();

  // 1. Avec l'accès complet : un album dédié, rempli dans l'ordre.
  if (library) {
    let fullAccess = false;
    try {
      const permission = await library.requestPermissionsAsync(false);
      fullAccess = permission.granted && (permission.accessPrivileges ?? 'all') === 'all';
    } catch {
      // Expo Go sur Android refuse cette demande : on passera par l'enregistrement simple.
      fullAccess = false;
    }
    if (fullAccess) {
      const uris = paths.map((path) => uriFor(path)).filter((uri): uri is string => !!uri);
      const missing = paths.length - uris.length;
      const filled = uris.length > 0 ? await fillPhotosAlbum(library, albumName, uris, onProgress) : null;
      if (filled && filled.saved > 0) {
        await markExported(montageId, actorId, { albumName });
        return { status: 'album', albumName, saved: filled.saved, failed: filled.failed + missing, skipped };
      }
      if (filled) return { status: 'failed', skipped };
    }
  }

  // 2. Repli : enregistrement dans Photos, sans album (accès « ajout seulement » suffisant).
  const result = await saveToPhotoLibrary(paths, onProgress);
  if (result.status === 'unavailable') return { status: 'unavailable' };
  if (result.status === 'denied') return { status: 'denied' };
  if (result.saved === 0) return { status: 'failed', skipped };
  await markExported(montageId, actorId, { albumName: null });
  return { status: 'library', saved: result.saved, failed: result.failed, skipped };
}

/**
 * Site, second toucher : ouvre la feuille de partage avec les médias préparés, sans rien attendre avant (Safari la refuserait).
 * Refermée sans choix : les médias restent prêts. Une photo reprise par son auteur entre les deux touchers ne sort pas.
 */
export async function savePreparedMedia(montageId: ID, actorId: ID, ready: ReadyForPhotos): Promise<SendToPhotosOutcome> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);
  const allowed = new Set(exportable(montage, ready.files.map((one) => one.mediaId), actorId).items.map((item) => item.id));
  const files = ready.files.filter((one) => allowed.has(one.mediaId));
  const skipped = ready.skipped + ready.files.length - files.length;
  if (files.length === 0) return { status: 'empty', skipped };
  const result = await openPhotosSheet(files.map((one) => one.file));
  if (result === 'dismissed') return { ...ready, files, skipped };
  if (result === 'error') return { status: 'failed', skipped };
  await markExported(montageId, actorId, { albumName: null });
  return { status: 'sheet', saved: files.length, failed: ready.failed, skipped };
}

// ---------------------------------------------------------------------------
// Étape b : ouvrir CapCut
// ---------------------------------------------------------------------------

/**
 * Tente d'ouvrir CapCut. `false` si rien ne s'ouvre (app absente, navigateur) : l'écran propose
 * alors la page de téléchargement. On n'interroge PAS `canOpenURL` : dans Expo Go il répond « non »
 * même quand l'app est installée.
 */
export async function openCapCut(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await Linking.openURL(CAPCUT_URL);
    return true;
  } catch {
    return false;
  }
}

/** Ouvre la page de téléchargement de CapCut (App Store ou Google Play). `false` si rien ne s'ouvre. */
export async function openCapCutStore(): Promise<boolean> {
  const webPlayStore = `https://play.google.com/store/apps/details?id=${CAPCUT_ANDROID_PACKAGE}`;
  const candidates =
    Platform.OS === 'android'
      ? [`market://details?id=${CAPCUT_ANDROID_PACKAGE}`, webPlayStore]
      : [siteOnAndroid() ? webPlayStore : CAPCUT_APP_STORE];
  for (const url of candidates) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      // On essaie l'adresse suivante.
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Étape c : rapporter la vidéo terminée
// ---------------------------------------------------------------------------

interface Releasable {
  release(): void;
}

/** Libère la mémoire native d'une image ou d'un lecteur, sans jamais planter. */
function release(target: Releasable | null | undefined): void {
  try {
    target?.release();
  } catch {
    // déjà libéré : sans gravité
  }
}

/** Supprime le fichier temporaire du sélecteur ou de la retouche d'image, une fois copié. */
function discardTemp(uri: string | null | undefined): void {
  if (Platform.OS === 'web' || !uri || !isDisposableTempUri(uri)) return;
  try {
    const file = new FsFile(uri);
    if (file.exists) file.delete();
  } catch {
    // le cache est de toute façon nettoyé par le système
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type VideoModule = typeof import('expo-video');

function loadVideoModule(): VideoModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- chargement différé volontaire
    return require('expo-video') as VideoModule;
  } catch {
    return null;
  }
}

/**
 * Vignette JPEG de la vidéo terminée, rangée dans le dossier `montages`.
 * Même méthode que pour les vidéos des albums (services/media.ts) : `generateThumbnailsAsync`
 * d'expo-video, le remplaçant officiel d'expo-video-thumbnails (déprécié au SDK 58).
 * Renvoie `null` si ce n'est pas possible (navigateur, vidéo illisible) : la fiche affiche alors une icône.
 */
async function createResultThumbnail(videoUri: string, durationMs: number | null): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const video = loadVideoModule();
  if (!video) return null;

  let player: VideoPlayer | null = null;
  let frames: VideoThumbnail[] = [];
  let context: ImageManipulatorContext | null = null;
  let image: ImageRef | null = null;
  let savedUri: string | null = null;
  try {
    player = video.createVideoPlayer(null);
    player.muted = true;
    await player.replaceAsync(videoUri);

    // La vidéo est attachée au lecteur un court instant après `replaceAsync` : on réessaie tant que la liste est vide.
    let time = thumbnailTimeSeconds(durationMs);
    for (let attempt = 0; attempt < 6 && frames.length === 0; attempt += 1) {
      if (attempt > 0) await wait(150);
      try {
        frames = await player.generateThumbnailsAsync([time], {
          maxWidth: THUMBNAIL_MAX_EDGE,
          maxHeight: THUMBNAIL_MAX_EDGE,
        });
      } catch (error) {
        if (time === 0) throw error;
        time = 0;
      }
    }
    const frame = frames[0];
    if (!frame) return null;

    context = ImageManipulator.manipulate(frame);
    image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: THUMBNAIL_JPEG_QUALITY });
    savedUri = saved.uri;
    return await importFile(saved.uri, FOLDER, { extension: 'jpg' });
  } catch {
    return null;
  } finally {
    discardTemp(savedUri);
    release(image);
    release(context);
    frames.forEach(release);
    release(player);
  }
}

export type ImportResultOutcome =
  | { status: 'ok'; montage: Montage }
  | { status: 'cancelled' }
  /** Le fichier choisi n'est pas une vidéo. */
  | { status: 'not-video' }
  /** Site : le navigateur n'a pas pu la garder (trop lourde, plus de place). Rien n'est changé. */
  | { status: 'not-kept' }
  /** `message` est technique (journal), jamais à afficher tel quel. */
  | { status: 'error'; message: string };

/**
 * Ouvre la photothèque (VIDÉOS seulement), copie la vidéo choisie dans l'app, fabrique sa vignette
 * et l'attache au montage. Réservé à l'auteur : le droit est vérifié AVANT d'ouvrir le sélecteur
 * (`ServiceError` sinon). Aucune permission n'est demandée : le sélecteur du système ne donne à
 * l'app que la vidéo choisie. La vidéo est gardée telle que CapCut l'a exportée (pas de recompression).
 */
export async function importResultVideo(montageId: ID, actorId: ID): Promise<ImportResultOutcome> {
  const montage = requireRow('montages', montageId);
  requireCanManage(montage, actorId);

  let pickedUri: string | null = null;
  let file: string | null = null;
  let thumbnailFile: string | null = null;
  try {
    // IMPORTANT (navigateur) : aucun `await` avant cet appel, sinon le navigateur bloque la fenêtre de choix.
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsMultipleSelection: false,
      allowsEditing: false,
      quality: 1,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current,
    });
    const asset = result.canceled ? undefined : result.assets?.[0];
    if (!asset) return { status: 'cancelled' };
    pickedUri = asset.uri;
    if (assetKind(asset) !== 'video') return { status: 'not-video' };

    file = await importFile(asset.uri, FOLDER, { extension: resolveExtension(asset, 'video') });
    // Elle ne vivrait que le temps de la page : mieux vaut le dire que ranger une vidéo qui disparaît.
    if (isFleeting(file)) return { status: 'not-kept' };
    const durationMs = normalizeDurationMs(asset.duration, Platform.OS === 'web');
    thumbnailFile = await createResultThumbnail(uriFor(file) ?? asset.uri, durationMs);
    const updated = await attachResult(montageId, { file, thumbnailFile, durationMs }, actorId);
    return { status: 'ok', montage: updated };
  } catch (error) {
    // Rien ne doit traîner si l'on n'a pas pu aller au bout.
    await deleteFile(file);
    await deleteFile(thumbnailFile);
    if (error instanceof ServiceError) throw error;
    return { status: 'error', message: errorMessage(error, 'import-failed') };
  } finally {
    discardTemp(pickedUri);
  }
}

// ---------------------------------------------------------------------------
// Vidéo terminée : partager, enregistrer dans Photos
// ---------------------------------------------------------------------------

/**
 * La vidéo terminée peut sortir de l'app si la personne voit le montage ; pour la vidéo de
 * quelqu'un d'autre, elle doit déclarer avoir son accord (comme pour les photos des albums).
 */
function requireResultForBroadcast(montageId: ID, actorId: ID, authorConsent: boolean | undefined): Montage & { resultFile: string } {
  const montage = requireRow('montages', montageId);
  requireCanView(montage, actorId);
  if (!montage.resultFile) throw new ServiceError('invalid', 'no result video');
  if (montage.ownerId !== actorId && !authorConsent) throw new ServiceError('needs-author', 'author consent required');
  return montage as Montage & { resultFile: string };
}

/** Nom de fichier lisible pour le partage : « Souvenirs de Rome.mp4 ». */
function resultFileName(montage: Montage & { resultFile: string }): string {
  return `${montage.title}.${extensionOf(montage.resultFile, 'mp4')}`;
}

/** Ouvre la feuille de partage du téléphone avec la vidéo terminée. */
export async function shareMontageVideo(
  montageId: ID,
  actorId: ID,
  options: { authorConsent?: boolean } = {},
): Promise<ShareOutcome> {
  const montage = requireResultForBroadcast(montageId, actorId, options.authorConsent);
  const fileName = resultFileName(montage);
  let uri: string;
  try {
    uri = await copyToCache(montage.resultFile, fileName);
    // Sur le site, c'est `shareFile` qui efface la position cachée : il n'y a pas de fichier à modifier.
    if (Platform.OS !== 'web') await eraseLocationInCopy(new FsFile(uri));
  } catch (error) {
    // Jamais le fichier de l'app à la place : il peut dire où la vidéo a été prise.
    return { status: 'error', message: error instanceof Error ? error.message : 'copy-failed' };
  }
  const mimeType = mimeFromExtension(extensionOf(montage.resultFile, 'mp4')) ?? 'video/mp4';
  return shareFile({ uri, mimeType, fileName }, { dialogTitle: montage.title });
}

/** Enregistre la vidéo terminée dans l'app Photos du téléphone. */
export async function saveMontageVideoToPhotos(
  montageId: ID,
  actorId: ID,
  options: { authorConsent?: boolean } = {},
): Promise<SaveResult> {
  const montage = requireResultForBroadcast(montageId, actorId, options.authorConsent);
  return saveToPhotoLibrary([montage.resultFile]);
}
