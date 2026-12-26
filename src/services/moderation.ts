/**
 * Sécurité du chat : signaler un message et bloquer un participant.
 *
 * - Signaler : le message part à l'équipe BagaGang (fonction `report_message` de Supabase), qui le lit
 *   dans le tableau de bord. Seulement pour un voyage EN LIGNE, avec son compte, en son nom, et jamais
 *   son propre message. Sans réseau, le signalement attend sur le téléphone et part plus tard.
 * - Bloquer : les messages de la personne sont masqués chez soi. Rien ne part au serveur et la
 *   personne n'est pas prévenue ; on peut débloquer à tout moment.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState, type ReportDraft } from '@/data/syncState';
import { fileKey, keyFromText, keyToText } from '@/domain/sealing';
import { storagePathOf } from '@/domain/sync';
import type { ChatMessage, ID } from '@/domain/types';

import { ServiceError } from './errors';
import { stopSharing } from './livePositions';
import { supabaseClient } from './sync/client';

export type ReportReason = ReportDraft['reason'];
export const REPORT_REASONS: readonly ReportReason[] = ['abuse', 'illegal', 'spam', 'other'];

type Sender = (draft: ReportDraft) => Promise<'sent' | 'retry'>;

/** Envoi à Supabase. Un message supprimé entre-temps ou un refus de la base : inutile de réessayer. */
const supabaseSender: Sender = async (draft) => {
  const client = supabaseClient();
  if (!client) return 'retry';
  try {
    // Voyage chiffré : la base ne peut pas copier le message, on joint ce que la personne a sous les yeux.
    const { error, status } =
      draft.text === undefined
        ? await client.rpc('report_message', { p_message_id: draft.messageId, p_reason: draft.reason })
        : await client.rpc('report_sealed_message', {
            p_message_id: draft.messageId,
            p_reason: draft.reason,
            p_text: draft.text,
            p_media_key: draft.mediaKey ?? null,
          });
    if (!error) return 'sent';
    if (error.code || (status >= 400 && status < 500)) return 'sent';
    return 'retry';
  } catch {
    return 'retry';
  }
};

let sender: Sender = supabaseSender;

/** Tests : remplace l'envoi vers Supabase. */
export function setReportSenderForTests(next: Sender | null): void {
  sender = next ?? supabaseSender;
}

/** Voyage chiffré : le texte signalé et la clé de SON fichier (elle n'ouvre rien d'autre). */
function sealedProof(message: ChatMessage): Pick<ReportDraft, 'text' | 'mediaKey'> {
  const { tripKeys, tripOldKeys } = syncState.get();
  // Clé changée depuis ce message : son fichier est fermé par celle du moment où il a été écrit.
  const then = [...(tripOldKeys[message.tripId] ?? [])].reverse().find((old) => Date.parse(message.createdAt) < Date.parse(old.until));
  const key = keyFromText(then?.key ?? tripKeys[message.tripId]);
  if (!key) return {};
  const file = message.mediaFile;
  return { text: message.text, mediaKey: file ? keyToText(fileKey(key, storagePathOf(message.tripId, file))) : null };
}

/** Vrai si l'identité affichée peut signaler les messages de ce voyage (voyage en ligne, compte connecté). */
export function canReportInTrip(tripId: ID, actorId: ID): boolean {
  const account = syncState.get().accountUserId;
  return !!account && account === actorId && syncState.isTripOnline(tripId);
}

/**
 * Signale le message d'un autre participant. Renvoie `'sent'`, ou `'queued'` s'il attend le réseau.
 * `not-found` : message inconnu ; `forbidden` : pas participant, ou pas en son nom sur un voyage en
 * ligne ; `invalid` : son propre message, ou raison inconnue.
 */
export async function reportMessage(messageId: ID, actorId: ID, reason: ReportReason): Promise<'sent' | 'queued'> {
  const message = db.get('messages', messageId);
  if (!message) throw new ServiceError('not-found', 'message');
  const trip = db.get('trips', message.tripId);
  if (!trip || !trip.memberIds.includes(actorId)) throw new ServiceError('forbidden', 'not a member');
  if (message.senderId === actorId) throw new ServiceError('invalid', 'own message');
  if (!REPORT_REASONS.includes(reason)) throw new ServiceError('invalid', 'reason');
  if (!canReportInTrip(message.tripId, actorId)) throw new ServiceError('forbidden', 'offline trip');

  const pending = syncState.get().pendingReports;
  if (!pending.some((item) => item.messageId === messageId)) {
    syncState.set({ pendingReports: [...pending, { messageId, reason, ...sealedProof(message) }] });
  }
  await flushReports();
  return syncState.get().pendingReports.some((item) => item.messageId === messageId) ? 'queued' : 'sent';
}

/** Envoie les signalements en attente (au démarrage, au retour dans l'app). */
export async function flushReports(): Promise<void> {
  for (const draft of syncState.get().pendingReports) {
    if ((await sender(draft)) === 'retry') return;
    syncState.set({
      pendingReports: syncState.get().pendingReports.filter((item) => item.messageId !== draft.messageId),
    });
  }
}

/** Personnes bloquées par `actorId` sur ce téléphone. */
export function blockedBy(actorId: ID): ID[] {
  return session.get().blockedByUser[actorId] ?? [];
}

/** Bloque un participant : ses messages sont masqués chez `actorId`. `invalid` pour soi-même. */
export async function blockUser(actorId: ID, targetId: ID): Promise<void> {
  if (!actorId || !targetId || actorId === targetId) throw new ServiceError('invalid', 'block self');
  const current = blockedBy(actorId);
  if (current.includes(targetId)) return;
  session.set({ blockedByUser: { ...session.get().blockedByUser, [actorId]: [...current, targetId] } });
  // Il ne voit plus ma position non plus.
  if (syncState.get().accountUserId === actorId) await stopSharing(null, [targetId], actorId);
}

/** Débloque un participant. */
export async function unblockUser(actorId: ID, targetId: ID): Promise<void> {
  const current = blockedBy(actorId);
  if (!current.includes(targetId)) return;
  session.set({
    blockedByUser: { ...session.get().blockedByUser, [actorId]: current.filter((id) => id !== targetId) },
  });
}
