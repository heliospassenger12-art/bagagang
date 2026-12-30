/**
 * Chat du voyage : toutes les écritures + le « transport ».
 *
 * PRÊT POUR LE TEMPS RÉEL. Un message est d'abord écrit en local avec le
 * statut « en attente », puis confié à un TRANSPORT qui l'envoie. Aujourd'hui
 * le transport est local (tout reste sur le téléphone). Demain, on le
 * remplace par un transport Supabase Realtime avec `setChatTransport(...)` :
 * les écrans ne changent pas. Les messages reçus arriveront par
 * `db.applyRemote`.
 *
 * Envoi différé : sans réseau, les messages restent « en attente » et
 * partent tout seuls au retour de la connexion (`flushPendingMessages`).
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { session } from '@/data/session';
import { markReadPatch, pickSimulatedReply, toggleReaction } from '@/domain/chat';
import type { ChatMessage, ID, MediaKind } from '@/domain/types';

import { ServiceError } from './errors';
import { deleteFile } from './files';
import { requireRow, requireTripMember } from './guards';

// ---------------------------------------------------------------------------
// Transport
// ---------------------------------------------------------------------------

export interface ChatTransport {
  /** Envoie un message. La promesse réussit quand le serveur l'a bien reçu, échoue sinon. */
  send(message: ChatMessage): Promise<void>;
}

/** Transport local : rien ne quitte le téléphone. Échoue si le mode « hors ligne simulé » est activé (en développement seulement). */
export const localChatTransport: ChatTransport = {
  async send() {
    if (__DEV__ && session.get().simulateOffline) throw new Error('offline');
  },
};

let transport: ChatTransport = localChatTransport;

/** Branche un autre transport (futur backend temps réel, ou un faux pour les tests). */
export function setChatTransport(next: ChatTransport | null): void {
  transport = next ?? localChatTransport;
}

async function deliver(message: ChatMessage): Promise<ChatMessage> {
  try {
    await transport.send(message);
    return db.update('messages', message.id, { status: 'sent' }) ?? message;
  } catch {
    // Pas de réseau : le message reste en attente et repartira plus tard.
    return db.get('messages', message.id) ?? message;
  }
}

// ---------------------------------------------------------------------------
// Envoi
// ---------------------------------------------------------------------------

function baseMessage(tripId: ID, senderId: ID): ChatMessage {
  return {
    ...newEntity(),
    tripId,
    senderId,
    kind: 'text',
    text: '',
    mediaFile: null,
    mediaThumbnailFile: null,
    mediaWidth: null,
    mediaHeight: null,
    durationMs: null,
    replyToId: null,
    reactions: {},
    readBy: [senderId],
    status: 'pending',
    attachment: null,
  };
}

function checkReply(tripId: ID, replyToId: ID | null | undefined): ID | null {
  if (!replyToId) return null;
  return db.get('messages', replyToId)?.tripId === tripId ? replyToId : null;
}

export async function sendTextMessage(
  tripId: ID,
  senderId: ID,
  text: string,
  options: { replyToId?: ID | null } = {},
): Promise<ChatMessage> {
  requireTripMember(tripId, senderId);
  const trimmed = text.trim();
  if (trimmed === '') throw new ServiceError('invalid', 'empty message');
  const message = db.insert('messages', {
    ...baseMessage(tripId, senderId),
    text: trimmed,
    replyToId: checkReply(tripId, options.replyToId),
  });
  const delivered = await deliver(message);
  if (delivered.status === 'sent') scheduleSimulatedReply(delivered);
  return delivered;
}

/** Photo ou vidéo déjà copiée dans l'app (dossier `chat`). */
export interface ChatMediaInput {
  kind: MediaKind;
  file: string;
  thumbnailFile: string | null;
  width: number;
  height: number;
  durationMs: number | null;
}

export async function sendMediaMessage(
  tripId: ID,
  senderId: ID,
  media: ChatMediaInput,
  options: { text?: string; replyToId?: ID | null } = {},
): Promise<ChatMessage> {
  requireTripMember(tripId, senderId);
  const message = db.insert('messages', {
    ...baseMessage(tripId, senderId),
    kind: media.kind,
    text: (options.text ?? '').trim(),
    mediaFile: media.file,
    mediaThumbnailFile: media.thumbnailFile,
    mediaWidth: media.width,
    mediaHeight: media.height,
    durationMs: media.durationMs,
    replyToId: checkReply(tripId, options.replyToId),
  });
  const delivered = await deliver(message);
  if (delivered.status === 'sent') scheduleSimulatedReply(delivered);
  return delivered;
}

/**
 * Renvoie les messages restés « en attente » (du plus ancien au plus récent).
 * À appeler au retour du réseau ou à l'ouverture du chat. Renvoie le nombre de messages partis.
 */
export async function flushPendingMessages(tripId?: ID): Promise<number> {
  const pending = db
    .list('messages', (message) => message.status !== 'sent' && (!tripId || message.tripId === tripId))
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  let sent = 0;
  const lastByTrip = new Map<ID, ChatMessage>();
  for (const message of pending) {
    const delivered = await deliver(message);
    if (delivered.status === 'sent') {
      sent += 1;
      lastByTrip.set(delivered.tripId, delivered);
    }
  }
  // Les faux voyageurs lisent (et répondent une seule fois) aux messages qui viennent de partir.
  lastByTrip.forEach((message) => scheduleSimulatedReply(message));
  return sent;
}

/** Active ou coupe le mode « hors ligne simulé ». En le coupant, les messages en attente partent. */
export async function setSimulatedOffline(offline: boolean): Promise<number> {
  session.set({ simulateOffline: offline });
  return offline ? 0 : flushPendingMessages();
}

// ---------------------------------------------------------------------------
// Réactions, lecture, suppression
// ---------------------------------------------------------------------------

export async function toggleMessageReaction(messageId: ID, emoji: string, userId: ID): Promise<ChatMessage> {
  const message = requireRow('messages', messageId);
  requireTripMember(message.tripId, userId);
  return db.update('messages', messageId, { reactions: toggleReaction(message.reactions, emoji, userId) }) ?? message;
}

/** Marque comme lus tous les messages du voyage (accusés de lecture). Renvoie le nombre de messages marqués. */
export async function markTripRead(tripId: ID, userId: ID): Promise<number> {
  requireTripMember(tripId, userId);
  let count = 0;
  // Seuls les messages réellement partis comptent : un message « en attente » n'est pas encore reçu.
  const received = db.list(
    'messages',
    (row) => row.tripId === tripId && row.senderId !== userId && row.status === 'sent',
  );
  for (const message of received) {
    const patch = markReadPatch(message, userId);
    if (patch) {
      db.update('messages', message.id, patch);
      count += 1;
    }
  }
  return count;
}

/** Supprime un de MES messages (et sa photo / vidéo). */
export async function deleteMessage(messageId: ID, actorId: ID): Promise<void> {
  const message = requireRow('messages', messageId);
  if (message.senderId !== actorId) throw new ServiceError('forbidden', 'not your message');
  db.remove('messages', messageId);
  await deleteFile(message.mediaFile);
  await deleteFile(message.mediaThumbnailFile);
}

// ---------------------------------------------------------------------------
// Faux voyageurs (démonstration, sans réseau)
// ---------------------------------------------------------------------------

const timers = new Set<ReturnType<typeof setTimeout>>();

/** Annule les réponses simulées en attente (changement de voyage, réinitialisation, tests). */
export function cancelSimulatedReplies(): void {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
}

function later(delayMs: number, action: () => void): void {
  const timer = setTimeout(() => {
    timers.delete(timer);
    try {
      action();
    } catch (error) {
      console.warn('[chat] réponse simulée impossible', error);
    }
  }, delayMs);
  timers.add(timer);
}

/**
 * Fait « vivre » le chat pendant les tests : les faux voyageurs lisent le
 * message, et l'un d'eux répond quelques secondes plus tard. En développement
 * SEULEMENT, et éteint d'office (Réglages › Démonstration) : dans l'app livrée,
 * personne ne reçoit de fausse réponse, même si son téléphone a gardé l'ancien réglage.
 */
function scheduleSimulatedReply(message: ChatMessage): void {
  if (!__DEV__ || !session.get().simulateReplies || transport !== localChatTransport) return;
  const trip = db.get('trips', message.tripId);
  if (!trip) return;
  // Seuls les faux voyageurs « absents » réagissent : ni l'auteur, ni la personne dont on affiche la vue
  // (sinon elle « lirait » et répondrait sans avoir ouvert le chat).
  const viewerId = session.get().currentUserId;
  const others = trip.memberIds.filter(
    (id) => id !== message.senderId && id !== viewerId && db.get('users', id)?.isSimulated,
  );
  if (others.length === 0) return;
  const seed = db.list('messages', (row) => row.tripId === message.tripId).length;

  // 1. Ils lisent le message, et tous ceux déjà partis avant lui (accusés de lecture).
  later(900, () => {
    const upTo = db.get('messages', message.id);
    if (!upTo) return;
    const unread = db.list(
      'messages',
      (row) =>
        row.tripId === message.tripId &&
        row.status === 'sent' &&
        row.createdAt <= upTo.createdAt &&
        others.some((id) => !row.readBy.includes(id)),
    );
    for (const row of unread) {
      db.update('messages', row.id, { readBy: Array.from(new Set([...row.readBy, ...others])) });
    }
  });

  // 2. L'un d'eux répond (ou réagit simplement à une photo).
  const responder = others[seed % others.length];
  later(2200, () => {
    if (!db.get('trips', message.tripId) || !db.get('messages', message.id)) return;
    if (message.kind !== 'text') {
      db.update('messages', message.id, {
        reactions: toggleReaction(db.get('messages', message.id)?.reactions ?? {}, '❤️', responder),
      });
      return;
    }
    db.insert('messages', {
      ...baseMessage(message.tripId, responder),
      text: pickSimulatedReply(seed),
      status: 'sent',
    });
  });
}
