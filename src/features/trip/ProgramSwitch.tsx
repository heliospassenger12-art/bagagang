import { View } from 'react-native';

import { t } from '@/i18n';
import { SubTabs, useTheme } from '@/ui';

export type ProgramView = 'days' | 'map';

/** Une bascule en haut de « Programme » : l'affichage jour par jour, ou la carte des trajets. */
export function ProgramSwitch({ value, onChange }: { value: ProgramView; onChange: (view: ProgramView) => void }) {
  const { spacing } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
      <SubTabs
        options={[
          { value: 'days', label: t('trip.sections.days'), icon: 'calendar-outline', tone: 'primary' },
          { value: 'map', label: t('trip.sections.map'), icon: 'map-outline', tone: 'success' },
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
