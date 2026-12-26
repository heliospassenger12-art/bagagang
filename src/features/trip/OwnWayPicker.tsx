import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { session, useSession } from '@/data/session';
import { OWN_WAYS, roadCosts, type OwnWay } from '@/domain/ownWay';
import { prepKey } from '@/domain/prepThread';
import type { ID } from '@/domain/types';
import { journeySharePath } from '@/features/journey/journeyDisplay';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { Button, Chip, Text, useTheme, type IconName } from '@/ui';

const ICONS: Readonly<Record<OwnWay, IconName>> = { carpool: 'people-outline', car: 'car-outline', apart: 'walk-outline' };

/**
 * « On se débrouille » : par quel moyen (facultatif, gardé sur le téléphone), puis un raccourci par frais de route vers
 * une dépense COMMUNE déjà nommée. Le montant reste à écrire : on n'invente jamais un prix.
 */
export function OwnWayPicker({ tripId, userId }: { tripId: ID; userId: ID }) {
  const { spacing } = useTheme();
  const way = useSession((state) => state.prepByKey?.[prepKey(tripId, userId)]?.ownWay);
  const shared = useRows('expenses', (row) => row.tripId === tripId && row.kind === 'expense' && row.visibility === 'group', [tripId]);
  const costs = roadCosts(way);

  return (
    <View style={{ gap: spacing.sm }} testID="own-way">
      <Text variant="subhead" tone="secondary" align="center">
        {t('trip.prep.byCar.how')}
      </Text>
      <View style={[styles.chips, { gap: spacing.sm }]}>
        {OWN_WAYS.map((one) => (
          <Chip
            key={one}
            label={t(`trip.prep.byCar.ways.${one}`)}
            icon={ICONS[one]}
            selected={way === one}
            onPress={() => {
              haptics.selection();
              session.setPrepOwnWay(tripId, userId, way === one ? undefined : one);
            }}
            testID={`own-way-${one}`}
          />
        ))}
      </View>
      {costs.length > 0 ? (
        <>
          <Text variant="subhead" tone="secondary" align="center" style={{ marginTop: spacing.xs }}>
            {t('trip.prep.byCar.share')}
          </Text>
          <View style={[styles.chips, { gap: spacing.sm }]}>
            {costs.map((cost) => {
              const label = t(`trip.prep.byCar.costs.${cost}`);
              const added = shared.some((expense) => expense.title.trim() === label);
              return (
                <Chip
                  key={cost}
                  label={label}
                  icon={added ? 'checkmark' : 'add'}
                  tone="accent"
                  selected={added}
                  accessibilityLabel={t(added ? 'trip.prep.byCar.addedA11y' : 'trip.prep.byCar.addA11y', { cost: label })}
                  onPress={() => router.push(`/trip/${tripId}/expense/new?road=${cost}`)}
                  testID={`own-way-cost-${cost}`}
                />
              );
            })}
          </View>
        </>
      ) : null}
      {/* Pas de billet : la voiture se montre au gang par un trajet écrit à la main. */}
      {way ? <Button title={t('journey.own.title')} icon="eye-outline" variant="ghost" onPress={() => router.push(journeySharePath(tripId, {}) as Href)} testID="own-way-journey" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
