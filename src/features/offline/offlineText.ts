/**
 * Textes et icônes de l'écran « Hors ligne », au même endroit pour toutes ses cartes.
 */
import { deviceTimeZone, formatDateTime, formatTime, zonedDayOf } from '@/domain/dates';
import type { OfflineCategoryId, OfflineCategoryReport, OfflineFileKind, OfflineFileRef } from '@/domain/offline';
import type { ISODateTime } from '@/domain/types';
import { t, tn, type TKey } from '@/i18n';
import type { IconName } from '@/ui';

interface CategoryText {
  icon: IconName;
  title: TKey;
  /** Clé de pluriel du nombre d'éléments, ex. « 3 listes ». */
  count: string;
  /** Clé de pluriel du détail (lignes, photos…), s'il y en a un. */
  inner?: string;
}

export const CATEGORY_TEXT: Record<OfflineCategoryId, CategoryText> = {
  checklists: {
    icon: 'checkbox-outline',
    title: 'offline.categories.checklists',
    count: 'offline.counts.checklists',
    inner: 'offline.counts.checklistItems',
  },
  expenses: { icon: 'wallet-outline', title: 'offline.categories.expenses', count: 'offline.counts.expenses' },
  planning: {
    icon: 'calendar-outline',
    title: 'offline.categories.planning',
    count: 'offline.counts.planning',
    inner: 'offline.counts.planningPlaced',
  },
  tickets: { icon: 'ticket-outline', title: 'offline.categories.tickets', count: 'offline.counts.tickets' },
  albums: {
    icon: 'images-outline',
    title: 'offline.categories.albums',
    count: 'offline.counts.albums',
    inner: 'offline.counts.media',
  },
  chat: { icon: 'chatbubbles-outline', title: 'offline.categories.chat', count: 'offline.counts.chat' },
  postcards: { icon: 'mail-outline', title: 'offline.categories.postcards', count: 'offline.counts.postcards' },
  montages: { icon: 'film-outline', title: 'offline.categories.montages', count: 'offline.counts.montages' },
};

/** « 3 listes · 24 lignes · 2 fichiers », ou « Rien pour l'instant ». */
export function categoryDetail(category: OfflineCategoryReport): string {
  if (category.count === 0) return t('offline.categories.empty');
  const text = CATEGORY_TEXT[category.id];
  const parts = [tn(text.count, category.count)];
  if (text.inner && category.innerCount !== null && category.innerCount > 0) {
    parts.push(tn(text.inner, category.innerCount));
  }
  if (category.fileCount > 0) parts.push(tn('offline.total.files', category.fileCount));
  return parts.join(' · ');
}

const KIND_KEYS: Record<OfflineFileKind, TKey> = {
  'ticket-file': 'offline.missing.kinds.ticketFile',
  photo: 'offline.missing.kinds.photo',
  video: 'offline.missing.kinds.video',
  thumbnail: 'offline.missing.kinds.thumbnail',
  'chat-photo': 'offline.missing.kinds.chatPhoto',
  'chat-video': 'offline.missing.kinds.chatVideo',
  'postcard-image': 'offline.missing.kinds.postcardImage',
  'postcard-photo': 'offline.missing.kinds.postcardPhoto',
  'montage-video': 'offline.missing.kinds.montageVideo',
};

/** « Fichier du billet · Leonardo Express » : dit quel fichier manque, sans montrer son chemin. */
export function missingFileLabel(file: OfflineFileRef): string {
  const kind = t(KIND_KEYS[file.kind]);
  return file.itemTitle ? t('offline.missing.withItem', { kind, item: file.itemTitle }) : kind;
}

/** « aujourd'hui à 14:32 », ou la date complète si le contrôle date d'un autre jour. */
export function checkedWhen(checkedAt: ISODateTime, now: Date = new Date()): string {
  const tz = deviceTimeZone();
  const sameDay = zonedDayOf(checkedAt, tz) === zonedDayOf(now.toISOString(), tz);
  return sameDay ? t('offline.check.todayAt', { time: formatTime(checkedAt, tz) }) : formatDateTime(checkedAt, tz);
}
