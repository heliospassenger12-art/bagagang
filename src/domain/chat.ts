/** Logique du chat : réactions, regroupement par jour, non-lus, aperçus. */
import { deviceTimeZone, groupByDay } from './dates';
import { journeyTitle } from './journey';
import { placeTitle } from './sharedPlace';
import type { ChatMessage, ID, ISODate, ItemAttachment, TimeZone } from './types';

export const QUICK_REACTIONS: string[] = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

/**
 * Ajoute ou retire la réaction d'un utilisateur. Ne modifie pas l'objet reçu ;
 * un émoji sans plus personne disparaît de la liste.
 */
export function toggleReaction(
  reactions: Record<string, ID[]>,
  emoji: string,
  userId: ID,
): Record<string, ID[]> {
  const next: Record<string, ID[]> = {};
  Object.keys(reactions).forEach((key) => {
    next[key] = [...reactions[key]];
  });
  const users = next[emoji] ?? [];
  const updated = users.includes(userId) ? users.filter((id) => id !== userId) : [...users, userId];
  if (updated.length === 0) delete next[emoji];
  else next[emoji] = updated;
  return next;
}

/** Messages triés et regroupés par jour (dans le fuseau du téléphone par défaut). */
export function groupMessagesByDay(
  messages: readonly ChatMessage[],
  tz: TimeZone = deviceTimeZone(),
): { day: ISODate; items: ChatMessage[] }[] {
  return groupByDay(
    messages,
    (message) => message.createdAt,
    () => tz,
  );
}

/** Message d'un autre que cette personne n'a pas encore lu. */
export function isUnread(message: ChatMessage, userId: ID): boolean {
  return (
    message.senderId !== userId &&
    message.kind !== 'system' &&
    // Un message « en attente » n'est pas encore parti : il n'est pas « non lu » pour les autres.
    message.status === 'sent' &&
    !message.readBy.includes(userId)
  );
}

/** Nombre de messages des autres que cet utilisateur n'a pas encore lus. */
export function unreadCount(messages: readonly ChatMessage[], userId: ID): number {
  return messages.filter((message) => isUnread(message, userId)).length;
}

const ATTACHMENT_LABEL: Record<ItemAttachment['type'], string> = {
  expense: '💶 Dépense',
  ticket: '🎫 Billet',
  checklist: '✅ Liste',
  album: '🖼️ Album',
  planEvent: '🗓️ Événement',
};

/** Aperçu court d'un message, ex. « Léa : 📷 Photo ». */
export function messagePreview(message: ChatMessage, senderName: string): string {
  let content: string;
  if (message.kind === 'photo') content = '📷 Photo';
  else if (message.kind === 'video') content = '🎬 Vidéo';
  else if (message.kind === 'attachment' && message.attachment) {
    const { attachment } = message;
    if (attachment.type === 'journey') content = journeyTitle(attachment.journey);
    else content = attachment.type === 'place' ? placeTitle(attachment.place) : ATTACHMENT_LABEL[attachment.type];
  }
  else content = message.text.trim();
  if (message.kind === 'system') return content;
  if ((message.kind === 'photo' || message.kind === 'video') && message.text.trim()) {
    content = `${content} · ${message.text.trim()}`;
  }
  return `${senderName} : ${content}`;
}

const GROUP_WINDOW_MS = 5 * 60_000;

/** Deux messages du même auteur à moins de 5 minutes s'affichent collés (sans répéter le nom). */
export function isGroupedWithPrevious(previous: ChatMessage | undefined, current: ChatMessage): boolean {
  if (!previous || previous.kind === 'system' || current.kind === 'system') return false;
  if (previous.senderId !== current.senderId) return false;
  const gap = new Date(current.createdAt).getTime() - new Date(previous.createdAt).getTime();
  return gap >= 0 && gap <= GROUP_WINDOW_MS;
}

/** Réponses toutes faites des faux voyageurs (démonstration du chat, sans réseau). */
export const SIMULATED_REPLIES: string[] = [
  'Top, merci !',
  'Ça marche pour moi 👍',
  'Trop hâte d’y être !',
  'Bien vu, je regarde ça ce soir.',
  'Parfait, on fait comme ça.',
  'Haha 😂',
  'Je m’en occupe.',
  'Bonne idée !',
];

/** Choisit une réponse de façon déterministe (même `seed` → même réponse), pratique pour les tests. */
export function pickSimulatedReply(seed: number): string {
  const safe = Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) : 0;
  return SIMULATED_REPLIES[safe % SIMULATED_REPLIES.length];
}
