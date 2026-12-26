import { router, type Href } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { ridesForToday } from '@/domain/onTheWay';
import { t } from '@/i18n';
import { Card, Icon, Text, useTheme } from '@/ui';

import { journeyPath, rideNames, rideStatus } from './journeyDisplay';
import { useJourneys } from './useJourneys';

/** « Qui est en route ? » dans « Billets et papiers » : l'entrée de la carte 3D, avec le premier trajet en cours. */
export function JourneyEntry({ ctx }: { ctx: TripContext }) {
  const { tripId, me, usersById } = ctx;
  const { spacing } = useTheme();
  const { rides, now } = useJourneys(ctx);
  const [first] = useMemo(() => ridesForToday(rides, me.id), [rides, me.id]);
  const summary = first ? `${rideNames(first.people, usersById, me.id)} · ${rideStatus(first.lead.journey, now)}` : t('journey.entryHint');
  return (
    <Card onPress={() => router.push(journeyPath(tripId) as Href)} accessibilityLabel={`${t('journey.title')} ${summary}`} testID="journey-entry">
      <View style={[styles.row, { gap: spacing.md }]}>
        <Icon name="airplane-outline" size={24} tone="primary" />
        <View style={styles.flex}>
          <Text variant="body" weight="semibold">
            {t('journey.title')}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {summary}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} tone="secondary" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
