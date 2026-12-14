/**
 * Mots et phrases de l'envoi des cartes : noms des fichiers qui sortent de l'app et lignes de
 * l'historique (« Envoyée à Mamie · par message · 12 janv. 2027 »).
 */
import { deviceTimeZone, formatDateRange, zonedDayOf } from '@/domain/dates';
import type { PostcardSend } from '@/domain/types';
import { t } from '@/i18n';
import type { PostcardFileLabels } from '@/services/postcardDelivery';
import type { IconName } from '@/ui';

/** Mots traduits qui servent à nommer les fichiers partagés (« Carte postale - Rome - recto.jpg »). */
export function fileLabels(): PostcardFileLabels {
  return {
    prefix: t('postcards.files.prefix'),
    front: t('postcards.files.front'),
    back: t('postcards.files.back'),
    both: t('postcards.files.both'),
  };
}

export interface SendLine {
  icon: IconName;
  /** « Envoyée à Mamie », « Imprimée »… */
  title: string;
  /** « par message · 12 janv. 2027 » */
  detail: string;
  /** La ligne entière, pour VoiceOver et les confirmations. */
  full: string;
}

/** Jour d'un envoi, à l'heure du téléphone : « 12 janv. 2027 » (vide si la date est illisible). */
function sendDay(send: PostcardSend): string {
  try {
    const day = zonedDayOf(send.sentAt, deviceTimeZone());
    return formatDateRange(day, day);
  } catch {
    return '';
  }
}

/** Une ligne de l'historique des envois. On n'y trouve jamais de numéro de téléphone. */
export function sendLine(send: PostcardSend): SendLine {
  const name = (send.recipientName ?? '').trim();
  const day = sendDay(send);
  let icon: IconName = 'chatbubble-ellipses-outline';
  let title = name ? t('postcards.history.sentTo', { name }) : t('postcards.history.sent');
  let how = '';
  if (send.channel === 'message') {
    how = t('postcards.history.byMessage');
  } else if (send.channel === 'share') {
    icon = 'share-outline';
    how = t('postcards.history.byShare');
  } else if (send.channel === 'print') {
    icon = 'print-outline';
    title = name ? t('postcards.history.printedFor', { name }) : t('postcards.history.printed');
  } else {
    icon = 'images-outline';
    title = t('postcards.history.savedToPhotos');
  }
  const detail = [how, day].filter((part) => part !== '').join(' · ');
  return { icon, title, detail, full: [title, detail].filter((part) => part !== '').join(' · ') };
}
