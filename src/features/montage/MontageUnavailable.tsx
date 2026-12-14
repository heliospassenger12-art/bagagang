import { router } from 'expo-router';

import type { ID } from '@/domain/types';
import { ItemUnavailable } from '@/features/planning/ItemUnavailable';
import { t } from '@/i18n';

import { montagesPath } from './montagePaths';

/**
 * Affiché quand le montage ouvert n'existe plus ou n'est pas (ou plus) partagé avec l'identité
 * affichée : l'écran explique et propose de revenir à la liste, sans rien révéler du montage.
 */
export function MontageUnavailable({ tripId }: { tripId: ID }) {
  return (
    <ItemUnavailable
      headerTitle={t('montage.title')}
      title={t('montage.unavailable.title')}
      message={t('montage.unavailable.message')}
      backLabel={t('montage.unavailable.back')}
      onBack={() => router.replace(montagesPath(tripId))}
      testID="montage-unavailable"
    />
  );
}
