/**
 * Cartes postales : tout ce qui sert à les ENVOYER, logique pure (aucun import React ni Expo).
 *
 * - la taille des images finales, dont l'image unique « recto + verso » pour les messageries ;
 * - le nettoyage du numéro du destinataire (jamais enregistré) et de son prénom (seule trace gardée) ;
 * - l'historique des envois.
 *
 * La mise en page pour l'impression est dans `postcardPrint.ts`.
 */
import { POSTCARD_FONT_IDS, printSize, type PostcardDesign, type PostcardFontId, type PostcardOrientation } from './postcards';
import { STICKER_META, stickerTextFont } from './postcardStickers';
import type { ISODateTime, PostcardSend, PostcardSendChannel } from './types';

// ---------------------------------------------------------------------------
// Images finales
// ---------------------------------------------------------------------------

/** `front` : recto · `back` : verso · `both` : les deux faces réunies sur UNE image. */
export type PostcardImageKind = 'front' | 'back' | 'both';

/** Site : adresses `blob:` des images d'une carte, gardées en mémoire et jamais rangées. */
export type DrawnPostcard = Record<PostcardImageKind, string>;

export interface PixelSize {
  width: number;
  height: number;
}

/** Marge blanche autour des deux faces et entre elles, sur l'image « recto + verso » (en pixels). */
export const COMBINED_GAP_PX = 48;

export interface CombinedLayout extends PixelSize {
  /** `column` : recto au-dessus du verso (carte en paysage) ; `row` : côte à côte (carte en portrait). */
  direction: 'column' | 'row';
  /** Marge et espace entre les deux faces, en pixels. */
  gap: number;
  /** Taille d'une face, en pixels. */
  card: PixelSize;
}

/**
 * Image unique « recto + verso » : les deux faces à leur taille d'impression sur un fond blanc.
 * Une carte en paysage est empilée (recto en haut), une carte en portrait est posée côte à côte :
 * dans les deux cas l'image reste proche d'un format d'écran de téléphone.
 */
export function combinedLayout(orientation: PostcardOrientation): CombinedLayout {
  const card = printSize(orientation);
  const gap = COMBINED_GAP_PX;
  if (orientation === 'portrait') {
    return { direction: 'row', gap, card, width: card.width * 2 + gap * 3, height: card.height + gap * 2 };
  }
  return { direction: 'column', gap, card, width: card.width + gap * 2, height: card.height * 2 + gap * 3 };
}

/** Taille attendue (en pixels) de l'image finale d'une face ou de l'image « recto + verso ». */
export function expectedImageSize(kind: PostcardImageKind, orientation: PostcardOrientation): PixelSize {
  if (kind === 'both') {
    const { width, height } = combinedLayout(orientation);
    return { width, height };
  }
  return printSize(orientation);
}

/** Vrai si l'image obtenue n'a pas la taille voulue (à un pixel près) et doit être redimensionnée. */
export function needsResize(actual: PixelSize, expected: PixelSize): boolean {
  if (!(actual.width > 0) || !(actual.height > 0)) return false;
  return Math.abs(actual.width - expected.width) > 1 || Math.abs(actual.height - expected.height) > 1;
}

/**
 * Temps d'attente (en millisecondes) entre l'affichage de la carte en grand et sa « photographie » :
 * il laisse aux photos le temps de s'afficher. Plus la carte a de photos, plus on attend.
 */
export function captureSettleMs(photoCount: number): number {
  const count = Number.isFinite(photoCount) ? Math.max(0, Math.floor(photoCount)) : 0;
  return Math.min(2400, 600 + count * 300);
}

/**
 * Polices des décors que l'app écrit elle-même. À garder d'accord avec le rendu
 * (`PostcardBack`, `StampView`, `PostmarkView`, `StickerLayerView`).
 */
const DECOR_FONTS = {
  airmail: 'bebas',
  stamp: 'bebas',
  postmarkPlace: 'bebas',
  postmarkDate: 'elite',
  stickerSubtext: 'elite',
} as const satisfies Record<string, PostcardFontId>;

/**
 * Polices EMBARQUÉES (tout sauf la police du téléphone) dont les images finales ont besoin : celles
 * des textes réellement écrits sur la carte, recto (calques texte, autocollants à texte) et verso
 * (message, formule, signature, adresse, timbre, cachet, « PAR AVION »). Les images ne sont pas
 * enregistrées tant que ces polices ne sont pas chargées : sinon la carte partirait, ou serait
 * imprimée, avec la police du téléphone. Liste vide : la carte peut être fabriquée tout de suite.
 */
export function postcardRenderFonts(design: PostcardDesign): PostcardFontId[] {
  const used = new Set<PostcardFontId>();
  const filled = (value: string | null | undefined) => typeof value === 'string' && value.trim() !== '';

  for (const layer of design.front.layers) {
    if (layer.kind === 'text') {
      if (filled(layer.text)) used.add(layer.font);
    } else if (layer.mode === 'art') {
      const meta = STICKER_META[layer.art];
      if (!meta?.textBox) continue;
      if (filled(layer.text)) used.add(stickerTextFont(layer.art));
      if (meta.hasSubtext && filled(layer.subtext)) used.add(DECOR_FONTS.stickerSubtext);
    }
  }

  const { back } = design;
  const written = [back.message, back.closing, back.signatureText, back.recipient.name, ...back.recipient.lines];
  if (written.some(filled)) used.add(back.font);
  if (back.airmail) used.add(DECOR_FONTS.airmail);
  if (back.stamp.mode !== 'none' && (filled(back.stamp.label) || filled(back.stamp.value))) used.add(DECOR_FONTS.stamp);
  if (back.postmark.enabled) {
    if (filled(back.postmark.place)) used.add(DECOR_FONTS.postmarkPlace);
    if (filled(back.postmark.date)) used.add(DECOR_FONTS.postmarkDate);
  }

  return POSTCARD_FONT_IDS.filter((font) => font !== 'system' && used.has(font));
}

// ---------------------------------------------------------------------------
// Noms de fichiers
// ---------------------------------------------------------------------------

/**
 * Nom de fichier lisible pour le partage (« Carte postale - Bons baisers de Rome - recto ») : le
 * destinataire voit un vrai nom, pas un identifiant. Sans extension.
 */
export function postcardFileBaseName(prefix: string, title: string, suffix = ''): string {
  const clean = (value: string) =>
    (typeof value === 'string' ? value : '')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const parts = [clean(prefix), clean(title).slice(0, 60).trim(), clean(suffix)].filter((part) => part !== '');
  return parts.join(' - ') || 'carte';
}

// ---------------------------------------------------------------------------
// Destinataire
// ---------------------------------------------------------------------------

/** Un numéro compte entre 6 et 15 chiffres (15 : maximum de la norme internationale). */
export const RECIPIENT_MIN_DIGITS = 6;
export const RECIPIENT_MAX_DIGITS = 15;
/** Longueur maximale du prénom gardé dans l'historique. */
export const RECIPIENT_NAME_LENGTH = 40;
/** Longueur maximale du petit mot qui accompagne la carte. */
export const MESSAGE_NOTE_LENGTH = 300;
/** Nombre d'envois gardés dans l'historique d'une carte (les plus anciens sont oubliés). */
export const SENDS_KEPT = 100;

/**
 * Numéro du destinataire prêt à être confié à l'app Messages : un « + » facultatif puis les chiffres.
 * - « 00 33… » devient « +33… » ; « +33 (0)6… » perd son « (0) » ;
 * - aucun indicatif n'est deviné : « 06 12 34 56 78 » reste « 0612345678 », l'app Messages sait
 *   composer un numéro local.
 * Renvoie `null` si ce n'est pas un numéro plausible (6 à 15 chiffres).
 */
export function cleanRecipientNumber(input: string): string | null {
  if (typeof input !== 'string') return null;
  let text = input.trim();
  const plus = text.startsWith('+') || text.startsWith('00');
  if (plus) text = text.replace(/\(\s*0\s*\)/g, '');
  // Autre chose que des chiffres et la ponctuation habituelle d'un numéro : ce n'est pas un numéro.
  if (/[^\d\s().+\-/]/.test(text)) return null;
  let digits = text.replace(/\D/g, '');
  if (!text.startsWith('+') && digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length < RECIPIENT_MIN_DIGITS || digits.length > RECIPIENT_MAX_DIGITS) return null;
  return plus ? `+${digits}` : digits;
}

/** Vrai si le texte contient une suite d'au moins 6 chiffres (éventuellement espacés) : un numéro. */
function looksLikeNumber(text: string): boolean {
  return /(?:\d[\s().\-/]*){6,}/.test(text);
}

/**
 * Nom gardé dans l'historique des envois. On n'y laisse JAMAIS passer un numéro de téléphone :
 * un contact enregistré sous son seul numéro donne un nom vide.
 */
export function cleanRecipientName(input: string): string {
  if (typeof input !== 'string') return '';
  let text = input.replace(/[\u0000-\u001f]/g, ' ');
  // On retire toute suite de chiffres qui ressemble à un numéro (avec son « + » et sa ponctuation).
  text = text.replace(/[([]?\+?(?:\d[\s().\-/\]]*){6,}/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  if (looksLikeNumber(text)) return '';
  return text.slice(0, RECIPIENT_NAME_LENGTH).trim();
}

/**
 * Prénom proposé à partir du nom d'un contact : son premier mot (« Jeanne Dupont » → « Jeanne »,
 * « Mamie » → « Mamie »). La personne peut le corriger avant l'envoi.
 */
export function recipientFirstName(contactName: string): string {
  const name = cleanRecipientName(contactName);
  const first = name.split(' ')[0] ?? '';
  // Un mot d'une seule lettre (« M. Dupont », « J Martin ») ne dit rien : on garde le nom entier.
  return first.replace(/\./g, '').length >= 2 ? first : name;
}

/** Petit mot d'accompagnement, nettoyé et limité en longueur. */
export function cleanMessageNote(input: string): string {
  if (typeof input !== 'string') return '';
  return input.replace(/\r\n?/g, '\n').trim().slice(0, MESSAGE_NOTE_LENGTH);
}

// ---------------------------------------------------------------------------
// Historique des envois
// ---------------------------------------------------------------------------

export const SEND_CHANNELS: readonly PostcardSendChannel[] = ['message', 'share', 'print', 'photos'];

export function isSendChannel(value: unknown): value is PostcardSendChannel {
  return typeof value === 'string' && (SEND_CHANNELS as readonly string[]).includes(value);
}

function timeOf(value: ISODateTime): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Envois du plus récent au plus ancien (une valeur relue abîmée donne une liste vide).
 * Deux envois notés au même instant gardent l'ordre du journal : le dernier ajouté est le plus récent.
 */
export function sortedSends(sends: readonly PostcardSend[] | null | undefined): PostcardSend[] {
  if (!Array.isArray(sends)) return [];
  return sends
    .filter((send): send is PostcardSend => !!send && typeof send.id === 'string' && isSendChannel(send.channel))
    .map((send, position) => ({ send, position }))
    .sort((a, b) => timeOf(b.send.sentAt) - timeOf(a.send.sentAt) || b.position - a.position)
    .map((entry) => entry.send);
}

/** Ajoute un envoi à l'historique, en ne gardant que les `SENDS_KEPT` plus récents. */
export function appendSend(sends: readonly PostcardSend[] | null | undefined, send: PostcardSend): PostcardSend[] {
  const kept = sortedSends([...(Array.isArray(sends) ? sends : []), send]).slice(0, SENDS_KEPT);
  // On enregistre dans l'ordre du temps (le plus ancien d'abord), comme un journal.
  return kept.reverse();
}

/** Nombre de personnes à qui la carte a été envoyée ou partagée (hors impression et photothèque). */
export function deliveredCount(sends: readonly PostcardSend[] | null | undefined): number {
  return sortedSends(sends).filter((send) => send.channel === 'message' || send.channel === 'share').length;
}
