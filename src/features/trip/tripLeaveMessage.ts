import { storagePathOf } from '@/domain/sync';
import type { Album, Checklist, ID, MediaItem, Montage, Postcard, Shareable, Ticket, Trip } from '@/domain/types';
import { t, tn } from '@/i18n';

export interface LeaveRows {
  albums: readonly Album[];
  media: readonly MediaItem[];
  postcards: readonly Postcard[];
  montages: readonly Montage[];
  tickets: readonly Ticket[];
  checklists: readonly Checklist[];
  /** Fichiers déjà partis en ligne (`syncState.uploadedFiles`). */
  uploaded: readonly string[];
}

/**
 * Texte de la confirmation « Quitter le voyage ». Ce qui est partagé reste au groupe ; ce qui n'est que chez moi (mes éléments privés, mes
 * photos et vidéos pas parties de cet appareil) disparaît : on le compte et on conseille de l'enregistrer d'abord.
 */
export function tripLeaveMessage(trip: Trip, meId: ID, rows: LeaveRows): string {
  const mine = (list: readonly (Shareable & { tripId: ID })[]) =>
    list.filter((row) => row.tripId === trip.id && row.ownerId === meId && row.visibility === 'private').length;
  const privateAlbums = new Set(rows.albums.filter((album) => album.visibility === 'private').map((album) => album.id));
  const sent = new Set(rows.uploaded);
  const onlyHere = rows.media.filter(
    (item) => item.tripId === trip.id && item.authorId === meId && (privateAlbums.has(item.albumId) || !sent.has(storagePathOf(trip.id, item.file))),
  );
  const videos = onlyHere.filter((item) => item.kind === 'video').length;
  const photos = onlyHere.length - videos;
  const postcards = mine(rows.postcards);
  const montages = mine(rows.montages);
  const tickets = mine(rows.tickets);
  const lists = mine(rows.checklists);
  const items = [
    photos > 0 ? tn('trip.overview.leaveConfirmPhotos', photos) : null,
    videos > 0 ? tn('trip.overview.leaveConfirmVideos', videos) : null,
    postcards > 0 ? tn('trip.overview.deleteConfirmPostcards', postcards) : null,
    montages > 0 ? tn('trip.overview.deleteConfirmMontages', montages) : null,
    tickets > 0 ? tn('trip.overview.leaveConfirmTickets', tickets) : null,
    lists > 0 ? tn('trip.overview.leaveConfirmLists', lists) : null,
  ].filter((part): part is string => part !== null);
  const last = items.pop();
  return [
    t('trip.overview.leaveConfirmMessage'),
    ...(last ? [t('trip.overview.leaveConfirmLost', { items: items.length > 0 ? items.join(', ') + t('trip.overview.deleteConfirmAnd') + last : last })] : []),
    ...(photos + videos + postcards + montages > 0 ? [t('trip.overview.leaveConfirmSave')] : []),
  ].join(' ');
}
