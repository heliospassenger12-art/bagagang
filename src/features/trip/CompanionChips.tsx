import { StyleSheet, View } from 'react-native';

import { COMPANIONS, type Companion } from '@/domain/companions';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setCompanion, useCompanions } from '@/services/companions';
import { Chip, Text, useTheme, useToast, type IconName } from '@/ui';

const ICONS: Record<Companion, IconName> = {
  baby: 'footsteps-outline',
  child: 'rocket-outline',
  pet: 'paw-outline',
};

/**
 * « Avec vous : un bébé, un enfant, un animal » : trois pastilles à cocher. L'indication reste sur le
 * téléphone de la personne ; elle sert aux valises, aux idées d'Explorer et à « Sur place ».
 */
export function CompanionChips({ tripId, meId, testID = 'companions' }: { tripId: ID; meId: ID; testID?: string }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const chosen = useCompanions(tripId, meId);
  const toggle = async (companion: Companion) => {
    try {
      await setCompanion(tripId, companion, !chosen.includes(companion), meId);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
  return (
    <View style={{ gap: spacing.sm }} testID={testID}>
      <Text variant="headline" accessibilityRole="header">
        {t('trip.companions.title')}
      </Text>
      <View style={[styles.row, { gap: spacing.sm }]}>
        {COMPANIONS.map((companion) => (
          <Chip
            key={companion}
            label={t(`trip.companions.${companion}`)}
            icon={ICONS[companion]}
            selected={chosen.includes(companion)}
            onPress={() => void toggle(companion)}
            testID={`${testID}-${companion}`}
          />
        ))}
      </View>
      <Text variant="footnote" tone="secondary">
        {t('trip.companions.hint')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
});
