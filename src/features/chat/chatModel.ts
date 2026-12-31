/**
 * Petits calculs PURS de l'écran de chat (aucun import React) : ordre des
 * lignes, coches de lecture, taille des vignettes… Ils sont testés dans
 * `chatModel.test.ts`.
 */
import { groupMessagesByDay, isGroupedWithPrevious, isUnread, messagePreview, QUICK_REACTIONS } from '@/domain/chat';
import { deviceTimeZone } from '@/domain/dates';
import type { ChatAttachment, ChatMessage, ID, ISODate, ItemAttachment, TimeZone } from '@/domain/types';

// ---------------------------------------------------------------------------
// Lignes de la liste
// ---------------------------------------------------------------------------

export type ChatRow =
  | { type: 'day'; key: string; day: ISODate }
  | {
      type: 'message';
      key: string;
      message: ChatMessage;
      /** `true` si le message précédent est du même auteur, juste avant : on ne répète ni le nom ni l'avatar. */
      grouped: boolean;
    };

/**
 * Lignes à afficher, de la plus RÉCENTE à la plus ancienne : la liste est
 * « inversée » (elle part du bas, comme dans toute messagerie). Le séparateur
 * de jour vient donc APRÈS les messages de ce jour dans le tableau, ce qui le
 * place au-dessus d'eux à l'écran.
 */
export function buildChatRows(messages: readonly ChatMessage[], tz: TimeZone = deviceTimeZone()): ChatRow[] {
  const rows: ChatRow[] = [];
  for (const group of groupMessagesByDay(messages, tz)) {
    rows.push({ type: 'day', key: `day-${group.day}`, day: group.day });
    group.items.forEach((message, index) => {
      rows.push({
        type: 'message',
        key: message.id,
        message,
        grouped: isGroupedWithPrevious(group.items[index - 1], message),
      });
    });
  }
  return rows.reverse();
}

/** Messages des autres que cette personne n'a pas encore vus, du plus récent au plus ancien, comme les lignes. */
export function unseenIds(rows: readonly ChatRow[], userId: ID): ID[] {
  return rows.flatMap((row) => (row.type === 'message' && isUnread(row.message, userId) ? [row.message.id] : []));
}

// ---------------------------------------------------------------------------
// Accusés de lecture
// ---------------------------------------------------------------------------

/** Horloge = en attente, une coche = envoyé, deux coches = lu par tous les autres participants. */
export type ReceiptState = 'pending' | 'sent' | 'read';

/** Participants (hors auteur) qui ont lu le message, dans l'ordre des participants du voyage. */
export function readersOf(message: Pick<ChatMessage, 'senderId' | 'readBy'>, memberIds: readonly ID[]): ID[] {
  return memberIds.filter((id) => id !== message.senderId && message.readBy.includes(id));
}

/** `waiting` : le message attend encore le réseau sur ce téléphone, même s'il est déjà rangé comme « envoyé ». */
export function receiptState(
  message: Pick<ChatMessage, 'senderId' | 'readBy' | 'status'>,
  memberIds: readonly ID[],
  waiting = false,
): ReceiptState {
  if (waiting || message.status !== 'sent') return 'pending';
  const others = memberIds.filter((id) => id !== message.senderId);
  // Seul dans le voyage : personne ne peut « lire », on reste sur une coche.
  if (others.length === 0) return 'sent';
  return others.every((id) => message.readBy.includes(id)) ? 'read' : 'sent';
}

// ---------------------------------------------------------------------------
// Réactions
// ---------------------------------------------------------------------------

export interface ReactionEntry {
  emoji: string;
  count: number;
  /** L'identité affichée a mis cette réaction. */
  mine: boolean;
}

/** Réactions à afficher sous une bulle : d'abord les émojis rapides (ordre fixe), puis les autres. */
export function reactionEntries(reactions: Record<string, ID[]>, userId: ID): ReactionEntry[] {
  const rank = (emoji: string) => {
    const index = QUICK_REACTIONS.indexOf(emoji);
    return index === -1 ? QUICK_REACTIONS.length : index;
  };
  return Object.keys(reactions)
    .filter((emoji) => reactions[emoji].length > 0)
    .sort((a, b) => rank(a) - rank(b))
    .map((emoji) => ({ emoji, count: reactions[emoji].length, mine: reactions[emoji].includes(userId) }));
}

// ---------------------------------------------------------------------------
// Citations, médias, pièces jointes
// ---------------------------------------------------------------------------

/** Extrait d'un message cité, SANS le nom de l'auteur (affiché à part, en gras). */
export function quoteSnippet(message: ChatMessage): string {
  const preview = messagePreview(message, '');
  return preview.startsWith(' : ') ? preview.slice(3) : preview;
}

export interface Box {
  width: number;
  height: number;
}

const MIN_SIDE = 120;

/**
 * Taille d'une vignette photo/vidéo dans une bulle : on garde les proportions
 * du média sans dépasser la largeur ni la hauteur autorisées. Sans dimensions
 * connues, on affiche un carré.
 */
export function mediaBox(width: number | null, height: number | null, maxWidth: number, maxHeight: number): Box {
  const safeMaxWidth = Math.max(1, Math.floor(maxWidth));
  const safeMaxHeight = Math.max(1, Math.floor(maxHeight));
  if (!width || !height || width <= 0 || height <= 0) {
    const side = Math.min(safeMaxWidth, safeMaxHeight);
    return { width: side, height: side };
  }
  const scale = Math.min(safeMaxWidth / width, safeMaxHeight / height);
  // Un panorama très étroit ou une image minuscule restent assez grands pour être touchés.
  return {
    width: Math.min(safeMaxWidth, Math.max(MIN_SIDE, Math.round(width * scale))),
    height: Math.min(safeMaxHeight, Math.max(MIN_SIDE, Math.round(height * scale))),
  };
}

/** Durée d'une vidéo : « 0:07 », « 1:05 », « 1:02:03 ». Chaîne vide si inconnue. */
export function formatDuration(durationMs: number | null | undefined): string {
  if (durationMs == null || !Number.isFinite(durationMs) || durationMs < 0) return '';
  const total = Math.round(durationMs / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const two = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

const ATTACHMENT_SEGMENT: Record<ItemAttachment['type'], string> = {
  expense: 'expense',
  checklist: 'list',
  album: 'album',
  ticket: 'tickets',
  planEvent: 'planning',
};

/** Adresse de l'écran de détail d'un élément partagé dans le chat. */
export function attachmentPath(tripId: ID, attachment: ChatAttachment): string {
  if (attachment.type === 'journey') return `/trip/${tripId}/journey`;
  if (attachment.type === 'place') return `/trip/${tripId}/discover/place/${encodeURIComponent(attachment.refId)}`;
  return `/trip/${tripId}/${ATTACHMENT_SEGMENT[attachment.type]}/${attachment.refId}`;
}

// ---------------------------------------------------------------------------
// Double tap = cœur
// ---------------------------------------------------------------------------

/** Emoji posé par un double tap sur un message. */
export const DOUBLE_TAP_EMOJI = '❤️';
/** Délai maximal entre les deux touches d'un double tap (ms). */
export const DOUBLE_TAP_MS = 300;

/** Deux touches assez rapprochées pour faire un double tap. */
export function isDoubleTap(previousTapAt: number | null, now: number, delay = DOUBLE_TAP_MS): boolean {
  return previousTapAt !== null && now - previousTapAt >= 0 && now - previousTapAt <= delay;
}

/**
 * Le double tap AJOUTE un cœur, il ne l'enlève jamais (un double tap répété par mégarde ne doit pas
 * retirer le cœur ; on l'enlève en touchant la pastille). Rien sur un message pas encore envoyé.
 */
export function shouldAddHeart(message: Pick<ChatMessage, 'reactions' | 'status'>, userId: ID): boolean {
  if (message.status !== 'sent') return false;
  return !(message.reactions[DOUBLE_TAP_EMOJI] ?? []).includes(userId);
}
