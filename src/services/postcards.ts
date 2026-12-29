/**
 * Cartes postales : toutes les écritures.
 *
 * Règles :
 * - une carte est PRIVÉE par défaut ; partagée, les autres la VOIENT mais seul son auteur la
 *   modifie, la duplique ou la supprime ;
 * - les photos d'une carte sont des COPIES rangées dans le dossier `postcards` : la carte ne dépend
 *   ni de l'album d'origine ni de la photothèque ;
 * - une photo d'album ne peut être prise que si la personne la voit ET peut la diffuser
 *   (`canBroadcastMedia`) ; pour la photo d'un autre, il faut déclarer avoir son accord
 *   (`authorConsent`, sinon `needs-author`) ;
 * - dès qu'une photo n'est plus utilisée (dessin remplacé, carte supprimée), son fichier est effacé ;
 * - l'historique des envois (prénom, moyen, date) n'est tenu que par l'auteur ; on n'y garde JAMAIS
 *   de numéro de téléphone (l'envoi lui-même est dans `postcardDelivery.ts`).
 */
import { Asset } from 'expo-asset';
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { newEntity, newId } from '@/data/ids';
import { GROUP, PRIVATE, canBroadcastMedia, normalizeShare, type ShareSettings } from '@/domain/permissions';
import { defaultPostcardPhotoIds } from '@/domain/postcardDefaults';
import { appendSend, cleanRecipientName, isSendChannel } from '@/domain/postcardDelivery';
import { setSlotPhoto, updateBack, updateRecipient, updateStamp } from '@/domain/postcardEdit';
import { buildTemplateDesign, type PostcardTemplateId, type TemplateContext } from '@/domain/postcardTemplates';
import {
  POSTCARD_LIMITS,
  normalizeDesign,
  postcardDesignFiles,
  sameDesign,
  type PostcardDesign,
  type PostcardPhoto,
} from '@/domain/postcards';
import type { ID, Postcard, PostcardSend, PostcardSendChannel } from '@/domain/types';

import { ServiceError } from './errors';
import { deleteFile, extensionOf, importFile, localUri } from './files';
import { applyShare, requireCanManage, requireRow, requireText, requireTripMember } from './guards';
import { captureWithCamera, pickFromLibrary, type PickResult } from './media';
import { routeLabel } from '@/domain/roadTrip';

const FOLDER = 'postcards';

// ---------------------------------------------------------------------------
// Fichiers
// ---------------------------------------------------------------------------

/** Vrai pour une adresse complète (navigateur : `blob:`, `data:`, `http:`…). */
function isAbsoluteUri(value: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith('/');
}

/** Vrai pour un fichier rangé dans le dossier des cartes postales de l'app. */
function isPostcardPath(file: string): boolean {
  return file.startsWith(`${FOLDER}/`) && !file.includes('..');
}

/** Tous les fichiers d'une carte : photos du dessin et images finales. */
function postcardFiles(row: Pick<Postcard, 'design' | 'frontFile' | 'backFile'>): string[] {
  const files = postcardDesignFiles(row.design);
  for (const file of [row.frontFile, row.backFile]) if (file && !files.includes(file)) files.push(file);
  return files;
}

/** Vrai si une carte enregistrée (autre que `exceptId`) utilise ce fichier. */
function usedByAnotherPostcard(file: string, exceptId: ID | null): boolean {
  return db.list('postcards', (row) => row.id !== exceptId && postcardFiles(row).includes(file)).length > 0;
}

/** Efface les fichiers donnés, sauf ceux qu'une carte enregistrée utilise encore. */
async function deleteUnused(files: readonly (string | null | undefined)[], exceptId: ID | null): Promise<void> {
  const unique = Array.from(new Set(files.filter((file): file is string => !!file)));
  await Promise.all(unique.filter((file) => !usedByAnotherPostcard(file, exceptId)).map((file) => deleteFile(file)));
}

/**
 * Vérifie les photos NOUVELLES d'un dessin : ce sont forcément des copies faites pour les cartes
 * (dossier `postcards`), jamais le fichier d'un album, d'un billet ou de la carte de quelqu'un
 * d'autre. Dans un navigateur il n'y a pas de dossier d'app : les adresses complètes sont admises.
 */
function requireOwnPhotoFiles(design: PostcardDesign, alreadyThere: readonly string[], exceptId: ID | null): void {
  for (const file of postcardDesignFiles(design)) {
    if (alreadyThere.includes(file)) continue;
    if (isAbsoluteUri(file)) {
      if (Platform.OS !== 'web') throw new ServiceError('invalid', 'absolute photo uri');
      continue;
    }
    if (!isPostcardPath(file)) throw new ServiceError('invalid', 'photo outside postcards folder');
    if (usedByAnotherPostcard(file, exceptId)) throw new ServiceError('invalid', 'photo of another postcard');
  }
}

function cleanTitle(title: string): string {
  return requireText(title, 'title').slice(0, POSTCARD_LIMITS.titleLength);
}

// ---------------------------------------------------------------------------
// Créer, modifier, partager, supprimer, dupliquer
// ---------------------------------------------------------------------------

export interface PostcardInput {
  title: string;
  /** Dessin de la carte ; il est toujours remis d'aplomb (`normalizeDesign`) avant d'être enregistré. */
  design: PostcardDesign;
  /** Privé par défaut. */
  share?: ShareSettings;
}

export async function createPostcard(tripId: ID, input: PostcardInput, actorId: ID): Promise<Postcard> {
  const trip = requireTripMember(tripId, actorId);
  const design = normalizeDesign(input.design);
  requireOwnPhotoFiles(design, [], null);
  const postcard: Postcard = {
    ...newEntity(),
    tripId,
    title: cleanTitle(input.title),
    design,
    frontFile: null,
    backFile: null,
    sends: [],
    ownerId: actorId,
    ...normalizeShare(input.share ?? PRIVATE, actorId, trip),
  };
  return db.insert('postcards', postcard);
}

/**
 * Modifie le titre ou le dessin d'une carte. Réservé à son auteur.
 * Quand le dessin change : les photos qui n'y figurent plus sont effacées, et les images finales
 * (recto, verso) sont oubliées puisqu'elles ne correspondent plus à la carte.
 */
export async function updatePostcard(
  postcardId: ID,
  patch: { title?: string; design?: PostcardDesign },
  actorId: ID,
): Promise<Postcard> {
  const postcard = requireRow('postcards', postcardId);
  requireCanManage(postcard, actorId);
  const next: Partial<Postcard> = {};
  if (patch.title !== undefined) next.title = cleanTitle(patch.title);

  let obsolete: (string | null)[] = [];
  if (patch.design !== undefined) {
    const design = normalizeDesign(patch.design);
    if (!sameDesign(design, normalizeDesign(postcard.design))) {
      const before = postcardDesignFiles(postcard.design);
      requireOwnPhotoFiles(design, before, postcardId);
      const kept = postcardDesignFiles(design);
      obsolete = [...before.filter((file) => !kept.includes(file)), postcard.frontFile, postcard.backFile];
      next.design = design;
      next.frontFile = null;
      next.backFile = null;
    }
  }
  if (Object.keys(next).length === 0) return postcard;
  const updated = db.update('postcards', postcardId, next);
  if (!updated) throw new ServiceError('not-found', `postcards/${postcardId}`);
  await deleteUnused(obsolete, null);
  return updated;
}

/** Change le réglage privé / partagé. Réservé à l'auteur de la carte. */
export async function setPostcardShare(postcardId: ID, share: ShareSettings, actorId: ID): Promise<Postcard> {
  return applyShare('postcards', postcardId, share, actorId);
}

/** Supprime la carte et tous ses fichiers. Réservé à son auteur. */
export async function deletePostcard(postcardId: ID, actorId: ID): Promise<void> {
  const postcard = requireRow('postcards', postcardId);
  requireCanManage(postcard, actorId);
  db.remove('postcards', postcardId);
  await deleteUnused(postcardFiles(postcard), null);
}

/**
 * Crée une copie de la carte (réservé à son auteur) : même dessin, mais ses photos sont de NOUVELLES
 * copies, pour que supprimer l'une des deux cartes n'abîme pas l'autre. La copie est privée et n'a
 * encore été envoyée à personne. Une photo dont le fichier a disparu est simplement retirée de la copie.
 */
export async function duplicatePostcard(postcardId: ID, actorId: ID, options: { title?: string } = {}): Promise<Postcard> {
  const postcard = requireRow('postcards', postcardId);
  requireCanManage(postcard, actorId);
  const trip = requireTripMember(postcard.tripId, actorId);
  const title = cleanTitle(options.title ?? postcard.title);
  const source = normalizeDesign(postcard.design);

  const copies = new Map<string, string | null>();
  for (const file of postcardDesignFiles(source)) {
    try {
      const uri = await localUri(file);
      copies.set(file, uri ? await importFile(uri, FOLDER, { extension: extensionOf(file, 'jpg') }) : null);
    } catch {
      copies.set(file, null);
    }
  }
  const design: PostcardDesign = {
    ...source,
    front: {
      ...source.front,
      photos: source.front.photos.map((slot) => {
        if (!slot.photo) return slot;
        const file = copies.get(slot.photo.file);
        return file ? { ...slot, photo: { ...slot.photo, file } } : { ...slot, photo: null };
      }),
    },
  };
  const copy: Postcard = {
    ...newEntity(),
    tripId: postcard.tripId,
    title,
    design: normalizeDesign(design),
    frontFile: null,
    backFile: null,
    sends: [],
    ownerId: actorId,
    ...normalizeShare(PRIVATE, actorId, trip),
  };
  return db.insert('postcards', copy);
}

/**
 * Enregistre les images finales de la carte (recto et/ou verso), déjà copiées dans le dossier
 * `postcards`. Réservé à l'auteur. L'ancienne image remplacée est effacée. Ces images sont oubliées
 * dès que le dessin change (voir `updatePostcard`).
 */
export async function setPostcardRenders(
  postcardId: ID,
  renders: { frontFile?: string | null; backFile?: string | null },
  actorId: ID,
): Promise<Postcard> {
  const postcard = requireRow('postcards', postcardId);
  requireCanManage(postcard, actorId);
  const next: Partial<Postcard> = {};
  const obsolete: (string | null)[] = [];
  for (const key of ['frontFile', 'backFile'] as const) {
    const file = renders[key];
    if (file === undefined || file === postcard[key]) continue;
    if (file !== null && !isPostcardPath(file) && !(Platform.OS === 'web' && isAbsoluteUri(file))) {
      throw new ServiceError('invalid', 'render outside postcards folder');
    }
    next[key] = file;
    obsolete.push(postcard[key]);
  }
  if (Object.keys(next).length === 0) return postcard;
  const updated = db.update('postcards', postcardId, next);
  if (!updated) throw new ServiceError('not-found', `postcards/${postcardId}`);
  await deleteUnused(obsolete, null);
  return updated;
}

// ---------------------------------------------------------------------------
// Photos d'une carte
// ---------------------------------------------------------------------------

export interface AlbumPhotoImport {
  /** La copie, prête à être posée dans un emplacement de la carte. */
  photo: PostcardPhoto;
  /** Vrai si la photo est celle d'un autre participant : il faut lui demander son accord. */
  needsAuthorConsent: boolean;
  authorId: ID;
}

/**
 * Copie une photo d'un album du voyage pour l'utiliser sur une carte.
 * Refusé si ce n'est pas une photo, si elle vient d'un autre voyage, ou si la personne ne la voit
 * pas / ne peut pas la diffuser (album privé d'un autre). L'original n'est jamais touché.
 * Photo d'un autre participant : il faut déclarer avoir son accord (`authorConsent`), comme pour
 * les montages ; sinon `needs-author`, et rien n'est copié.
 */
export async function importPostcardPhotoFromMedia(
  tripId: ID,
  mediaId: ID,
  actorId: ID,
  options: { authorConsent?: boolean } = {},
): Promise<AlbumPhotoImport> {
  const trip = requireTripMember(tripId, actorId);
  const media = requireRow('media', mediaId);
  // Un média d'un autre voyage se comporte comme s'il n'existait pas.
  if (media.tripId !== tripId) throw new ServiceError('not-found', `media/${mediaId}`);
  const decision = canBroadcastMedia(media, db.get('albums', media.albumId), actorId, trip);
  if (!decision.allowed) throw new ServiceError('forbidden', decision.reason);
  if (media.kind !== 'photo') throw new ServiceError('invalid', 'not a photo');
  // Vérifié AVANT la copie : un refus ne laisse aucun fichier derrière lui.
  if (decision.needsAuthorConsent && options.authorConsent !== true) {
    throw new ServiceError('needs-author', 'author consent required');
  }
  const source = await localUri(media.file);
  if (!source) throw new ServiceError('not-found', 'media file');
  const file = await importFile(source, FOLDER, { extension: extensionOf(media.file, 'jpg') });
  const photo: PostcardPhoto = { file, width: media.width, height: media.height };
  if (decision.needsAuthorConsent) photo.authorId = media.authorId;
  return { photo, needsAuthorConsent: decision.needsAuthorConsent, authorId: media.authorId };
}

/**
 * Photos posées d'office sur une NOUVELLE carte (pour qu'elle ne soit pas impersonnelle) : les
 * propres photos de la personne, dans des albums du voyage qu'elle voit et que `canBroadcastMedia`
 * autorise sans accord de quiconque (voir `defaultPostcardPhotoIds`). Chacune est COPIÉE comme avec
 * `importPostcardPhotoFromMedia`, qui revérifie les droits. Au plus `limit` photos ; une photo qui
 * ne peut pas être copiée est simplement passée. Liste vide : la carte reste sans photo.
 */
export async function importDefaultPostcardPhotos(tripId: ID, actorId: ID, limit = 1): Promise<PostcardPhoto[]> {
  const trip = requireTripMember(tripId, actorId);
  const count = Math.max(0, Math.min(POSTCARD_LIMITS.photoSlots, Math.floor(limit) || 0));
  const ids = defaultPostcardPhotoIds(
    { albums: db.list('albums', (album) => album.tripId === tripId), media: db.list('media', (media) => media.tripId === tripId) },
    actorId,
    trip,
    count,
  );
  const photos: PostcardPhoto[] = [];
  for (const mediaId of ids) {
    try {
      const result = await importPostcardPhotoFromMedia(tripId, mediaId, actorId);
      // Sécurité : jamais la photo d'un autre sans son accord (déjà exclue par le choix).
      if (result.needsAuthorConsent) await discardPostcardFiles([result.photo.file]);
      else photos.push(result.photo);
    } catch {
      // Photo introuvable sur le téléphone, par exemple : on passe à la suivante.
    }
  }
  return photos;
}

/**
 * Copie une image quelconque (adresse d'un fichier) dans le dossier des cartes.
 * `size` : taille en pixels si elle est connue (sinon la photo remplit simplement son emplacement).
 */
export async function importPostcardPhotoFromUri(
  tripId: ID,
  uri: string,
  size: { width: number; height: number } | null,
  actorId: ID,
): Promise<PostcardPhoto> {
  requireTripMember(tripId, actorId);
  const source = requireText(uri, 'uri');
  const file = await importFile(source, FOLDER, { extension: extensionOf(source, 'jpg') });
  return {
    file,
    width: Math.max(0, Math.round(size?.width ?? 0)) || 0,
    height: Math.max(0, Math.round(size?.height ?? 0)) || 0,
  };
}

export type PostcardPickResult =
  | { status: 'ok'; photos: PostcardPhoto[] }
  | { status: 'cancelled' }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' }
  | { status: 'error' };

async function toPhotos(result: PickResult): Promise<PostcardPickResult> {
  if (result.status === 'error') return { status: 'error' };
  if (result.status !== 'ok') return result;
  const photos: PostcardPhoto[] = [];
  for (const item of result.items) {
    if (item.kind === 'photo') {
      photos.push({ file: item.file, width: item.width, height: item.height });
    } else {
      // Une carte n'accepte que des photos : on efface ce qui a été copié pour rien.
      await deleteFile(item.file);
      await deleteFile(item.thumbnailFile);
    }
  }
  return photos.length > 0 ? { status: 'ok', photos } : { status: 'cancelled' };
}

/**
 * Ouvre la photothèque (photos seulement) et copie le choix dans le dossier des cartes.
 * `limit` : nombre de photos acceptées (une par défaut).
 */
export async function pickPostcardPhotos(tripId: ID, actorId: ID, limit = 1): Promise<PostcardPickResult> {
  // IMPORTANT (navigateur) : aucun `await` avant d'ouvrir le sélecteur, sinon il est bloqué.
  requireTripMember(tripId, actorId);
  const count = Math.max(1, Math.min(POSTCARD_LIMITS.photoSlots, Math.floor(limit) || 1));
  return toPhotos(await pickFromLibrary({ allowVideos: false, multiple: count > 1, limit: count, folder: FOLDER }));
}

/** Prend une photo avec l'appareil photo et la copie dans le dossier des cartes. */
export async function capturePostcardPhoto(tripId: ID, actorId: ID): Promise<PostcardPickResult> {
  requireTripMember(tripId, actorId);
  return toPhotos(await captureWithCamera({ mode: 'photo', folder: FOLDER }));
}

/**
 * Efface des photos copiées pour une carte mais finalement non gardées (carte quittée sans
 * enregistrer, photo remplacée avant l'enregistrement). Un fichier qu'une carte enregistrée utilise
 * encore, ou qui n'est pas dans le dossier des cartes, n'est jamais touché.
 */
export async function discardPostcardFiles(files: readonly string[]): Promise<void> {
  await deleteUnused(
    files.filter((file) => typeof file === 'string' && isPostcardPath(file)),
    null,
  );
}

// ---------------------------------------------------------------------------
// Historique des envois
// ---------------------------------------------------------------------------

export interface PostcardSendInput {
  /** Prénom affiché dans l'historique (facultatif). Un numéro de téléphone en est toujours retiré. */
  recipientName?: string;
  channel: PostcardSendChannel;
}

/**
 * Note un envoi dans l'historique de la carte : prénom, moyen, date. Réservé à l'auteur de la carte.
 * Aucun numéro de téléphone n'est enregistré, même glissé dans le prénom.
 */
export async function recordPostcardSend(postcardId: ID, input: PostcardSendInput, actorId: ID): Promise<Postcard> {
  const postcard = requireRow('postcards', postcardId);
  requireCanManage(postcard, actorId);
  if (!isSendChannel(input.channel)) throw new ServiceError('invalid', 'send channel');
  const send: PostcardSend = {
    id: newId(),
    recipientName: cleanRecipientName(input.recipientName ?? ''),
    channel: input.channel,
    sentAt: new Date().toISOString(),
  };
  const updated = db.update('postcards', postcardId, { sends: appendSend(postcard.sends, send) });
  if (!updated) throw new ServiceError('not-found', `postcards/${postcardId}`);
  return updated;
}

/** Retire une ligne de l'historique des envois (notée par erreur). Réservé à l'auteur de la carte. */
export async function removePostcardSend(postcardId: ID, sendId: ID, actorId: ID): Promise<Postcard> {
  const postcard = requireRow('postcards', postcardId);
  requireCanManage(postcard, actorId);
  const sends = Array.isArray(postcard.sends) ? postcard.sends : [];
  if (!sends.some((send) => send.id === sendId)) return postcard;
  const updated = db.update('postcards', postcardId, { sends: sends.filter((send) => send.id !== sendId) });
  if (!updated) throw new ServiceError('not-found', `postcards/${postcardId}`);
  return updated;
}

// ---------------------------------------------------------------------------
// Cartes d'exemple du voyage de démonstration
// ---------------------------------------------------------------------------

/**
 * Illustrations embarquées dans l'app (les couvertures de voyage), utilisées comme « photos » des
 * cartes d'exemple : la démonstration ne dépend ainsi ni de la photothèque ni d'un réseau.
 * Tailles en pixels des fichiers d'`assets/images/covers`.
 */
const DEMO_PICTURES = {
  city: { module: require('@/assets/images/covers/city.jpg') as number, width: 800, height: 800 },
  food: { module: require('@/assets/images/covers/food.jpg') as number, width: 800, height: 800 },
  nature: { module: require('@/assets/images/covers/nature.jpg') as number, width: 800, height: 800 },
} as const;

type DemoPicture = keyof typeof DEMO_PICTURES;

const DEMO_MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/**
 * Copie une illustration embarquée dans le dossier des cartes (dans un navigateur : son adresse est
 * gardée telle quelle). Renvoie `null` si elle n'a pas pu être lue : la carte garde alors un
 * emplacement vide, la démonstration ne plante pas.
 */
async function importDemoPicture(name: DemoPicture): Promise<PostcardPhoto | null> {
  const picture = DEMO_PICTURES[name];
  try {
    const asset = Asset.fromModule(picture.module);
    await asset.downloadAsync();
    const uri = asset.localUri ?? asset.uri;
    if (!uri) return null;
    const file = await importFile(uri, FOLDER, { extension: 'jpg' });
    return { file, width: picture.width, height: picture.height };
  } catch {
    return null;
  }
}

/** Dessin d'un modèle, garni des illustrations données (dans l'ordre des emplacements). */
async function demoDesign(templateId: PostcardTemplateId, ctx: TemplateContext, pictures: readonly DemoPicture[]): Promise<PostcardDesign> {
  let design = buildTemplateDesign(templateId, ctx, 'landscape');
  for (let index = 0; index < pictures.length; index += 1) {
    const photo = await importDemoPicture(pictures[index]);
    if (photo) design = setSlotPhoto(design, index, photo);
  }
  return design;
}

/**
 * Crée les deux cartes d'exemple du voyage de démonstration, au nom de `ownerId` : une carte PRIVÉE
 * prête à être envoyée (« Bons baisers de Rome ») et une carte PARTAGÉE avec le groupe. Les textes
 * sont des données d'exemple (ce qu'une personne aurait écrit), pas des textes d'interface.
 * Si le voyage a déjà des cartes, on n'en ajoute pas.
 */
export async function seedDemoPostcards(tripId: ID, ownerId: ID): Promise<Postcard[]> {
  const trip = requireTripMember(tripId, ownerId);
  const existing = db.list('postcards', (row) => row.tripId === tripId);
  if (existing.length > 0) return existing;

  const owner = db.get('users', ownerId);
  const name = (owner?.name ?? '').trim();
  const destination = (routeLabel(trip.destination) || trip.name || '').trim();
  // « Rome, Italie » → « Rome » : la ville seule tient mieux dans un titre et sur le timbre.
  const city = destination.split(',')[0].trim() || destination;
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trip.startDate ?? '');
  const ctx: TemplateContext = {
    destination: city,
    dateLabel: date ? `${DEMO_MONTHS[Number(date[2]) - 1] ?? ''} ${date[1]}`.trim() : '',
    dayLabel: date ? `${date[3]}.${date[2]}.${date[1]}` : '',
    name,
    lead: 'Bons baisers de',
    greeting: `Bons baisers de ${city}`,
    closing: 'Je vous embrasse,',
    stampValue: 'Lettre verte',
  };

  // 1. Carte privée, écrite pour une personne : il ne reste qu'à l'envoyer.
  let forGranny = await demoDesign('vintage', ctx, ['city']);
  forGranny = updateBack(forGranny, {
    message:
      'Chère Mamie,\nRome est encore plus belle qu’en photo ! Nous avons vu le Colisée, mangé des glaces et marché des kilomètres. Je te raconte tout à mon retour.',
    closing: 'Je t’embrasse fort,',
    signatureText: name,
  });
  forGranny = updateStamp(forGranny, { art: 'monument' });
  forGranny = updateRecipient(forGranny, { name: 'Mamie Jeanne', lines: [] });

  // 2. Carte souvenir, partagée avec tout le groupe.
  let forGroup = await demoDesign('polaroid', ctx, ['city', 'food', 'nature']);
  forGroup = updateBack(forGroup, {
    message: 'Quel week-end ! Merci à tous pour ces trois jours : les ruelles, les pâtes, les fous rires… On recommence quand ?',
    closing: 'À très vite,',
    signatureText: name,
  });

  const privateCard = await createPostcard(tripId, { title: `Bons baisers de ${city}`, design: forGranny }, ownerId);
  const sharedCard = await createPostcard(tripId, { title: 'Souvenir du groupe', design: forGroup, share: GROUP }, ownerId);
  return [privateCard, sharedCard];
}
