import { dePrefix } from '@/features/albums/albumModel';
import { t } from '@/i18n';
import { confirm } from '@/ui';

/**
 * Photo d'album d'un autre participant : avant de la poser sur une carte (qui est faite pour être
 * envoyée), on demande à la personne si elle a l'accord de son auteur, comme pour les montages.
 * Renvoie `true` seulement si elle confirme ; le service (`importPostcardPhotoFromMedia`) refuse la
 * copie sans cet accord (`needs-author`).
 * `authorName` : prénom de l'auteur (vide s'il est inconnu).
 */
export function askAlbumPhotoConsent(authorName: string): Promise<boolean> {
  const name = authorName.trim();
  return confirm({
    title: name
      ? t('postcards.albumConsent.title', { de: dePrefix(name), name })
      : t('postcards.albumConsent.titleUnknown'),
    message: t('postcards.albumConsent.message'),
    confirmLabel: t('postcards.albumConsent.confirm'),
  });
}
