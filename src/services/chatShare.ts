/**
 * Envoi d'un élément de l'app (dépense, billet, liste, album, événement) dans
 * le chat du voyage. Séparé du service de chat pour que chaque fonctionnalité
 * puisse proposer « Envoyer dans le chat » sans dépendre de l'écran de chat.
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import type { ChatAttachment, ChatMessage, ID } from '@/domain/types';

export async function sendAttachmentToChat(
  tripId: ID,
  senderId: ID,
  attachment: ChatAttachment,
  text = '',
): Promise<ChatMessage> {
  const message: ChatMessage = {
    ...newEntity(),
    tripId,
    senderId,
    kind: 'attachment',
    text,
    mediaFile: null,
    mediaThumbnailFile: null,
    mediaWidth: null,
    mediaHeight: null,
    durationMs: null,
    replyToId: null,
    reactions: {},
    readBy: [senderId],
    status: 'sent',
    attachment,
  };
  return db.insert('messages', message);
}
