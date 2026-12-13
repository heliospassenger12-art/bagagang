/**
 * Action « Envoyer dans le chat » utilisée par toutes les fonctionnalités.
 *
 * Le chat est visible par tout le groupe : on n'y envoie donc jamais un
 * élément que le groupe ne peut pas voir. Si l'élément n'est pas partagé au
 * groupe, on propose à son propriétaire de le partager d'abord.
 */
import type { ChatAttachment, ID, Shareable, User } from '@/domain/types';
import { t } from '@/i18n';
import { sendAttachmentToChat } from '@/services/chatShare';
import { confirm } from '@/ui';

export type ShareToChatResult = 'sent' | 'cancelled' | 'not-allowed' | 'failed';

export interface ShareToChatParams {
  tripId: ID;
  /** Identité affichée (expéditeur du message). */
  me: User;
  /** L'élément à envoyer (sert à lire son partage actuel). */
  item: Shareable & { id: ID };
  type: ChatAttachment['type'];
  /** Nom du propriétaire, pour le message affiché quand on n'a pas le droit de partager. */
  ownerName: string;
  /** Passe l'élément en « partagé avec le groupe » (appelle le service de la fonctionnalité). */
  makeGroup: () => Promise<unknown>;
  /** Message d'accompagnement facultatif. */
  text?: string;
}

export async function shareItemToChat(params: ShareToChatParams): Promise<ShareToChatResult> {
  const { tripId, me, item, type, ownerName, makeGroup, text } = params;
  try {
    if (item.visibility !== 'group') {
      if (item.ownerId !== me.id) {
        await confirm({
          title: t('chatShare.privateTitle'),
          message: t('chatShare.notOwnerMessage', { name: ownerName }),
          confirmLabel: t('common.ok'),
        });
        return 'not-allowed';
      }
      const accepted = await confirm({
        title: t('chatShare.privateTitle'),
        message: t('chatShare.privateMessage'),
        confirmLabel: t('chatShare.shareAndSend'),
      });
      if (!accepted) return 'cancelled';
      await makeGroup();
    }
    await sendAttachmentToChat(tripId, me.id, { type, refId: item.id }, text ?? '');
    return 'sent';
  } catch (error) {
    console.warn('[chat] envoi de l’élément impossible', error);
    return 'failed';
  }
}
