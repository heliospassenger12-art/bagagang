import { useCallback } from 'react';
import { Platform } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { canManageMedia } from '@/domain/permissions';
import type { Album, MediaItem } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { deleteMedia } from '@/services/albums';
import { haptics } from '@/services/haptics';
import { saveToPhotoLibrary } from '@/services/media';
import { confirm, useToast } from '@/ui';

export type SaveProgress = (done: number, total: number) => void;

/**
 * Actions sur des médias partagées par la grille de l'album et la
 * visionneuse : enregistrer dans Photos et supprimer, avec leurs messages.
 */
export function useMediaActions(ctx: TripContext) {
  const toast = useToast();
  const meId = ctx.me.id;

  /** Copie les médias dans l'app Photos du téléphone (peut prendre plusieurs secondes). */
  const saveToPhotos = useCallback(
    async (items: readonly MediaItem[], onProgress?: SaveProgress): Promise<void> => {
      if (items.length === 0) {
        toast.show(t('albums.save.nothing'));
        return;
      }
      try {
        const result = await saveToPhotoLibrary(
          items.map((item) => item.file),
          onProgress,
        );
        if (result.status === 'denied') {
          toast.show(t('albums.save.denied'), { tone: 'danger' });
        } else if (result.status === 'unavailable') {
          toast.show(Platform.OS === 'web' ? t('common.notAvailableOnWeb') : t('albums.save.unavailable'));
        } else if (result.failed > 0) {
          toast.show(t('albums.save.partial', { saved: result.saved, failed: result.failed }), {
            tone: result.saved > 0 ? 'default' : 'danger',
          });
        } else {
          haptics.success();
          toast.show(tn('albums.save.done', result.saved), { tone: 'success', icon: 'download-outline' });
        }
      } catch {
        toast.show(t('albums.save.unavailable'), { tone: 'danger' });
      }
    },
    [toast],
  );

  /**
   * Supprime, après confirmation, ceux des médias que j'ai le droit de retirer
   * (les miens, ou tous ceux de mon album). Renvoie `true` si quelque chose a été supprimé.
   */
  const removeMedia = useCallback(
    async (items: readonly MediaItem[], album: Album): Promise<boolean> => {
      const allowed = items.filter((item) => canManageMedia(item, album, meId));
      if (allowed.length === 0) {
        toast.show(t('albums.deleteMedia.forbidden'), { tone: 'danger' });
        return false;
      }
      const message =
        allowed.length < items.length
          ? t('albums.deleteMedia.partial', { count: allowed.length, total: items.length })
          : allowed.length === 1
            ? t('albums.deleteMedia.messageOne')
            : t('albums.deleteMedia.message');
      const accepted = await confirm({
        title: tn('albums.deleteMedia.title', allowed.length),
        message,
        confirmLabel: t('common.delete'),
        destructive: true,
      });
      if (!accepted) return false;
      try {
        await deleteMedia(
          allowed.map((item) => item.id),
          meId,
        );
        haptics.success();
        toast.show(tn('albums.deleteMedia.done', allowed.length), { icon: 'trash-outline' });
        return true;
      } catch (error) {
        toast.show(errorMessage(error, { forbidden: t('albums.deleteMedia.forbidden') }), { tone: 'danger' });
        return false;
      }
    },
    [meId, toast],
  );

  return { saveToPhotos, removeMedia };
}
