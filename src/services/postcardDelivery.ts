/**
 * Cartes postales : faire SORTIR une carte de l'app.
 *
 * - images finales (recto, verso) en haute définition, rangées dans le dossier `postcards` ;
 * - envoi par message à un simple numéro de téléphone (fenêtre Messages du téléphone, pré-remplie) ;
 * - feuille de partage (WhatsApp, Mail, AirDrop…), un fichier à la fois ;
 * - enregistrement dans l'app Photos ;
 * - impression et export en PDF.
 *
 * Sur le site, l'écran dessine l'image ou le PDF en mémoire et le donne ici (`drawnUri`) : rien n'est rangé.
 *
 * Règles revérifiées ici à chaque appel (l'écran seul ne protège rien) :
 * - SEUL L'AUTEUR d'une carte la fait sortir de l'app. Un participant avec qui elle est partagée
 *   peut la regarder, rien de plus ; une carte privée d'un autre se comporte comme une carte interdite ;
 * - rien ne part sans geste explicite : pour un message, c'est la personne qui appuie sur « Envoyer »
 *   dans l'app Messages ;
 * - le numéro du destinataire sert à ouvrir Messages et n'est JAMAIS enregistré : l'historique ne
 *   garde qu'un prénom, le moyen et la date.
 *
 * Les refus de droits lèvent une `ServiceError` ; ce qui dépend du téléphone (pas de SMS, pas
 * d'imprimante, fenêtre refermée…) revient sous forme de résultat `{ status }`, jamais d'erreur.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';
import * as Print from 'expo-print';
import * as SMS from 'expo-sms';
import { Platform } from 'react-native';

import {
  cleanMessageNote,
  cleanRecipientNumber,
  expectedImageSize,
  needsResize,
  postcardFileBaseName,
  type PixelSize,
  type PostcardImageKind,
} from '@/domain/postcardDelivery';
import { isPrintLayoutId, jpegDataUri, printHtml, printPlan, type PrintLayoutId, type PrintPlan } from '@/domain/postcardPrint';
import { normalizeDesign, sameDesign, type PostcardDesign, type PostcardSide } from '@/domain/postcards';
import type { ID, Postcard } from '@/domain/types';

import { ServiceError } from './errors';
import { copyToCache, fileSize, importFile, uriFor } from './files';
import { requireCanManage, requireRow, requireTripMember } from './guards';
import { saveToPhotoLibrary } from './media';
import { discardPostcardFiles, recordPostcardSend, setPostcardRenders } from './postcards';
import { downloadRecap } from './recapImage';
import { shareFile } from './share';

const FOLDER = 'postcards';
/** Sous-dossier du cache de partage (vidé avec lui lors d'une réinitialisation). */
const CACHE_DIRECTORY = ['escale-partage', 'cartes'] as const;
const JPEG_QUALITY = 0.92;
const NO_MARGINS = { top: 0, right: 0, bottom: 0, left: 0 };

// ---------------------------------------------------------------------------
// Droits
// ---------------------------------------------------------------------------

/**
 * Renvoie la carte si `actorId` en est l'AUTEUR et participe toujours au voyage ; refuse sinon.
 * Toutes les sorties de l'app passent par ici.
 */
function requireAuthor(postcardId: ID, actorId: ID): Postcard {
  const postcard = requireRow('postcards', postcardId);
  requireCanManage(postcard, actorId);
  requireTripMember(postcard.tripId, actorId);
  return postcard;
}

// ---------------------------------------------------------------------------
// Fichiers
// ---------------------------------------------------------------------------

/** Mots traduits par l'écran pour nommer les fichiers partagés (« Carte postale », « recto »…). */
export interface PostcardFileLabels {
  prefix: string;
  front: string;
  back: string;
  both: string;
}

function fileNameFor(postcard: Postcard, kind: PostcardImageKind | null, labels: PostcardFileLabels, extension: string): string {
  return `${postcardFileBaseName(labels.prefix, postcard.title, kind ? labels[kind] : '')}.${extension}`;
}

/** Sur iPhone, la capture rend un chemin nu (« /private/var/… ») : on en fait une adresse `file://`. */
function toFileUri(uriOrPath: string): string {
  return uriOrPath.startsWith('/') ? `file://${uriOrPath}` : uriOrPath;
}

interface Releasable {
  release(): void;
}

function release(target: Releasable | null | undefined): void {
  try {
    target?.release();
  } catch {
    // déjà libéré : sans gravité
  }
}

/**
 * Met une image capturée exactement à la taille voulue. La capture suit la densité de l'écran :
 * selon le téléphone elle peut sortir un peu (ou beaucoup) plus grande que la taille d'impression.
 * En cas d'échec on garde l'image telle quelle : mieux vaut une carte un peu trop grande que rien.
 */
async function fitToSize(uri: string, expected: PixelSize): Promise<string> {
  if (Platform.OS === 'web') return uri;
  let context: ReturnType<typeof ImageManipulator.manipulate> | null = null;
  let original: ImageRef | null = null;
  let resized: ImageRef | null = null;
  try {
    context = ImageManipulator.manipulate(uri);
    original = await context.renderAsync();
    if (!needsResize({ width: original.width, height: original.height }, expected)) return uri;
    context.resize({ width: expected.width, height: expected.height });
    resized = await context.renderAsync();
    const saved = await resized.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
    return saved.uri || uri;
  } catch {
    return uri;
  } finally {
    release(original);
    release(resized);
    release(context);
  }
}

/** Copie un fichier quelconque dans le cache de partage sous un nom lisible. Renvoie l'adresse de la copie. */
async function copyUriToCache(uri: string, fileName: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  const directory = new Directory(Paths.cache, ...CACHE_DIRECTORY);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  const destination = new File(directory, fileName);
  if (destination.exists) destination.delete();
  await new File(uri).copy(destination);
  return destination.uri;
}

/** Vrai si le fichier de l'app existe bien sur le téléphone (toujours faux dans un navigateur). */
async function fileExists(relativePath: string | null | undefined): Promise<boolean> {
  if (!relativePath) return false;
  try {
    const size = await fileSize(relativePath);
    return size !== null && size > 0;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Images finales
// ---------------------------------------------------------------------------

/**
 * Vrai si les deux images finales (recto et verso) existent et sont à jour. Elles sont oubliées dès
 * que le dessin change (`updatePostcard`), et on vérifie que les fichiers sont toujours là.
 */
export async function hasPostcardRenders(postcard: Pick<Postcard, 'frontFile' | 'backFile'>): Promise<boolean> {
  return (await fileExists(postcard.frontFile)) && (await fileExists(postcard.backFile));
}

export interface PostcardCaptures {
  /** Dessin qui a été photographié : s'il a changé entre-temps, les images sont refusées. */
  design: PostcardDesign;
  /** Adresses des fichiers TEMPORAIRES rendus par la capture (`null` : capture échouée). */
  front: string | null;
  back: string | null;
}

/**
 * Range les images finales d'une carte (A6 à 300 points par pouce : 1748 × 1240 pixels) dans le
 * dossier `postcards` et note leurs chemins dans `frontFile` / `backFile`. Les anciennes images sont
 * effacées. Réservé à l'auteur de la carte.
 */
export async function savePostcardRenders(postcardId: ID, captures: PostcardCaptures, actorId: ID): Promise<Postcard> {
  const postcard = requireAuthor(postcardId, actorId);
  if (!captures.front || !captures.back) throw new ServiceError('invalid', 'capture missing');
  const design = normalizeDesign(postcard.design);
  // La carte a été modifiée pendant la capture : ces images ne lui correspondent plus.
  if (!sameDesign(design, normalizeDesign(captures.design))) throw new ServiceError('invalid', 'stale capture');

  const size = expectedImageSize('front', design.orientation);
  const imported: string[] = [];
  try {
    for (const side of ['front', 'back'] as const) {
      const uri = await fitToSize(toFileUri(captures[side] as string), size);
      imported.push(await importFile(uri, FOLDER, { extension: 'jpg' }));
    }
    return await setPostcardRenders(postcardId, { frontFile: imported[0], backFile: imported[1] }, actorId);
  } catch (error) {
    // Rien n'a été enregistré : on ne laisse pas traîner les copies.
    await discardPostcardFiles(imported);
    if (error instanceof ServiceError) throw error;
    throw new ServiceError('invalid', 'render import failed');
  }
}

interface ReadyImage {
  uri: string;
  fileName: string;
}

/**
 * Prépare l'image à faire sortir de l'app, sous un nom lisible. `front` et `back` viennent TOUJOURS
 * des images finales enregistrées ; `both` (recto + verso sur une image) vient de la capture
 * fournie par l'écran, comme toutes les images du site. Renvoie `null` si l'image n'existe pas (encore).
 */
async function readyImage(
  postcard: Postcard,
  kind: PostcardImageKind,
  labels: PostcardFileLabels,
  drawnUri: string | null | undefined,
): Promise<ReadyImage | null> {
  const fileName = fileNameFor(postcard, kind, labels, 'jpg');
  if (Platform.OS === 'web') return drawnUri ? { uri: drawnUri, fileName } : null;
  try {
    if (kind === 'both') {
      if (!drawnUri) return null;
      const orientation = normalizeDesign(postcard.design).orientation;
      const fitted = await fitToSize(toFileUri(drawnUri), expectedImageSize('both', orientation));
      return { uri: await copyUriToCache(fitted, fileName), fileName };
    }
    const relative = kind === 'front' ? postcard.frontFile : postcard.backFile;
    if (!relative || !(await fileExists(relative))) return null;
    return { uri: await copyToCache(relative, fileName), fileName };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Envoi par message
// ---------------------------------------------------------------------------

/** Vrai si ce téléphone sait ouvrir la fenêtre Messages (faux : iPad sans carte, simulateur, navigateur). */
export async function canSendMessages(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return await SMS.isAvailableAsync();
  } catch {
    return false;
  }
}

export interface PostcardMessageInput {
  /** Numéro du destinataire, tel que saisi ou choisi dans le répertoire. Jamais enregistré. */
  phone: string;
  /** Prénom gardé dans l'historique des envois (peut être vide). */
  recipientName: string;
  /** Petit mot d'accompagnement, modifiable dans Messages. */
  note: string;
  /** `both` : une seule image recto + verso ; `front` : le recto seul. */
  image: 'both' | 'front';
  /** Capture « recto + verso » (fichier temporaire), nécessaire quand `image` vaut `both`. */
  combinedUri?: string | null;
  labels: PostcardFileLabels;
}

export type PostcardMessageOutcome =
  /** La personne a appuyé sur « Envoyer » dans Messages : l'envoi est noté dans l'historique. */
  | { status: 'sent'; postcard: Postcard }
  /** Fenêtre refermée sans envoyer : rien n'est parti, rien n'est noté. */
  | { status: 'cancelled' }
  /** Android ne dit pas si le message est parti : à l'écran de le demander. */
  | { status: 'unknown' }
  /** Pas de SMS sur cet appareil : proposer la feuille de partage. */
  | { status: 'unavailable' }
  /** L'image de la carte n'est pas prête. */
  | { status: 'no-image' }
  | { status: 'error' };

/**
 * Ouvre la fenêtre Messages du téléphone, pré-remplie : destinataire, petit mot, carte en pièce
 * jointe. Rien ne part tant que la personne n'a pas appuyé sur « Envoyer ». Réservé à l'auteur.
 */
export async function sendPostcardByMessage(
  postcardId: ID,
  input: PostcardMessageInput,
  actorId: ID,
): Promise<PostcardMessageOutcome> {
  const postcard = requireAuthor(postcardId, actorId);
  const number = cleanRecipientNumber(input.phone);
  if (!number) throw new ServiceError('invalid', 'phone number');
  if (!(await canSendMessages())) return { status: 'unavailable' };

  const image = await readyImage(postcard, input.image === 'front' ? 'front' : 'both', input.labels, input.combinedUri);
  if (!image) return { status: 'no-image' };

  try {
    // Android exige une adresse `content://` pour confier un fichier à une autre app.
    const uri = Platform.OS === 'android' ? new File(image.uri).contentUri : image.uri;
    const { result } = await SMS.sendSMSAsync([number], cleanMessageNote(input.note), {
      attachments: { uri, mimeType: 'image/jpeg', filename: image.fileName },
    });
    if (result === 'cancelled') return { status: 'cancelled' };
    if (result !== 'sent') return { status: 'unknown' };
  } catch {
    return { status: 'error' };
  }
  // Seuls le prénom, le moyen et la date sont notés : le numéro n'est gardé nulle part.
  const updated = await recordPostcardSend(postcardId, { recipientName: input.recipientName, channel: 'message' }, actorId);
  return { status: 'sent', postcard: updated };
}

// ---------------------------------------------------------------------------
// Feuille de partage
// ---------------------------------------------------------------------------

/** Feuille de partage ; dans un navigateur qui n'en a pas (ordinateur), le fichier va dans les téléchargements. */
async function handOver(
  file: { uri: string; mimeType: string; fileName: string },
  dialogTitle: string | undefined,
): Promise<{ status: 'shared' | 'downloaded' | 'unavailable' | 'error' }> {
  const { status } = await shareFile(file, { dialogTitle });
  if (status === 'unavailable' && downloadRecap(file.uri, file.fileName)) return { status: 'downloaded' };
  return { status };
}

export interface PostcardShareInput {
  image: PostcardImageKind;
  /** Image fabriquée par l'écran : la capture « recto + verso » sur téléphone (`image` = `both`), n'importe laquelle sur le site. */
  drawnUri?: string | null;
  labels: PostcardFileLabels;
  /** Titre de la fenêtre (Android et navigateur seulement). */
  dialogTitle?: string;
}

export type PostcardShareOutcome =
  /** La feuille s'est ouverte puis refermée. Le téléphone ne dit pas si la carte est vraiment partie. */
  | { status: 'shared' }
  /** Ordinateur : l'image est dans les téléchargements. */
  | { status: 'downloaded' }
  | { status: 'unavailable' }
  | { status: 'no-image' }
  | { status: 'error' };

/** Ouvre la feuille de partage du téléphone avec UNE image de la carte. Réservé à l'auteur. */
export async function sharePostcardImage(postcardId: ID, input: PostcardShareInput, actorId: ID): Promise<PostcardShareOutcome> {
  const postcard = requireAuthor(postcardId, actorId);
  const image = await readyImage(postcard, input.image, input.labels, input.drawnUri);
  if (!image) return { status: 'no-image' };
  return handOver({ ...image, mimeType: 'image/jpeg' }, input.dialogTitle);
}

// ---------------------------------------------------------------------------
// App Photos
// ---------------------------------------------------------------------------

export type PostcardPhotosOutcome =
  | { status: 'saved'; saved: number; failed: number; postcard: Postcard }
  /** Accès à la photothèque refusé : à autoriser dans les Réglages. */
  | { status: 'denied' }
  | { status: 'unavailable' }
  | { status: 'no-image' }
  | { status: 'error' };

/** Enregistre le recto et le verso dans l'app Photos du téléphone. Réservé à l'auteur. */
export async function savePostcardToPhotos(postcardId: ID, actorId: ID): Promise<PostcardPhotosOutcome> {
  const postcard = requireAuthor(postcardId, actorId);
  if (!(await hasPostcardRenders(postcard))) return { status: 'no-image' };
  let result: Awaited<ReturnType<typeof saveToPhotoLibrary>>;
  try {
    result = await saveToPhotoLibrary([postcard.frontFile as string, postcard.backFile as string]);
  } catch {
    return { status: 'error' };
  }
  if (result.status !== 'ok') return { status: result.status };
  if (result.saved === 0) return { status: 'error' };
  const updated = await recordPostcardSend(postcardId, { channel: 'photos' }, actorId);
  return { status: 'saved', saved: result.saved, failed: result.failed, postcard: updated };
}

// ---------------------------------------------------------------------------
// Impression et PDF
// ---------------------------------------------------------------------------

export interface PostcardPrintInput {
  layout: PrintLayoutId;
  /** Légende de la feuille A4 (« Découpez en suivant les traits »), déjà traduite. */
  caption: string;
  labels: PostcardFileLabels;
  /** Site : le PDF déjà fabriqué par l'écran (`useCardPdf`). */
  drawnUri?: string | null;
}

export type PostcardPrintOutcome =
  /** iPhone : l'impression a bien été lancée ; elle est notée dans l'historique. */
  | { status: 'printed'; postcard: Postcard }
  /** Android : la fenêtre d'impression s'est ouverte, on ne sait pas si l'impression a eu lieu. */
  | { status: 'opened' }
  /** Fenêtre refermée sans imprimer. */
  | { status: 'cancelled' }
  | { status: 'unavailable' }
  | { status: 'no-image' }
  | { status: 'error' };

export type PostcardPdfOutcome =
  /** Le PDF a été fabriqué et la feuille de partage s'est ouverte. */
  | { status: 'shared' }
  | { status: 'downloaded' }
  | { status: 'unavailable' }
  | { status: 'no-image' }
  | { status: 'error' };

interface PrintDocument {
  html: string;
  plan: PrintPlan;
}

/** Lit une image finale et la rend sous forme d'adresse `data:` (base64). `null` si elle manque. */
async function imageDataUri(relativePath: string | null): Promise<string | null> {
  if (!relativePath || !(await fileExists(relativePath))) return null;
  const uri = uriFor(relativePath);
  if (!uri) return null;
  const base64 = await new File(uri).base64();
  return base64 ? jpegDataUri(base64) : null;
}

/**
 * Fabrique la page à imprimer : les images y sont incorporées en base64, car l'impression sur
 * iPhone ne sait pas lire un fichier de l'app. Renvoie `null` si une image nécessaire manque.
 */
async function printDocument(postcard: Postcard, input: PostcardPrintInput): Promise<PrintDocument | null> {
  const plan = printPlan(input.layout, normalizeDesign(postcard.design).orientation);
  const images: Partial<Record<PostcardSide, string>> = {};
  for (const side of plan.sides) {
    const data = await imageDataUri(side === 'front' ? postcard.frontFile : postcard.backFile);
    if (!data) return null;
    images[side] = data;
  }
  const title = postcardFileBaseName(input.labels.prefix, postcard.title);
  return { plan, html: printHtml(plan, { images, title, caption: input.caption }) };
}

function requirePrintLayout(layout: unknown): asserts layout is PrintLayoutId {
  if (!isPrintLayoutId(layout)) throw new ServiceError('invalid', 'print layout');
}

/**
 * Ouvre la fenêtre d'impression du téléphone (AirPrint sur iPhone) avec la mise en page choisie.
 * Réservé à l'auteur de la carte.
 */
export async function printPostcard(postcardId: ID, input: PostcardPrintInput, actorId: ID): Promise<PostcardPrintOutcome> {
  const postcard = requireAuthor(postcardId, actorId);
  requirePrintLayout(input.layout);
  // Dans un navigateur, `expo-print` imprimerait l'écran de l'app et non la carte.
  if (Platform.OS === 'web') return { status: 'unavailable' };

  let document: PrintDocument | null;
  try {
    document = await printDocument(postcard, input);
  } catch {
    return { status: 'error' };
  }
  if (!document) return { status: 'no-image' };

  try {
    await Print.printAsync({
      html: document.html,
      width: document.plan.widthPt,
      height: document.plan.heightPt,
      orientation: document.plan.orientation === 'landscape' ? Print.Orientation.landscape : Print.Orientation.portrait,
      margins: NO_MARGINS,
    });
  } catch (error) {
    // iPhone : la promesse est rejetée quand on referme la fenêtre sans imprimer.
    const message = error instanceof Error ? error.message : '';
    return /did not complete|incomplete|cancel/i.test(message) ? { status: 'cancelled' } : { status: 'error' };
  }
  // Android rend la main dès que la fenêtre est affichée : impossible de savoir si l'on a imprimé.
  if (Platform.OS !== 'ios') return { status: 'opened' };
  const updated = await recordPostcardSend(postcardId, { channel: 'print' }, actorId);
  return { status: 'printed', postcard: updated };
}

/**
 * Fabrique un PDF de la carte (même mise en page que l'impression) puis ouvre la feuille de partage :
 * pour l'envoyer à un imprimeur, l'enregistrer dans Fichiers… Réservé à l'auteur de la carte.
 */
export async function exportPostcardPdf(postcardId: ID, input: PostcardPrintInput, actorId: ID): Promise<PostcardPdfOutcome> {
  const postcard = requireAuthor(postcardId, actorId);
  requirePrintLayout(input.layout);
  const fileName = fileNameFor(postcard, null, input.labels, 'pdf');
  if (Platform.OS === 'web') {
    return input.drawnUri ? handOver({ uri: input.drawnUri, mimeType: 'application/pdf', fileName }, fileName) : { status: 'no-image' };
  }

  try {
    const document = await printDocument(postcard, input);
    if (!document) return { status: 'no-image' };
    const printed = await Print.printToFileAsync({
      html: document.html,
      width: document.plan.widthPt,
      height: document.plan.heightPt,
      margins: NO_MARGINS,
    });
    let uri = printed.uri;
    try {
      uri = await copyUriToCache(printed.uri, fileName);
    } catch {
      // Copie impossible : on partage le fichier d'origine, qui garde son nom technique.
    }
    return await handOver({ uri, mimeType: 'application/pdf', fileName }, fileName);
  } catch {
    return { status: 'error' };
  }
}
