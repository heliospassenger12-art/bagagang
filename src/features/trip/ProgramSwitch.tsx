import { router } from 'expo-router';
import { View } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { SegmentedControl, useTheme } from '@/ui';

export type ProgramView = 'days' | 'map';

const PATHS: Record<ProgramView, (tripId: ID) => string> = {
  days: (tripId) => `/trip/${tripId}/planning`,
  map: (tripId) => `/trip/${tripId}/itinerary`,
};

/**
 * « Programme » = planning et itinéraire réunis : une bascule en haut de l'écran passe de
 * l'affichage jour par jour à la carte des trajets (même voyage, même ordre chronologique).
 * `replace` : on change de vue sans empiler d'écran (le retour ramène au voyage).
 */
export function ProgramSwitch({ tripId, value }: { tripId: ID; value: ProgramView }) {
  const { spacing } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
      <SegmentedControl
        options={[
          { value: 'days', label: t('trip.sections.days'), icon: 'calendar-outline' },
          { value: 'map', label: t('trip.sections.map'), icon: 'map-outline' },
        ]}
        value={value}
        onChange={(next) => {
          if (next !== value) router.replace(PATHS[next](tripId));
        }}
        accessibilityLabel={t('trip.sections.programLabel')}
        testID="program-switch"
      />
    </View>
  );
}
