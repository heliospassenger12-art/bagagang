import { Platform } from 'react-native';

import type { ID, Visibility } from '@/domain/types';
import { useFilesReach } from '@/features/common/useSharedFiles';
import { t } from '@/i18n';

/** Ce que les autres verront, dit sous le choix du partage. Du site, la vidéo terminée ne part jamais (`domain/sharedFiles.ts`). */
export function useMontageShareHint(tripId: ID, visibility: Visibility): string {
  const reach = useFilesReach(tripId);
  if (visibility === 'private') return t('montage.form.privateHint');
  if (reach === 'notOnline') return t('montage.form.laterHint');
  const site = Platform.OS === 'web';
  if (visibility === 'group') return t(site ? 'montage.form.groupHintSite' : 'montage.form.groupHint');
  return t(site ? 'montage.form.customHintSite' : 'montage.form.customHint');
}
