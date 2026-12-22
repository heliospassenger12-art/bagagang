import { View } from 'react-native';

import { t } from '@/i18n';
import { SegmentedControl, useTheme } from '@/ui';

export type ProgramView = 'days' | 'map';

/** Une bascule en haut de « Programme » : l'affichage jour par jour, ou la carte des trajets. */
export function ProgramSwitch({ value, onChange }: { value: ProgramView; onChange: (view: ProgramView) => void }) {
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
          if (next !== value) onChange(next);
        }}
        accessibilityLabel={t('trip.sections.programLabel')}
        testID="program-switch"
      />
    </View>
  );
}
