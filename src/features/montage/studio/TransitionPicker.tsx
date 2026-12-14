import { StyleSheet, View } from 'react-native';

import { MONTAGE_TRANSITIONS } from '@/domain/montageEdit';
import type { MontageTransitionId } from '@/domain/types';
import { t } from '@/i18n';
import { Chip, useTheme } from '@/ui';

import { TRANSITION_ICONS, transitionName } from './studioText';

export interface TransitionPickerProps {
  value: MontageTransitionId | null;
  onChange: (id: MontageTransitionId | null) => void;
  /** Ajoute en tête un choix « comme le film » (réglage d'un média). */
  defaultLabel?: string;
  testIDPrefix: string;
}

/** Les transitions, en pastilles avec une icône qui évoque le mouvement. */
export function TransitionPicker({ value, onChange, defaultLabel, testIDPrefix }: TransitionPickerProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.wrap, { gap: spacing.sm }]}>
      {defaultLabel ? (
        <Chip
          label={defaultLabel}
          icon="film-outline"
          selected={value === null}
          onPress={() => onChange(null)}
          testID={`${testIDPrefix}-default`}
        />
      ) : null}
      {MONTAGE_TRANSITIONS.map((id) => (
        <Chip
          key={id}
          label={transitionName(id)}
          icon={TRANSITION_ICONS[id]}
          selected={value === id}
          onPress={() => onChange(id)}
          accessibilityLabel={t('montage.studio.transitions.a11y', { name: transitionName(id) })}
          testID={`${testIDPrefix}-${id}`}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
