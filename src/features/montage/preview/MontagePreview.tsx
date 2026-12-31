import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { buildPlayback } from '@/domain/montageEdit';
import { shownEnd } from '@/domain/oneWay';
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
 * Le film d'un montage, joué dans Escale (réglages de l'auteur : musique, transitions, effets). Confidentialité : les diapositives sont construites à partir des
 * seuls médias que l'identité affichée a le droit de voir (ceux des albums partagés avec elle).
 * Un montage partagé ne montre donc jamais une photo d'un album privé.
 */
export function MontagePreview({ ctx, montage }: MontagePreviewProps) {
  const { tripId, trip, me, members } = ctx;
  const rows = useTripMediaRows(tripId);
  const selection = useMontageMedia(montage, trip, me, rows);
  const playback = useMemo(
    () =>
      buildPlayback({
        montage,
        items: selection.items,
        credits: { names: members.map((member) => member.name), startDate: trip.startDate, endDate: shownEnd(trip) },
      }),
    [montage, selection.items, members, trip],
  );
  const close = () => goBackOr(montagePath(tripId, montage.id));

  // Aucun média visible : un carton de titre tout seul ne ferait pas un aperçu.
  if (selection.items.length === 0 || playback.slides.length === 0) {
    return (
      <Screen header={<ScreenHeader look="films" title={t('montage.preview.title')} back={close} />} testID="montage-preview-empty">
        <View style={styles.center}>
          <EmptyState
            sticker="clapper"
            title={t('montage.preview.emptyTitle')}
            message={t('montage.preview.emptyMessage')}
            actionLabel={t('montage.preview.back')}
            onAction={() => router.replace(montagePath(tripId, montage.id))}
          />
        </View>
      </Screen>
    );
  }

  return <MontagePreviewPlayer playback={playback} format={montage.format} title={montage.title} onClose={close} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
