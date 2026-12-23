import { StyleSheet, View } from 'react-native';

import { COMPANIONS, MAX_COMPANIONS, type Companion } from '@/domain/companions';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setCompanionCount, useCompanions } from '@/services/companions';
import { Button, Card, Divider, Icon, IconButton, Text, useTheme, useToast, type IconName } from '@/ui';

const ICONS: Record<Companion, IconName> = {
  baby: 'footsteps-outline',
  child: 'happy-outline',
  dog: 'paw-outline',
  cat: 'paw-outline',
};

/**
 * « Avec vous » : combien de bébés, d'enfants, de chiens, de chats (0 : pas concerné). Les nombres restent sur le
 * téléphone de la personne ; ils règlent les quantités des valises, les idées d'Explorer et « Sur place ».
 */
export function CompanionCounters({ tripId, meId, testID = 'companions' }: { tripId: ID; meId: ID; testID?: string }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const counts = useCompanions(tripId, meId);
  const change = async (companion: Companion, count: number) => {
    try {
      await setCompanionCount(tripId, companion, count, meId);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
  return (
    <View style={{ gap: spacing.sm }} testID={testID}>
      <Text variant="headline" accessibilityRole="header">
        {t('trip.companions.title')}
      </Text>
      <Card padding="none" elevated={false}>
        {counts.unknownPet ? (
          // « Animal » coché avant qu'on demande lequel : on ne devine pas, on demande.
          <>
            <View style={{ gap: spacing.sm, padding: spacing.lg }} testID={`${testID}-which-pet`}>
              <Text variant="callout" weight="semibold">
                {t('trip.companions.whichPet')}
              </Text>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <Button title={t('trip.companions.oneDog')} variant="tonal" onPress={() => void change('dog', 1)} style={styles.flex} testID={`${testID}-which-dog`} />
                <Button title={t('trip.companions.oneCat')} variant="tonal" onPress={() => void change('cat', 1)} style={styles.flex} testID={`${testID}-which-cat`} />
              </View>
            </View>
            <Divider />
          </>
        ) : null}
        {COMPANIONS.map((companion, index) => {
          const count = counts[companion];
          const what = t(`trip.companions.${companion}`);
          return (
            <View key={companion}>
              {index > 0 ? <Divider inset={spacing.lg} /> : null}
              <View style={[styles.row, { gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.sm }]} testID={`${testID}-${companion}`}>
                <Icon name={ICONS[companion]} size={20} tone={count > 0 ? 'primary' : 'secondary'} />
                <Text variant="callout" style={styles.flex} accessible={false}>
                  {what}
                </Text>
                <IconButton
                  icon="remove"
                  size="lg"
                  onPress={() => void change(companion, count - 1)}
                  disabled={count === 0}
                  accessibilityLabel={t('trip.companions.remove', { what, count })}
                  testID={`${testID}-${companion}-minus`}
                />
                <Text
                  variant="headline"
                  align="center"
                  tone={count > 0 ? 'primary' : 'tertiary'}
                  style={styles.count}
                  accessibilityLabel={t('trip.companions.value', { what, count })}
                  accessibilityLiveRegion="polite"
                  testID={`${testID}-${companion}-count`}>
                  {count}
                </Text>
                <IconButton
                  icon="add"
                  size="lg"
                  onPress={() => void change(companion, count + 1)}
                  disabled={count >= MAX_COMPANIONS}
                  accessibilityLabel={t('trip.companions.add', { what, count })}
                  testID={`${testID}-${companion}-plus`}
                />
              </View>
            </View>
          );
        })}
      </Card>
      <Text variant="footnote" tone="secondary">
        {t('trip.companions.hint')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  flex: { flex: 1 },
  count: { minWidth: 24 },
});
