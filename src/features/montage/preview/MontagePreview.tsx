import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { buildSlides } from '@/domain/montage';
import type { Montage } from '@/domain/types';
import { goBackOr } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader } from '@/ui';

import { montagePath } from '../montagePaths';
import { useMontageMedia, useTripMediaRows } from '../useMontageData';
import { MontagePreviewPlayer } from './MontagePreviewPlayer';

export interface MontagePreviewProps {
  ctx: TripContext;
  /** Montage que l'identité affichée a le droit de voir (déjà vérifié par l'écran). */
  montage: Montage;
}

/**
 * Aperçu animé d'un montage. Confidentialité : les diapositives sont construites à partir des
 * seuls médias que l'identité affichée a le droit de voir (ceux des albums partagés avec elle).
 * Un montage partagé ne montre donc jamais une photo d'un album privé.
 */
export function MontagePreview({ ctx, montage }: MontagePreviewProps) {
  const { tripId, trip, me } = ctx;
  const rows = useTripMediaRows(tripId);
  const selection = useMontageMedia(montage, trip, me, rows);
  const slides = useMemo(() => buildSlides(montage, selection.items), [montage, selection.items]);
  const close = () => goBackOr(montagePath(tripId, montage.id));

  // Aucun média visible : un carton de titre tout seul ne ferait pas un aperçu.
  if (selection.items.length === 0 || slides.length === 0) {
    return (
      <Screen header={<ScreenHeader title={t('montage.preview.title')} back={close} />} testID="montage-preview-empty">
        <View style={styles.center}>
          <EmptyState
            icon="film-outline"
            title={t('montage.preview.emptyTitle')}
            message={t('montage.preview.emptyMessage')}
            actionLabel={t('montage.preview.back')}
            onAction={() => router.replace(montagePath(tripId, montage.id))}
          />
        </View>
      </Screen>
    );
  }

  return <MontagePreviewPlayer slides={slides} format={montage.format} title={montage.title} onClose={close} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
