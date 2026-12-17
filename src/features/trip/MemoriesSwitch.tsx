import { router } from 'expo-router';
import { View } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { SegmentedControl, useTheme } from '@/ui';

export type MemoriesView = 'memories' | 'films' | 'postcards';

const PATHS: Record<MemoriesView, (tripId: ID) => string> = {
  memories: (tripId) => `/memories?trip=${encodeURIComponent(tripId)}`,
  films: (tripId) => `/trip/${tripId}/montage`,
  postcards: (tripId) => `/trip/${tripId}/postcards`,
};

/**
 * « Souvenirs » d'un voyage = photos, films souvenirs et cartes postales réunis : une bascule en
 * haut de l'écran passe de l'un à l'autre, sans empiler d'écran.
 */
export function MemoriesSwitch({ tripId, value }: { tripId: ID; value: MemoriesView }) {
  const { spacing } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
      <SegmentedControl
        options={[
          { value: 'memories', label: t('trip.sections.photos'), icon: 'images-outline' },
          { value: 'films', label: t('trip.sections.films'), icon: 'film-outline' },
          { value: 'postcards', label: t('trip.sections.postcards'), icon: 'mail-outline' },
        ]}
        value={value}
        onChange={(next) => {
          if (next !== value) router.replace(PATHS[next](tripId));
        }}
        accessibilityLabel={t('trip.sections.memoriesLabel')}
        testID="memories-switch"
      />
    </View>
  );
}
