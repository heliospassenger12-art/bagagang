/**
 * Envoi d'un élément de l'app (dépense, billet, liste, album, événement) dans
 * le chat du voyage. Séparé du service de chat pour que chaque fonctionnalité
 * puisse proposer « Envoyer dans le chat » sans dépendre de l'écran de chat.
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import type { ChatMessage, ID, ItemAttachment } from '@/domain/types';

import { ServiceError } from './errors';
import { requireRow, requireTripMember, type ShareableTable } from './guards';

/** Table où se trouve l'élément désigné par chaque type de pièce jointe. */
const ATTACHMENT_TABLES: Record<ItemAttachment['type'], ShareableTable> = {
  expense: 'expenses',
  ticket: 'tickets',
  checklist: 'checklists',
  album: 'albums',
  planEvent: 'planEvents',
};

export async function sendAttachmentToChat(
  tripId: ID,
  senderId: ID,
  attachment: ItemAttachment,
  text = '',
): Promise<ChatMessage> {
  // Le chat est lu par tout le groupe : seul un participant y écrit, et seulement
  // pour un élément de CE voyage déjà partagé avec le groupe.
  requireTripMember(tripId, senderId);
  const table = ATTACHMENT_TABLES[attachment.type];
  if (!table) throw new ServiceError('invalid', 'unknown attachment type');
  const row = requireRow(table, attachment.refId);
  if (row.tripId !== tripId) throw new ServiceError('invalid', 'item of another trip');
  if (row.visibility !== 'group') throw new ServiceError('forbidden', 'item is not shared with the group');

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
